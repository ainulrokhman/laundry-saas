/**
 * GET /api/dashboard/packages
 * 
 * Get all active packages for selection (OWNER)
 */

import { NextResponse } from 'next/server';
import { withAuth } from '@/lib/proxy/route-proxy';
import { Role } from '@/generated/prisma';
import { PackageManagementService } from '@/services/admin/PackageManagementService';
import { getErrorMessage } from '@/lib/utils';

export const GET = withAuth(async () => {
    try {
        const service = new PackageManagementService();
        const packages = await service.getAllPackages(false); // Only active packages

        return NextResponse.json(packages);
    } catch (error) {
        console.error('Error fetching packages:', error);
        return NextResponse.json(
            { error: getErrorMessage(error, 'Failed to fetch packages') },
            { status: 500 }
        );
    }
}, { roles: [Role.OWNER], requireOutlet: false });
