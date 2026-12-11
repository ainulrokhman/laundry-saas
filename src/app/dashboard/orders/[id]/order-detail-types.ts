/** Tipe data halaman detail pesanan. */

import type { OrderStatus, PaymentStatus } from '@/lib/order-status';

export type { OrderStatus, PaymentStatus };

export type OrderItemRow = {
  id: string;
  serviceName: string;
  serviceType: string;
  serviceUnit: string | null;
  quantity: number;
  unitPrice: number;
  subtotal: number;
};

export type StatusHistoryRow = {
  id: string;
  fromStatus: OrderStatus;
  toStatus: OrderStatus;
  createdAt: string;
  changedByUser: { id: string; name: string; phone: string } | null;
};

export type OrderDetail = {
  id: string;
  trackingCode: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  totalAmount: number;
  customerName: string | null;
  customerPhone: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
  paidAt: string | null;
  paymentNote: string | null;
  dpAmount?: number;
  dpPaidAt?: string | null;
  items?: OrderItemRow[];
  statusHistory?: StatusHistoryRow[];
  transactions?: Array<{
    id: string;
    amount: number;
    paymentMethod: string;
    status: PaymentStatus;
    createdAt: string;
  }>;
  outlet?: {
    id: string;
    name: string;
    slug: string;
  };
};

export type ApiDetailResponse = {
  success: boolean;
  data?: OrderDetail;
  error?: string;
  message?: string;
};

