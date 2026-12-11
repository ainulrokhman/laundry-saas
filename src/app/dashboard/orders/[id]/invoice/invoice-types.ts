/** Tipe data invoice/struk pesanan. */

import type { OrderStatus, PaymentStatus } from '@/lib/order-status';

export type { OrderStatus, PaymentStatus };

export type InvoiceItem = {
  id: string;
  serviceName: string;
  serviceUnit: string | null;
  quantity: number;
  unitPrice: number;
  subtotal: number;
};

export type InvoiceData = {
  id: string;
  trackingCode: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  paidAt: string | null;
  paymentNote: string | null;
  totalAmount: number;
  dpAmount: number;
  dpPaidAt: string | null;
  dpNote: string | null;
  cashReceived: number; // Added
  remainingAmount: number;
  customerName: string | null;
  customerPhone: string | null;
  notes: string | null;
  createdAt: string;
  outlet: {
    id: string;
    name: string;
    slug: string;
    address: string;
    contactPhone: string | null;
  };
  items: InvoiceItem[];
  staffName: string | null; // Added
};

export type ApiResponse = {
  success: boolean;
  data?: InvoiceData;
  error?: string;
  message?: string;
};
