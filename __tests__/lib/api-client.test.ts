/**
 * API client tests (src/lib/api-client.ts)
 *
 * Memastikan amplop respons { success, error, message } diterjemahkan
 * menjadi nilai kembalian atau ApiError secara konsisten.
 */

import { apiFetch, apiPost, ApiError } from '@/lib/api-client';

function mockFetch(status: number, body: unknown) {
    return vi.fn().mockResolvedValue({
        ok: status >= 200 && status < 300,
        status,
        json: () => Promise.resolve(body),
    });
}

describe('apiFetch', () => {
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('mengembalikan JSON apa adanya saat sukses', async () => {
        vi.stubGlobal('fetch', mockFetch(200, { success: true, data: [1, 2] }));
        await expect(apiFetch('/api/x')).resolves.toEqual({ success: true, data: [1, 2] });
    });

    it('tetap bekerja untuk endpoint tanpa amplop success', async () => {
        vi.stubGlobal('fetch', mockFetch(200, { package: { slug: 'wangi' } }));
        await expect(apiFetch('/api/x')).resolves.toEqual({ package: { slug: 'wangi' } });
    });

    it('melempar ApiError dengan pesan server saat HTTP gagal', async () => {
        vi.stubGlobal('fetch', mockFetch(400, { success: false, error: 'Data tidak valid' }));
        await expect(apiFetch('/api/x')).rejects.toThrowError(
            expect.objectContaining({ name: 'ApiError', message: 'Data tidak valid', status: 400 })
        );
    });

    it('melempar ApiError saat success false meski HTTP 200', async () => {
        vi.stubGlobal('fetch', mockFetch(200, { success: false, message: 'Gagal memuat' }));
        await expect(apiFetch('/api/x')).rejects.toBeInstanceOf(ApiError);
    });

    it('memakai pesan bawaan bila server tidak memberi pesan', async () => {
        vi.stubGlobal('fetch', mockFetch(500, null));
        await expect(apiFetch('/api/x')).rejects.toThrowError('Permintaan gagal (500)');
    });

    it('membawa error per field dari server', async () => {
        vi.stubGlobal(
            'fetch',
            mockFetch(422, {
                success: false,
                message: 'Validasi gagal',
                errors: [{ field: 'name', message: 'Nama wajib diisi' }],
            })
        );
        await expect(apiFetch('/api/x')).rejects.toThrowError(
            expect.objectContaining({
                errors: [{ field: 'name', message: 'Nama wajib diisi' }],
            })
        );
    });

    it('membawa payload data dari respons gagal', async () => {
        vi.stubGlobal(
            'fetch',
            mockFetch(429, {
                success: false,
                error: 'Terlalu banyak permintaan',
                data: { remaining: 0, resetAt: '2026-12-11T10:00:00Z' },
            })
        );
        await expect(apiFetch('/api/x')).rejects.toThrowError(
            expect.objectContaining({
                data: { remaining: 0, resetAt: '2026-12-11T10:00:00Z' },
            })
        );
    });

    it('apiPost mengirim body JSON dengan header Content-Type', async () => {
        const fetchMock = mockFetch(201, { success: true });
        vi.stubGlobal('fetch', fetchMock);
        await apiPost('/api/x', { name: 'Bersih' });
        expect(fetchMock).toHaveBeenCalledWith('/api/x', {
            method: 'POST',
            signal: undefined,
            cache: undefined,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name: 'Bersih' }),
        });
    });
});
