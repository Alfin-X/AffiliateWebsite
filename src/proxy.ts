import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { getSupabaseConfig } from '@/lib/supabase/env';

// Next.js 16: file `middleware.ts` sudah diganti menjadi `proxy.ts`.
// Proxy ini memperbarui (refresh) sesi Supabase agar Server Components
// (area admin & header situs) selalu mendapatkan sesi login yang valid.
export async function proxy(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  // Jangan bikin seluruh situs error kalau env belum diset
  const supabaseConfig = getSupabaseConfig();
  if (!supabaseConfig) {
    return supabaseResponse;
  }

  // Pengunjung yang belum pernah login tidak punya cookie sesi Supabase →
  // tidak perlu menghubungi Supabase sama sekali (halaman tetap cepat).
  const hasSessionCookie = request.cookies.getAll().some((c) => c.name.startsWith('sb-'));
  if (!hasSessionCookie) {
    return supabaseResponse;
  }

  const supabase = createServerClient(supabaseConfig.url, supabaseConfig.anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        supabaseResponse = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options)
        );
      },
    },
  });

  try {
    // Refresh sesi jika sudah kedaluwarsa
    await supabase.auth.getUser();
  } catch (error) {
    console.error('Proxy: gagal refresh sesi Supabase', error);
  }

  return supabaseResponse;
}

export const config = {
  // Semua halaman (admin & publik, karena pengunjung kini bisa login),
  // kecuali file statis, gambar, ikon, dan health check.
  matcher: [
    '/((?!_next/static|_next/image|favicon\\.ico|icon|apple-icon|manifest\\.webmanifest|opengraph-image|api/health|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)',
  ],
};
