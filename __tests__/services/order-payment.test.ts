/**
 * Order payment logic tests (src/services/order-payment.ts)
 */

import { decidePayment, quotaAmountForItems, roundIdr } from '@/services/order-payment';

describe('roundIdr', () => {
    it('membulatkan ke rupiah utuh', () => {
        expect(roundIdr(1500.4)).toBe(1500);
        expect(roundIdr(1500.5)).toBe(1501);
    });
});

describe('quotaAmountForItems' , () => {
    const items = [
        { serviceUnit: 'kg', quantity: 2.5 },
        { serviceUnit: 'KG', quantity: 1 },
        { serviceUnit: 'pcs', quantity: 3 },
        { serviceUnit: null, quantity: 9 },
    ];

    it('menjumlah unit kg saja untuk kuota KG', () => {
        expect(quotaAmountForItems(items, 'KG' as never)).toBe(3.5);
    });

    it('menjumlah unit pcs saja untuk kuota PCS', () => {
        expect(quotaAmountForItems(items, 'PCS' as never)).toBe(3);
    });
});

describe('decidePayment', () => {
    const now = new Date('2026-12-11T00:00:00Z');
    const dasar = { useQuota: false, paid: false, dpAmount: 0, totalAmount: 50000, now };

    it('kuota selalu lunas dengan metode QUOTA', () => {
        const hasil = decidePayment({ ...dasar, useQuota: true });
        expect(hasil).toEqual({ paymentStatus: 'SETTLEMENT', paidAt: now, paymentMethod: 'QUOTA' });
    });

    it('tanda lunas memakai paidAt input bila ada', () => {
        const hasil = decidePayment({ ...dasar, paid: true, paidAtInput: '2026-12-01T00:00:00Z' });
        expect(hasil.paymentStatus).toBe('SETTLEMENT');
        expect(hasil.paidAt?.toISOString()).toBe('2026-12-01T00:00:00.000Z');
    });

    it('DP menutup total menjadi lunas', () => {
        expect(decidePayment({ ...dasar, dpAmount: 50000 }).paymentStatus).toBe('SETTLEMENT');
    });

    it('DP sebagian menjadi pending tanpa paidAt', () => {
        const hasil = decidePayment({ ...dasar, dpAmount: 20000 });
        expect(hasil).toEqual({ paymentStatus: 'PENDING', paidAt: null, paymentMethod: null });
    });

    it('tanpa pembayaran menjadi unpaid', () => {
        expect(decidePayment(dasar).paymentStatus).toBe('UNPAID');
    });
});
