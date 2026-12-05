import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

// Next.js 16: file `middleware.ts` sudah diganti menjadi `proxy.ts`.
// Proxy ini memperbarui (refresh) sesi Supabase agar Server Components
// di area admin selalu mendapatkan sesi login yang valid.
export async function proxy(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  // Jangan bikin seluruh situs error kalau env belum diset
  if (!supabaseUrl || !supabaseAnonKey) {
    return supabaseResponse;
  }

  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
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
  // Hanya area admin yang butuh sesi login; halaman publik tidak perlu
  matcher: ['/admin/:path*', '/api/admin/:path*'],
};
