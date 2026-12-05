import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { getSupabaseConfig, SupabaseConfigError } from './env';

export async function createClient() {
  const config = getSupabaseConfig();
  if (!config) {
    throw new SupabaseConfigError();
  }

  const cookieStore = await cookies();

  return createServerClient(config.url, config.anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          );
        } catch {
          // Dipanggil dari Server Component — aman diabaikan karena
          // sesi sudah di-refresh oleh src/proxy.ts.
        }
      },
    },
  });
}
