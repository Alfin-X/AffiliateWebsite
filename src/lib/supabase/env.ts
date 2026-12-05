// Konfigurasi Supabase dibaca dari environment variable.
//
// Mendukung beberapa nama variabel:
// - NEXT_PUBLIC_SUPABASE_URL           (nama standar)
// - NEXT_PUBLIC_SUPABASE_ANON_KEY      (nama standar)
// - NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY (nama baru dari integrasi Supabase ↔ Vercel)
// - SUPABASE_URL / SUPABASE_ANON_KEY   (fallback, hanya di server)
//
// Catatan: variabel NEXT_PUBLIC_* harus ditulis literal agar bisa di-inline
// oleh Next.js ke kode browser.

export interface SupabaseConfig {
  url: string;
  anonKey: string;
}

export function getSupabaseConfig(): SupabaseConfig | null {
  const url =
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    (typeof window === 'undefined' ? process.env.SUPABASE_URL : undefined);

  const anonKey =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    (typeof window === 'undefined' ? process.env.SUPABASE_ANON_KEY : undefined);

  if (!url || !anonKey) return null;
  return { url, anonKey };
}

export function isSupabaseConfigured(): boolean {
  return getSupabaseConfig() !== null;
}

export class SupabaseConfigError extends Error {
  constructor() {
    super(
      'Supabase belum dikonfigurasi: set NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_ANON_KEY ' +
        'di environment variables (Vercel → Settings → Environment Variables), lalu redeploy.'
    );
    this.name = 'SupabaseConfigError';
  }
}
