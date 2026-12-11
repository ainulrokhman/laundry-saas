/**
 * Augmentasi tipe NextAuth: field kustom sesi laundry.
 *
 * Dengan deklarasi ini, `session.user.role` dan kawan-kawan bertipe
 * jelas di seluruh aplikasi tanpa cast `as any`.
 */

import type { Role } from '@/generated/prisma';

declare module 'next-auth' {
  interface User {
    outletId: string | null;
    role: Role;
    phone: string;
  }

  interface Session {
    user: {
      id: string;
      userId: string;
      outletId: string | null;
      role: Role;
      phone: string;
      name?: string | null;
      email?: string | null;
      image?: string | null;
    };
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    userId?: string;
    outletId?: string | null;
    role?: Role;
    phone?: string;
  }
}

declare module '@auth/core/jwt' {
  interface JWT {
    userId?: string;
    outletId?: string | null;
    role?: Role;
    phone?: string;
  }
}
