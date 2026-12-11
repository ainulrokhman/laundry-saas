'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { apiFetch } from '@/lib/api-client';

interface UseApiDataResult<T> {
    data: T | null;
    isLoading: boolean;
    error: Error | null;
    refetch: () => Promise<void>;
}

/**
 * Hook ambil data GET dari API dengan keadaan loading/error seragam.
 * Menggantikan pola useState+useEffect+fetch yang berulang di halaman.
 * Beri `url = null` untuk menunda pengambilan (mis. menunggu parameter).
 */
export function useApiData<T = unknown>(url: string | null): UseApiDataResult<T> {
    const [data, setData] = useState<T | null>(null);
    const [isLoading, setIsLoading] = useState(url !== null);
    const [error, setError] = useState<Error | null>(null);
    const urlRef = useRef(url);
    urlRef.current = url;

    const refetch = useCallback(async () => {
        const currentUrl = urlRef.current;
        if (!currentUrl) return;
        setIsLoading(true);
        setError(null);
        try {
            setData(await apiFetch<T>(currentUrl));
        } catch (err) {
            setError(err instanceof Error ? err : new Error(String(err)));
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        if (url) void refetch();
    }, [url, refetch]);

    return { data, isLoading, error, refetch };
}
