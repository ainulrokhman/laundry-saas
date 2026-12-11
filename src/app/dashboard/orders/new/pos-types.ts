/** Tipe dan helper murni halaman POS buat pesanan. */

// Types derived from original code
import type { ServiceType } from "@/lib/service-type";

export type { ServiceType };

export type PosService = {
    id: string;
    name: string;
    type: ServiceType;
    price: number;
    memberPrice: number;
    unit: string | null;
    description: string | null;
    isActive: boolean;
};

export type CartItem = {
    key: string;
    serviceId: string;
    serviceName: string;
    serviceType: ServiceType;
    serviceUnit: string | null;
    quantity: number;
    unitPrice: number;
    quantityInputValue?: string;
};

export function defaultQuantity(type: ServiceType): number {
    return type === "KILOAN" ? 1 : 1;
}

export function allowDecimalQty(type: ServiceType): boolean {
    return type === "KILOAN";
}
