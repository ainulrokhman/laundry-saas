/**
 * Utility Functions
 * 
 * Common helper functions used throughout the application.
 */

/**
 * Merge CSS classes (simple implementation)
 * For Tailwind class merging, consider installing clsx and tailwind-merge
 */
export function cn(...classes: (string | undefined | null | false)[]): string {
  return classes.filter(Boolean).join(' ');
}

/**
 * Normalize phone number for storage (without + prefix)
 * Example: 081234567890 -> 6281234567890
 * Use this for database storage
 */
export function normalizePhoneNumber(phone: string): string {
  // Remove all non-digit characters
  const digits = phone.replace(/\D/g, '');

  // If starts with 0, replace with 62
  if (digits.startsWith('0')) {
    return `62${digits.slice(1)}`;
  }

  // If doesn't start with 62, add it
  if (!digits.startsWith('62')) {
    return `62${digits}`;
  }

  return digits;
}

/**
 * Format phone number to display format (with + prefix)
 * Example: 081234567890 -> +6281234567890
 * Use this for display or WhatsApp API
 */
export function formatPhoneNumber(phone: string): string {
  const normalized = normalizePhoneNumber(phone);
  return `+${normalized}`;
}

/**
 * Validate phone number format (Indonesian)
 */
export function isValidPhoneNumber(phone: string): boolean {
  const digits = phone.replace(/\D/g, '');
  // Indonesian phone numbers: 10-13 digits after country code
  return digits.length >= 10 && digits.length <= 13;
}

/**
 * Mask sensitive data (e.g., phone numbers, names)
 * Example: "081234567890" -> "0812****7890"
 */
export function maskSensitiveData(data: string, visibleChars: number = 4): string {
  if (data.length <= visibleChars * 2) {
    return '*'.repeat(data.length);
  }

  const start = data.slice(0, visibleChars);
  const end = data.slice(-visibleChars);
  const masked = '*'.repeat(data.length - visibleChars * 2);

  return `${start}${masked}${end}`;
}

/**
 * Generate random tracking code
 */
export function generateTrackingCode(length: number = 8): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

/**
 * Format currency (Indonesian Rupiah)
 */
export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(amount);
}

/**
 * Format date to Indonesian format
 */
export function formatDate(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return new Intl.DateTimeFormat('id-ID', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(d);
}

/**
 * Format datetime to dd/mm/yy H:i format
 * Example: 27/01/26 22:19
 */
export function formatDateTime(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;

  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = String(d.getFullYear()).slice(-2); // Last 2 digits
  const hours = String(d.getHours()).padStart(2, '0');
  const minutes = String(d.getMinutes()).padStart(2, '0');

  return `${day}/${month}/${year} ${hours}:${minutes}`;
}

/**
 * Generate slug from text (for outlet names, etc.)
 * Converts to lowercase, replaces spaces with hyphens, removes special chars
 */
export function generateSlug(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '') // Remove special characters
    .replace(/\s+/g, '-') // Replace spaces with hyphens
    .replace(/-+/g, '-') // Replace multiple hyphens with single hyphen
    .replace(/^-+|-+$/g, ''); // Remove leading/trailing hyphens
}

/** Ambil pesan dari nilai error tak dikenal, dengan teks cadangan. */
export function getErrorMessage(error: unknown, fallback = 'Terjadi kesalahan'): string {
  return error instanceof Error && error.message ? error.message : fallback;
}
