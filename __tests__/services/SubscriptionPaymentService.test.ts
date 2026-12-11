/**
 * Subscription Payment Service Tests (OWNER)
 * 
 * Tests for owner-side subscription payment operations
 */

import { describe, it, expect, beforeEach, afterAll } from 'vitest';
import { SubscriptionPaymentService } from '@/services/dashboard/SubscriptionPaymentService';
import { createTestPrismaClient, cleanupTestDatabase, isDatabaseAvailable } from '../utils/test-db';
import { createOutletData, createUserData } from '../utils/factories';
import { PaymentStatus, TransType } from '@/generated/prisma';

const describeDb = isDatabaseAvailable() ? describe : describe.skip;

describeDb('SubscriptionPaymentService', () => {
    const prisma = createTestPrismaClient();
    const service = new SubscriptionPaymentService();

    beforeEach(async () => {
        await cleanupTestDatabase(prisma);
    });

    afterAll(async () => {
        await cleanupTestDatabase(prisma);
        await prisma.$disconnect();
    });

    // Langganan kini melekat pada owner (User + SubscriptionPackage),
    // bukan lagi pada Outlet; semua metode service menerima userId.
    async function createPackage(name = 'PRO') {
        return prisma.subscriptionPackage.create({
            data: { name, slug: name.toLowerCase(), price: 99000, features: [] },
        });
    }

    async function createOwner(overrides: {
        packageId?: string | null;
        subscriptionExpiresAt?: Date | null;
        subscriptionStartedAt?: Date | null;
    } = {}) {
        return prisma.user.create({
            data: {
                ...createUserData({ role: 'OWNER' }),
                packageId: overrides.packageId ?? null,
                subscriptionExpiresAt: overrides.subscriptionExpiresAt ?? null,
                subscriptionStartedAt: overrides.subscriptionStartedAt ?? null,
            },
        });
    }

    describe('getCurrentSubscription', () => {
        it('should return active subscription status', async () => {
            const futureDate = new Date();
            futureDate.setDate(futureDate.getDate() + 15); // 15 days from now

            const pkg = await createPackage();
            const owner = await createOwner({
                packageId: pkg.id,
                subscriptionExpiresAt: futureDate,
                subscriptionStartedAt: new Date(),
            });

            const status = await service.getCurrentSubscription(owner.id);

            expect(status.tier).toBe('PRO');
            expect(status.isActive).toBe(true);
            expect(status.isExpired).toBe(false);
            expect(status.daysRemaining).toBeGreaterThan(14);
            expect(status.daysRemaining).toBeLessThanOrEqual(15);
        });

        it('should return expired subscription status', async () => {
            const pastDate = new Date();
            pastDate.setDate(pastDate.getDate() - 10); // 10 days ago

            const pkg = await createPackage();
            const owner = await createOwner({
                packageId: pkg.id,
                subscriptionExpiresAt: pastDate,
                subscriptionStartedAt: new Date('2024-01-01'),
            });

            const status = await service.getCurrentSubscription(owner.id);

            expect(status.tier).toBe('PRO');
            expect(status.isActive).toBe(false);
            expect(status.isExpired).toBe(true);
            expect(status.daysRemaining).toBeLessThan(0);
        });

        it('should handle owners without subscription', async () => {
            const owner = await createOwner({ subscriptionExpiresAt: null });

            const status = await service.getCurrentSubscription(owner.id);

            expect(status.tier).toBe('Free Trial');
            expect(status.expiresAt).toBeNull();
            expect(status.isActive).toBe(false);
            expect(status.isExpired).toBe(false);
            expect(status.daysRemaining).toBeNull();
        });

        it('should throw error if user not found', async () => {
            await expect(
                service.getCurrentSubscription('non-existent-id')
            ).rejects.toThrow('User not found');
        });
    });

    describe('uploadPaymentProof', () => {
        it('should create pending transaction with proof', async () => {
            const owner = await createOwner();
            const outlet = await prisma.outlet.create({
                data: { ...createOutletData({ slug: 'test-outlet' }), ownerId: owner.id },
            });

            const bankAccount = await prisma.bankAccount.create({
                data: {
                    outletId: outlet.id,
                    bankName: 'BCA',
                    accountNumber: '1234567890',
                    accountName: 'Test Account',
                },
            });

            const transactionId = await service.uploadPaymentProof(owner.id, {
                amount: 150000,
                proofUrl: 'https://cloudinary.com/proof.jpg',
                bankAccountId: bankAccount.id,
                description: 'Test payment',
            });

            expect(transactionId).toBeDefined();

            const transaction = await prisma.transaction.findUnique({
                where: { id: transactionId },
            });

            expect(transaction).toBeDefined();
            expect(transaction?.userId).toBe(owner.id);
            expect(transaction?.type).toBe(TransType.SUBSCRIPTION);
            expect(transaction?.amount).toBe(150000);
            expect(transaction?.status).toBe(PaymentStatus.PENDING);
            expect(transaction?.proofUrl).toBe('https://cloudinary.com/proof.jpg');
            expect(transaction?.bankAccountId).toBe(bankAccount.id);
        });

        it('should throw error if bank account not found', async () => {
            const owner = await createOwner();

            // Service tidak memvalidasi bankAccount secara eksplisit;
            // id yang tidak ada ditolak foreign key database.
            await expect(
                service.uploadPaymentProof(owner.id, {
                    amount: 100000,
                    proofUrl: 'https://example.com/proof.jpg',
                    bankAccountId: 'non-existent-bank-id',
                })
            ).rejects.toThrow();
        });
    });

    describe('getPaymentHistory', () => {
        it('should return subscription payments only', async () => {
            const owner = await createOwner();

            // Create subscription payment
            await prisma.transaction.create({
                data: {
                    userId: owner.id,
                    type: TransType.SUBSCRIPTION,
                    amount: 100000,
                    status: PaymentStatus.PENDING,
                    paymentMethod: 'TRANSFER',
                },
            });

            // Create laundry order payment (should not appear)
            await prisma.transaction.create({
                data: {
                    userId: owner.id,
                    type: TransType.LAUNDRY_ORDER,
                    amount: 50000,
                    status: PaymentStatus.SETTLEMENT,
                    paymentMethod: 'CASH',
                },
            });

            const history = await service.getPaymentHistory(owner.id);

            expect(history).toHaveLength(1);
            expect(history[0].type).toBe(TransType.SUBSCRIPTION);
            expect(history[0].amount).toBe(100000);
        });

        it('should return payments ordered by creation date (newest first)', async () => {
            const owner = await createOwner();

            const tx1 = await prisma.transaction.create({
                data: {
                    userId: owner.id,
                    type: TransType.SUBSCRIPTION,
                    amount: 100000,
                    status: PaymentStatus.SETTLEMENT,
                    paymentMethod: 'TRANSFER',
                    createdAt: new Date('2024-01-01'),
                },
            });

            const tx2 = await prisma.transaction.create({
                data: {
                    userId: owner.id,
                    type: TransType.SUBSCRIPTION,
                    amount: 150000,
                    status: PaymentStatus.PENDING,
                    paymentMethod: 'TRANSFER',
                    createdAt: new Date('2024-01-15'),
                },
            });

            const history = await service.getPaymentHistory(owner.id);

            expect(history[0].id).toBe(tx2.id); // Newest first
            expect(history[1].id).toBe(tx1.id);
        });

        it('should limit results to 50 payments', async () => {
            const owner = await createOwner();

            // Create 60 transactions
            for (let i = 0; i < 60; i++) {
                await prisma.transaction.create({
                    data: {
                        userId: owner.id,
                        type: TransType.SUBSCRIPTION,
                        amount: 100000,
                        status: PaymentStatus.SETTLEMENT,
                        paymentMethod: 'TRANSFER',
                    },
                });
            }

            const history = await service.getPaymentHistory(owner.id);

            expect(history.length).toBeLessThanOrEqual(50);
        });
    });
});
