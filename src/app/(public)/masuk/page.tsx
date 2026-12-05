import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth/session';
import { safeRedirectPath } from '@/lib/redirect';
import { AuthForm } from '@/components/site/AuthForm';

export const metadata: Metadata = {
  title: 'Masuk',
  robots: { index: false },
};

const NOTICES = {
  tautan: { variant: 'error', message: 'Tautan konfirmasi tidak valid atau sudah kedaluwarsa. Silakan masuk atau daftar ulang.' },
} as const;

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const params = await searchParams;
  const next = safeRedirectPath(params.next, '/');

  if (await getCurrentUser()) redirect(next);

  const notice = params.error === 'tautan' ? NOTICES.tautan : null;

  return (
    <main className="flex items-center justify-center px-4 py-12 sm:py-20">
      <AuthForm mode="masuk" next={next} notice={notice} />
    </main>
  );
}
