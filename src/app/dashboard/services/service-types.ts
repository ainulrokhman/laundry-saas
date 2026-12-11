/** Tipe data halaman kelola layanan. */

import type { ServiceType } from '@/lib/service-type';

export type Service = {
  id: string;
  name: string;
  type: ServiceType;
  price: number;
  memberPrice: number;
  cogs: number;
  unit: string | null;
  description: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  outletId?: string;
  outletName?: string;
};

export type SortKey = 'createdAt' | 'name' | 'price';
