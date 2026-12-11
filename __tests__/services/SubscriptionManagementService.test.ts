/**
 * Subscription Management Service Tests (SUPERADMIN)
 * 
 * Tests for admin subscription management, payment approval/rejection
 */

import { describe, it, expect, beforeEach, afterAll } from 'vitest';
import { SubscriptionManagementService } from '@/services/admin/SubscriptionManagementService';
import { createTestPrismaClient, cleanupTestDatabase, isDatabaseAvailable } from '../utils/test-db';
import { createOutletData, createUserData } from '../utils/factories';
import { PaymentStatus, TransType } from '@/generated/prisma';

const describeDb = isDatabaseAvailable() ? describe : describe.skip;

describeDb('SubscriptionManagementService', () => {
    const prisma = createTestPrismaClient();
    const service = new SubscriptionManagementService();

    beforeEach(async () => {
        await cleanupTestDatabase(prisma);
    });

    afterAll(async () => {
        await cleanupTestDatabase(prisma);
        await prisma.$disconnect();
    });

    // Langganan kini melekat pada owner (User + SubscriptionPackage),
    // bukan lagi pada Outlet.
    async function createPackage(name = 'PRO') {
        return prisma.subscriptionPackage.create({
            data: {
                name,
                slug: name.toLowerCase(),
                price: 99000,
                features: [],
            },
        });
    }

    async function createOwner(overrides: {
        name?: string;
        packageId?: string | null;
        subscriptionExpiresAt?: Date | null;
        subscriptionStartedAt?: Date | null;
    } = {}) {
        return prisma.user.create({
            data: {
                ...createUserData({ role: 'OWNER', name: overrides.name }),
                packageId: overrides.packageId ?? null,
                subscriptionExpiresAt: overrides.subscriptionExpiresAt ?? null,
                subscriptionStartedAt: overrides.subscriptionStartedAt ?? null,
            },
        });
    }

    describe('getAllSubscriptions', () => {
        it('should return all owner subscriptions with correct data', async () => {
            const pkg = await createPackage();
            const now = new Date();

            const owner1 = await createOwner({
                name: 'Owner Aktif',
                packageId: pkg.id,
                subscriptionExpiresAt: new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000),
                subscriptionStartedAt: now,
            });
            await prisma.outlet.create({
                data: { ...createOutletData({ slug: 'active-outlet' }), ownerId: owner1.id },
            });

            const owner2 = await createOwner({
                name: 'Owner Kedaluwarsa',
                packageId: pkg.id,
                subscriptionExpiresAt: new Date('2024-01-01'), // Expired
                subscriptionStartedAt: new Date('2023-01-01'),
            });
            await prisma.outlet.create({
                data: { ...createOutletData({ slug: 'expired-outlet' }), ownerId: owner2.id },
            });

            const subscriptions = await service.getAllSubscriptions();

            expect(subscriptions).toHaveLength(2);
            expect(subscriptions[0].ownerName).toBeDefined();
            expect(subscriptions[0].packageName).toBe('PRO');
            expect(subscriptions[0].daysRemaining).toBeDefined();

            // Check expired status
            const expiredSub = subscriptions.find(s => s.userId === owner2.id);
            expect(expiredSub?.isExpired).toBe(true);
            const activeSub = subscriptions.find(s => s.userId === owner1.id);
            expect(activeSub?.isExpired).toBe(false);
            expect(activeSub?.outletCount).toBe(1);
        });

        it('should calculate days remaining correctly', async () => {
            const futureDate = new Date();
            futureDate.setDate(futureDate.getDate() + 30); // 30 days from now

            const owner = await createOwner({ subscriptionExpiresAt: futureDate });

            const subscriptions = await service.getAllSubscriptions();
            const sub = subscriptions.find(s => s.userId === owner.id);

            expect(sub?.daysRemaining).toBeGreaterThan(29);
            expect(sub?.daysRemaining).toBeLessThanOrEqual(30);
            expect(sub?.isExpired).toBe(false);
        });
    });

    describe('getPendingPayments', () => {
        it('should return only pending subscription payments', async () => {
            const outlet = await prisma.outlet.create({
                data: createOutletData({ slug: 'test-outlet' }),
            });

            // Create pending payment
            await prisma.transaction.create({
                data: {
                    outletId: outlet.id,
                    type: TransType.SUBSCRIPTION,
                    amount: 100000,
                    status: PaymentStatus.PENDING,
                    paymentMethod: 'TRANSFER',
                    proofUrl: 'https://example.com/proof.jpg',
                },
            });

            // Create settled payment (should not appear)
            await prisma.transaction.create({
                data: {
                    outletId: outlet.id,
                    type: TransType.SUBSCRIPTION,
                    amount: 50000,
                    status: PaymentStatus.SETTLEMENT,
                    paymentMethod: 'TRANSFER',
                },
            });

            const pending = await service.getPendingPayments();

            expect(pending).toHaveLength(1);
            expect(pending[0].amount).toBe(100000);
            expect(pending[0].proofUrl).toBe('https://example.com/proof.jpg');
        });
    });

    describe('approvePayment', () => {
        it('should approve payment and extend subscription', async () => {
            const pkg = await createPackage();
            const owner = await createOwner({ subscriptionExpiresAt: null });

            const transaction = await prisma.transaction.create({
                data: {
                    userId: owner.id,
                    packageId: pkg.id,
                    type: TransType.SUBSCRIPTION,
                    amount: 100000,
                    status: PaymentStatus.PENDING,
                    paymentMethod: 'TRANSFER',
                },
            });

            await service.approvePayment(transaction.id, 30);

            // Check transaction updated
            const updatedTx = await prisma.transaction.findUnique({
                where: { id: transaction.id },
            });
            expect(updatedTx?.status).toBe(PaymentStatus.SETTLEMENT);

            // Check owner subscription updated
            const updatedOwner = await prisma.user.findUnique({
                where: { id: owner.id },
            });
            expect(updatedOwner?.packageId).toBe(pkg.id);
            expect(updatedOwner?.subscriptionExpiresAt).toBeDefined();
            const expectedExpiry = Date.now() + 30 * 24 * 60 * 60 * 1000;
            expect(Math.abs(updatedOwner!.subscriptionExpiresAt!.getTime() - expectedExpiry)).toBeLessThan(5000);
        });

        it('should extend from current expiry if subscription is active', async () => {
            const currentExpiry = new Date();
            currentExpiry.setDate(currentExpiry.getDate() + 10); // Active, expires in 10 days

            const pkg = await createPackage();
            const owner = await createOwner({
                packageId: pkg.id,
                subscriptionExpiresAt: currentExpiry,
            });

            const transaction = await prisma.transaction.create({
                data: {
                    userId: owner.id,
                    packageId: pkg.id,
                    type: TransType.SUBSCRIPTION,
                    amount: 100000,
                    status: PaymentStatus.PENDING,
                    paymentMethod: 'TRANSFER',
                },
            });

            await service.approvePayment(transaction.id, 30);

            const updatedOwner = await prisma.user.findUnique({
                where: { id: owner.id },
            });

            // New expiry should be current expiry + 30 days
            const expectedExpiry = new Date(currentExpiry.getTime() + 30 * 24 * 60 * 60 * 1000);
            const actualExpiry = updatedOwner?.subscriptionExpiresAt;

            expect(actualExpiry).toBeDefined();
            if (actualExpiry) {
                const diff = Math.abs(actualExpiry.getTime() - expectedExpiry.getTime());
                expect(diff).toBeLessThan(1000); // Within 1 second
            }
        });

        it('should throw error if transaction not found', async () => {
            await expect(
                service.approvePayment('non-existent-id', 30)
            ).rejects.toThrow('Transaction not found');
        });

        it('should throw error if transaction not pending', async () => {
            const outlet = await prisma.outlet.create({
                data: createOutletData({ slug: 'test-outlet' }),
            });

            const transaction = await prisma.transaction.create({
                data: {
                    outletId: outlet.id,
                    type: TransType.SUBSCRIPTION,
                    amount: 100000,
                    status: PaymentStatus.SETTLEMENT, // Already settled
                    paymentMethod: 'TRANSFER',
                },
            });

            await expect(
                service.approvePayment(transaction.id, 30)
            ).rejects.toThrow('Transaction is not pending');
        });
    });

    describe('rejectPayment', () => {
        it('should reject payment with reason', async () => {
            const outlet = await prisma.outlet.create({
                data: createOutletData({ slug: 'test-outlet' }),
            });

            const transaction = await prisma.transaction.create({
                data: {
                    outletId: outlet.id,
                    type: TransType.SUBSCRIPTION,
                    amount: 100000,
                    status: PaymentStatus.PENDING,
                    paymentMethod: 'TRANSFER',
                },
            });

            await service.rejectPayment(transaction.id, 'Invalid payment proof');

            const updatedTx = await prisma.transaction.findUnique({
                where: { id: transaction.id },
            });

            expect(updatedTx?.status).toBe(PaymentStatus.FAILURE);

        });

        it('should throw error if transaction not pending', async () => {
            const outlet = await prisma.outlet.create({
                data: createOutletData({ slug: 'test-outlet' }),
            });

            const transaction = await prisma.transaction.create({
                data: {
                    outletId: outlet.id,
                    type: TransType.SUBSCRIPTION,
                    amount: 100000,
                    status: PaymentStatus.SETTLEMENT,
                    paymentMethod: 'TRANSFER',
                },
            });

            await expect(
                service.rejectPayment(transaction.id, 'Test reason')
            ).rejects.toThrow('Transaction is not pending');
        });
    });

    describe('getSubscriptionStats', () => {
        it('should return correct statistics', async () => {
            const now = new Date();
            const futureDate = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
            const pastDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

            // Active subscription
            const owner1 = await createOwner({ subscriptionExpiresAt: futureDate });
            // Expired subscription
            await createOwner({ subscriptionExpiresAt: pastDate });
            // Free owner (no subscription)
            await createOwner({ subscriptionExpiresAt: null });

            // Pending payment
            await prisma.transaction.create({
                data: {
                    userId: owner1.id,
                    type: TransType.SUBSCRIPTION,
                    amount: 50000,
                    status: PaymentStatus.PENDING,
                    paymentMethod: 'TRANSFER',
                },
            });

            // Settled payment
            await prisma.transaction.create({
                data: {
                    userId: owner1.id,
                    type: TransType.SUBSCRIPTION,
                    amount: 100000,
                    status: PaymentStatus.SETTLEMENT,
                    paymentMethod: 'TRANSFER',
                },
            });

            const stats = await service.getSubscriptionStats();

            expect(stats.totalOwners).toBe(3);
            expect(stats.activeSubscriptions).toBe(1);
            expect(stats.expiredSubscriptions).toBe(1);
            expect(stats.pendingPayments).toBe(1);
            expect(stats.totalRevenue).toBe(100000);
        });
    });
});
