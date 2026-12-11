/** Helper murni invoice: label status, format digit rupiah, teks WhatsApp. */

import { formatCurrency, formatDateTime } from '@/lib/utils';
import { paymentLabel as sharedPaymentLabel } from '@/lib/order-status';
import type { PaymentStatus } from './invoice-types';

export { paymentBadge } from '@/lib/order-status';

/** Label pembayaran konteks invoice: PENDING ditampilkan lebih lengkap. */
export function paymentLabel(status: PaymentStatus): string {
  return sharedPaymentLabel(status, 'DP / Menunggu Pelunasan');
}

export function toDigitsOnly(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length > 1 && digits.startsWith('0')) {
    const cleaned = digits.replace(/^0+/, '');
    return cleaned || '0';
  }
  return digits;
}

export function formatThousands(digits: string) {
  if (!digits) return '';
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

export function parseIdrFromDigits(digits: string): number {
  const n = Number(digits || '0');
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.round(n);
}

export function buildWhatsAppText(args: {
  outletName: string;
  outletAddress: string;
  outletPhone: string | null;
  trackingCode: string;
  createdAt: string;
  customerName: string | null;
  items: Array<{ name: string; qty: number; subtotal: number }>;
  totalAmount: number;
  dpAmount: number;
  remainingAmount: number;
  paymentStatus: PaymentStatus;
  payTitle: string;
  payAmount: number;
  cashReceived: number;
  changeDue: number;
  shortfall: number;
  trackUrl: string | null;
}) {
  const lines: string[] = [];
  lines.push(`${args.outletName}`);
  lines.push(args.outletAddress);
  if (args.outletPhone) lines.push(`WA: ${args.outletPhone}`);
  lines.push('------------------------------');
  lines.push(`Kode: ${args.trackingCode}`);
  lines.push(`Tanggal: ${formatDateTime(args.createdAt)}`);
  if (args.customerName) lines.push(`Pelanggan: ${args.customerName}`);
  lines.push('------------------------------');
  lines.push('Rincian:');
  for (const it of args.items) {
    lines.push(`- ${it.name} x${it.qty}: ${formatCurrency(it.subtotal)}`);
  }
  lines.push('------------------------------');
  lines.push(`Total: ${formatCurrency(args.totalAmount)}`);
  if (args.dpAmount > 0) lines.push(`DP: ${formatCurrency(args.dpAmount)}`);
  lines.push(`Sisa: ${formatCurrency(args.remainingAmount)}`);
  lines.push(`Status: ${paymentLabel(args.paymentStatus)}`);
  lines.push('------------------------------');
  lines.push(`${args.payTitle}: ${formatCurrency(args.payAmount)}`);
  if (args.cashReceived > 0) lines.push(`Diterima: ${formatCurrency(args.cashReceived)}`);
  if (args.changeDue > 0) lines.push(`Kembalian: ${formatCurrency(args.changeDue)}`);
  if (args.shortfall > 0) lines.push(`Kurang: ${formatCurrency(args.shortfall)}`);
  if (args.trackUrl) {
    lines.push('------------------------------');
    lines.push(`Lacak: ${args.trackUrl}`);
  }
  return lines.join('\n');
}


