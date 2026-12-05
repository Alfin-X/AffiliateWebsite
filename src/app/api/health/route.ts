import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { getSupabaseConfig } from '@/lib/supabase/env';

export const dynamic = 'force-dynamic';

// Halaman diagnosa: buka /api/health di browser untuk mengecek konfigurasi.
// Hanya menampilkan ADA / TIDAK ADA — nilai rahasia tidak pernah ditampilkan.
export async function GET() {
  const env = {
    NEXT_PUBLIC_SUPABASE_URL: Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL),
    NEXT_PUBLIC_SUPABASE_ANON_KEY: Boolean(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY),
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: Boolean(process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY),
    SUPABASE_URL: Boolean(process.env.SUPABASE_URL),
    SUPABASE_ANON_KEY: Boolean(process.env.SUPABASE_ANON_KEY),
    NEXT_PUBLIC_SITE_URL: Boolean(process.env.NEXT_PUBLIC_SITE_URL),
  };

  const config = getSupabaseConfig();
  const result: {
    ok: boolean;
    pesan: string;
    vercel_env: string | null;
    env: typeof env;
    database: Record<string, string>;
  } = {
    ok: false,
    pesan: '',
    vercel_env: process.env.VERCEL_ENV ?? null,
    env,
    database: {},
  };

  if (!config) {
    result.pesan =
      'Supabase BELUM dikonfigurasi. Isi NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_ANON_KEY ' +
      `di Vercel → Settings → Environment Variables (centang environment "${result.vercel_env ?? 'yang dipakai'}"), lalu Redeploy.`;
    return NextResponse.json(result, { status: 500 });
  }

  const supabase = createClient(config.url, config.anonKey, {
    auth: { persistSession: false },
  });

  // Cek apakah tabel hasil migrasi sudah ada & bisa dibaca
  for (const table of ['categories', 'products'] as const) {
    try {
      const { count, error } = await supabase
        .from(table)
        .select('*', { count: 'exact', head: true });
      result.database[table] = error
        ? `ERROR: ${error.message || error.code || 'tidak diketahui'}`
        : `OK (${count ?? 0} baris terlihat publik)`;
    } catch (e) {
      result.database[table] = `ERROR: ${e instanceof Error ? e.message : String(e)}`;
    }
  }

  const dbOk = Object.values(result.database).every((v) => v.startsWith('OK'));
  result.ok = dbOk;
  result.pesan = dbOk
    ? 'Semua beres: environment variable terbaca dan database bisa diakses.'
    : 'Environment variable terbaca, tapi database bermasalah. Pastikan file di supabase/migrations sudah dijalankan dan URL/key benar.';

  return NextResponse.json(result, { status: dbOk ? 200 : 500 });
}
