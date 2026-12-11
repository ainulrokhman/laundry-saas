/**
 * Admin Subscription Update API (SUPERADMIN)
 * 
 * PUT /api/admin/subscriptions/[userId]
 * Update owner's subscription package and expiry
 */

import { NextRequest, NextResponse } from 'next/server';
import { withAdminAuth } from '@/lib/proxy/route-proxy';
import { ExtendedSession } from '@/lib/auth';
import { SubscriptionManagementService } from '@/services/admin/SubscriptionManagementService';
import { z } from 'zod';
import { getErrorMessage } from '@/lib/utils';

const subscriptionService = new SubscriptionManagementService();

const updateSchema = z.object({
    packageId: z.string().min(1, 'Package ID is required'),
    expiresAt: z.string().nullable(), // ISO Date string or null
});

// Using Request type to match withAdminAuth signature, but it receives NextRequest at runtime
export const PUT = withAdminAuth(async (request: Request, session: ExtendedSession, context: { params: Promise<{ userId: string }> }) => {
    try {
        const body = await request.json();
        const { packageId, expiresAt } = updateSchema.parse(body);
        const { userId } = await context.params;

        const expiryDate = expiresAt ? new Date(expiresAt) : null;

        await subscriptionService.updateSubscription(userId, packageId, expiryDate);

        return NextResponse.json({
            success: true,
            message: 'Subscription updated successfully',
        });
    } catch (error) {
        console.error('Error updating subscription:', error);

        if (error instanceof z.ZodError) {
            return NextResponse.json(
                { success: false, error: 'Invalid data', details: error.issues },
                { status: 400 }
            );
        }

        return NextResponse.json(
            { success: false, error: getErrorMessage(error, 'Failed to update subscription') },
            { status: 500 }
        );
    }
});
