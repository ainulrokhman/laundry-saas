/**
 * Klien API terpusat untuk semua panggilan fetch dari sisi browser.
 *
 * Konvensi respons API proyek ini: { success, data?, error?, message? }.
 * Fungsi ini mengembalikan JSON apa adanya (perilaku sama seperti
 * `await res.json()` manual), tetapi melempar ApiError bila HTTP gagal
 * atau `success === false`, dengan pesan dari server bila ada.
 * Endpoint yang tidak memakai amplop success tetap bekerja.
 */

export interface ApiFieldError {
    field?: string;
    message?: string;
}

export class ApiError extends Error {
    status: number;
    /** Error per field dari server (validasi), bila ada. */
    errors?: ApiFieldError[];
    /** Payload data dari respons gagal, bila server mengirimnya. */
    data?: unknown;

    constructor(message: string, status: number, errors?: ApiFieldError[], data?: unknown) {
        super(message);
        this.name = 'ApiError';
        this.status = status;
        this.errors = errors;
        this.data = data;
    }
}

interface ApiEnvelope {
    success?: boolean;
    error?: string;
    message?: string;
    errors?: ApiFieldError[];
    data?: unknown;
}

export interface ApiFetchOptions {
    method?: string;
    /** Body yang akan di-JSON.stringify; header Content-Type diisi otomatis. */
    body?: unknown;
    headers?: Record<string, string>;
    signal?: AbortSignal;
    cache?: RequestCache;
}

export async function apiFetch<T = unknown>(url: string, options: ApiFetchOptions = {}): Promise<T> {
    const { method = 'GET', body, headers, signal, cache } = options;

    const response = await fetch(url, {
        method,
        signal,
        cache,
        headers: {
            ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
            ...headers,
        },
        body: body !== undefined ? JSON.stringify(body) : undefined,
    });

    const json = (await response.json().catch(() => null)) as (T & ApiEnvelope) | null;

    if (!response.ok || json?.success === false) {
        const message = json?.error || json?.message || `Permintaan gagal (${response.status})`;
        throw new ApiError(message, response.status, json?.errors, json?.data);
    }

    return json as T;
}

export const apiGet = <T = unknown>(url: string) => apiFetch<T>(url);
export const apiPost = <T = unknown>(url: string, body?: unknown) =>
    apiFetch<T>(url, { method: 'POST', body });
export const apiPut = <T = unknown>(url: string, body?: unknown) =>
    apiFetch<T>(url, { method: 'PUT', body });
export const apiPatch = <T = unknown>(url: string, body?: unknown) =>
    apiFetch<T>(url, { method: 'PATCH', body });
export const apiDelete = <T = unknown>(url: string) =>
    apiFetch<T>(url, { method: 'DELETE' });
