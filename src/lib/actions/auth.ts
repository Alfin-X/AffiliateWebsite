'use server';

import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';

export async function login(formData: FormData) {
  const supabase = await createClient();

  const email = formData.get('email') as string;
  const password = formData.get('password') as string;

  if (!email || !password) {
    return { error: 'Email dan password wajib diisi' };
  }

  const { error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    return { error: 'Email atau password salah' };
  }

  // Verify user is admin
  const { data: admin } = await supabase
    .from('admin_users')
    .select('id')
    .eq('id', (await supabase.auth.getUser()).data.user?.id)
    .single();

  if (!admin) {
    await supabase.auth.signOut();
    return { error: 'Akun ini tidak memiliki akses admin' };
  }

  redirect('/admin');
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect('/admin/login');
}

export async function getSession() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) return null;

  const { data: admin } = await supabase
    .from('admin_users')
    .select('id, email')
    .eq('id', user.id)
    .single();

  return admin ? { user, isAdmin: true } : { user, isAdmin: false };
}