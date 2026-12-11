/**
 * Logika pembayaran pesanan murni (tanpa akses database).
 *
 * Dipisah dari OrderService agar aturan status pembayaran dan
 * perhitungan kuota bisa diuji langsung sebagai fungsi murni.
 */

import type { PaymentStatus } from "@/lib/order-status";

/** Nilai sama dengan enum Prisma; didefinisikan lokal agar logika murni ini bebas dependensi runtime. */
export type MemberQuotaType = "KG" | "PCS";
export type PaymentMethod = "CASH" | "TRANSFER" | "MIDTRANS" | "XENDIT" | "QUOTA";

/** Rupiah tanpa desimal; hindari floating error. */
export function roundIdr(value: number): number {
  return Math.round(value);
}

export function isIntegerLike(n: number): boolean {
  return Number.isInteger(n);
}

/** Total unit item yang cocok dengan tipe kuota (kg/pcs). */
export function quotaAmountForItems(
  items: Array<{ serviceUnit?: string | null; quantity: number }>,
  quotaType: MemberQuotaType,
): number {
  let total = 0;
  for (const item of items) {
    if (
      (quotaType === "KG" && item.serviceUnit?.toLowerCase() === "kg") ||
      (quotaType === "PCS" && item.serviceUnit?.toLowerCase() === "pcs")
    ) {
      total += item.quantity;
    }
  }
  return total;
}

export interface PaymentDecision {
  paymentStatus: PaymentStatus;
  paidAt: Date | null;
  paymentMethod: PaymentMethod | null;
}

/** Tentukan status pembayaran dari kuota, tanda lunas, dan DP. */
export function decidePayment(args: {
  useQuota: boolean;
  paid: boolean;
  paidAtInput?: string;
  dpAmount: number;
  totalAmount: number;
  paymentMethodInput?: PaymentMethod;
  now?: Date;
}): PaymentDecision {
  const now = args.now ?? new Date();

  if (args.useQuota) {
    return {
      paymentStatus: "SETTLEMENT",
      paidAt: now,
      paymentMethod: "QUOTA",
    };
  }
  if (args.paid) {
    return {
      paymentStatus: "SETTLEMENT",
      paidAt: args.paidAtInput ? new Date(args.paidAtInput) : now,
      paymentMethod: args.paymentMethodInput || null,
    };
  }
  if (args.dpAmount > 0 && args.dpAmount >= roundIdr(args.totalAmount)) {
    // DP menutup seluruh total
    return {
      paymentStatus: "SETTLEMENT",
      paidAt: now,
      paymentMethod: args.paymentMethodInput || null,
    };
  }
  if (args.dpAmount > 0) {
    return {
      paymentStatus: "PENDING",
      paidAt: null,
      paymentMethod: args.paymentMethodInput || null,
    };
  }
  return {
    paymentStatus: "UNPAID",
    paidAt: null,
    paymentMethod: args.paymentMethodInput || null,
  };
}
