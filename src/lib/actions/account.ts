'use server';

import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/supabase/env';
import { brandConfig } from '@/config/brand';
import { runAction, type ActionResult } from '@/lib/actions/result';
import { safeRedirectPath } from '@/lib/redirect';

const emailRule = z.string().trim().toLowerCase().email('Format email tidak valid');

const signInSchema = z.object({
  email: emailRule,
  password: z.string().min(1, 'Kata sandi wajib diisi'),
});

const signUpSchema = z.object({
  email: emailRule,
  password: z.string().min(8, 'Kata sandi minimal 8 karakter').max(72, 'Kata sandi maksimal 72 karakter'),
});

async function getSiteOrigin() {
  const h = await headers();
  const origin = h.get('origin');
  if (origin && /^https?:\/\//.test(origin)) return origin;
  return brandConfig.url;
}

function ensureConfigured() {
  if (!isSupabaseConfigured()) {
    throw new Error('Database belum dikonfigurasi. Hubungi pemilik website.');
  }
}

/** Masuk untuk pengunjung maupun admin. */
export async function signIn(input: {
  email: string;
  password: string;
}): Promise<ActionResult<{ isAdmin: boolean }>> {
  return runAction(async () => {
    ensureConfigured();
    const parsed = signInSchema.safeParse(input);
    if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? 'Data tidak valid');

    const supabase = await createClient();
    const { data, error } = await supabase.auth.signInWithPassword(parsed.data);

    if (error || !data.user) {
      if (error?.code === 'email_not_confirmed') {
        throw new Error('Email belum dikonfirmasi. Buka email Anda dan klik tautan konfirmasi terlebih dahulu.');
      }
      throw new Error('Email atau kata sandi salah');
    }

    const { data: admin } = await supabase
      .from('admin_users')
      .select('id')
      .eq('id', data.user.id)
      .maybeSingle();

    // Sengaja TIDAK memanggil revalidatePath di sini: halaman /masuk akan
    // dirender ulang dan langsung redirect (karena sudah login) sehingga
    // respons gagal. Browser melakukan muat ulang penuh setelah berhasil.
    return { isAdmin: Boolean(admin) };
  });
}

/** Daftar akun pengunjung baru. */
export async function signUp(input: {
  email: string;
  password: string;
  next?: string;
}): Promise<ActionResult<{ needsConfirmation: boolean }>> {
  return runAction(async () => {
    ensureConfigured();
    const parsed = signUpSchema.safeParse(input);
    if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? 'Data tidak valid');

    const origin = await getSiteOrigin();
    const next = safeRedirectPath(input.next, '/');

    const supabase = await createClient();
    const { data, error } = await supabase.auth.signUp({
      email: parsed.data.email,
      password: parsed.data.password,
      options: {
        emailRedirectTo: `${origin}/auth/callback?next=${encodeURIComponent(next)}`,
      },
    });

    if (error) {
      if (error.code === 'user_already_exists') throw new Error('Email ini sudah terdaftar. Silakan masuk.');
      if (error.code === 'weak_password') throw new Error('Kata sandi terlalu lemah. Gunakan kombinasi huruf dan angka.');
      if (error.code === 'over_email_send_rate_limit' || error.status === 429) {
        throw new Error('Terlalu banyak pendaftaran dalam waktu singkat. Coba lagi beberapa saat lagi.');
      }
      console.error('signUp error:', error);
      throw new Error('Pendaftaran gagal. Silakan coba lagi.');
    }

    // Supabase tidak memberi error untuk email yang sudah terdaftar (demi privasi),
    // tetapi mengembalikan user tanpa "identities".
    if (data.user && data.user.identities?.length === 0) {
      throw new Error('Email ini sudah terdaftar. Silakan masuk.');
    }

    // Jika "Confirm email" dimatikan di Supabase, sesi langsung aktif.
    return { needsConfirmation: !data.session };
  });
}

/** Keluar lalu kembali ke beranda. Dipakai sebagai action <form>. */
export async function signOut() {
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  revalidatePath('/', 'layout');
  redirect('/');
}
