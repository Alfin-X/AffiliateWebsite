import { cache } from 'react';
import type { User } from '@supabase/supabase-js';
import { createClient } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/supabase/env';

export interface CurrentUser {
  user: User;
  isAdmin: boolean;
}

/**
 * Ambil user yang sedang login + status admin.
 *
 * Dibungkus `cache()` dari React sehingga dalam satu request (misalnya
 * layout + page + beberapa server action) pengecekan ke Supabase hanya
 * dilakukan SEKALI, bukan berulang-ulang.
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  if (!isSupabaseConfigured()) return null;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data: admin } = await supabase
    .from('admin_users')
    .select('id')
    .eq('id', user.id)
    .maybeSingle();

  return { user, isAdmin: Boolean(admin) };
});

export class UnauthorizedError extends Error {
  constructor(message = 'Unauthorized') {
    super(message);
    this.name = 'UnauthorizedError';
  }
}

/**
 * Pastikan yang memanggil adalah admin. Kalau bukan, lempar UnauthorizedError.
 * Mengembalikan Supabase client + user agar bisa langsung dipakai.
 */
export async function requireAdmin() {
  const current = await getCurrentUser();
  if (!current?.isAdmin) {
    throw new UnauthorizedError();
  }
  const supabase = await createClient();
  return { supabase, user: current.user };
}

/** Pastikan user sudah login (admin maupun pengunjung). */
export async function requireUser() {
  const current = await getCurrentUser();
  if (!current) {
    throw new UnauthorizedError('Silakan masuk terlebih dahulu');
  }
  const supabase = await createClient();
  return { supabase, user: current.user, isAdmin: current.isAdmin };
}
