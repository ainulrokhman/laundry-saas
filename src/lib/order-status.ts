/**
 * Status pesanan & pembayaran: satu sumber kebenaran untuk label dan badge.
 * Sebelumnya definisi ini tersalin di halaman daftar pesanan dan invoice.
 */

export type OrderStatus =
    | 'QUEUED'
    | 'WASHING'
    | 'DRYING'
    | 'IRONING'
    | 'READY'
    | 'TAKEN';

export type PaymentStatus = 'UNPAID' | 'PENDING' | 'SETTLEMENT' | 'FAILURE';

export function orderStatusLabel(status: OrderStatus): string {
    const labels: Record<OrderStatus, string> = {
        QUEUED: 'Antri',
        WASHING: 'Cuci',
        DRYING: 'Kering',
        IRONING: 'Setrika',
        READY: 'Siap',
        TAKEN: 'Diambil',
    };
    return labels[status] || status;
}

export function orderStatusBadge(status: OrderStatus): string {
    const map: Record<OrderStatus, string> = {
        QUEUED: 'bg-info',
        WASHING: 'bg-warning',
        DRYING: 'bg-primary',
        IRONING: 'bg-secondary',
        READY: 'bg-success',
        TAKEN: 'bg-dark',
    };
    return map[status] || 'bg-secondary';
}

/** Label PENDING berbeda per konteks: daftar cukup "DP", invoice lebih lengkap. */
export function paymentLabel(status: PaymentStatus, pendingLabel = 'DP'): string {
    if (status === 'SETTLEMENT') return 'Lunas';
    if (status === 'UNPAID') return 'Belum dibayar';
    if (status === 'PENDING') return pendingLabel;
    if (status === 'FAILURE') return 'Gagal';
    return status;
}

export function paymentBadge(status: PaymentStatus): string {
    if (status === 'SETTLEMENT') return 'bg-success';
    if (status === 'UNPAID') return 'bg-danger';
    if (status === 'PENDING') return 'bg-warning';
    return 'bg-secondary';
}

/** Status berikutnya dalam alur pengerjaan, null bila sudah terakhir. */
export function getNextOrderStatus(current: OrderStatus): OrderStatus | null {
    const flow: OrderStatus[] = ['QUEUED', 'WASHING', 'DRYING', 'IRONING', 'READY', 'TAKEN'];
    const currentIndex = flow.indexOf(current);
    if (currentIndex === -1 || currentIndex === flow.length - 1) return null;
    return flow[currentIndex + 1];
}
