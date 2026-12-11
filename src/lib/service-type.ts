/**
 * Jenis layanan laundry: satu sumber kebenaran untuk label, badge, satuan.
 * Sebelumnya definisi ini tersalin di halaman layanan dan POS buat pesanan.
 */

export type ServiceType = 'KILOAN' | 'SATUAN' | 'PAKET';

export function serviceTypeLabel(type: ServiceType): string {
    if (type === 'KILOAN') return 'Kiloan';
    if (type === 'SATUAN') return 'Satuan';
    return 'Paket';
}

export function serviceTypeBadgeClass(type: ServiceType): string {
    if (type === 'KILOAN') return 'bg-primary';
    if (type === 'SATUAN') return 'bg-info';
    return 'bg-warning';
}

export function serviceDefaultUnit(type: ServiceType): string {
    if (type === 'KILOAN') return 'kg';
    if (type === 'SATUAN') return 'pcs';
    return 'paket';
}
