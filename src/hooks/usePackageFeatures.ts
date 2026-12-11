import { useState, useEffect } from 'react';
import { PackageFeature, PackageDefinition } from '@/constants/packageFeatures';
import { apiFetch } from '@/lib/api-client';

interface PackageInfo {
    package: PackageDefinition;
    isExpired: boolean;
    expiresAt: string | null;
    features: PackageFeature[];
}

export function usePackageFeatures() {
    const [data, setData] = useState<PackageInfo | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<Error | null>(null);

    useEffect(() => {
        async function fetchPackage() {
            try {
                const json = await apiFetch<PackageInfo>('/api/dashboard/subscription/current-package');
                setData(json);
            } catch (err) {
                setError(err instanceof Error ? err : new Error(String(err)));
                console.error('Error in usePackageFeatures:', err);
            } finally {
                setIsLoading(false);
            }
        }

        fetchPackage();
    }, []);

    const hasFeature = (feature: PackageFeature): boolean => {
        if (!data) return false;
        // If expired, the backend already returns filtered features (KUCEK features)
        // So we just check inclusion.
        return data.features.includes(feature);
    };

    const isPro = data?.package?.slug !== 'kucek';

    return {
        package: data?.package,
        features: data?.features || [],
        isExpired: data?.isExpired || false,
        expiresAt: data?.expiresAt ? new Date(data.expiresAt) : null,
        isLoading,
        error,
        hasFeature,
        isPro,
    };
}
