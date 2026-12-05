'use client';

import { createBrowserClient } from '@supabase/ssr';
import { getSupabaseConfig, SupabaseConfigError } from './env';

export function createClient() {
  const config = getSupabaseConfig();
  if (!config) {
    throw new SupabaseConfigError();
  }
  return createBrowserClient(config.url, config.anonKey);
}
