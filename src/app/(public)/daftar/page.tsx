import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth/session';
import { safeRedirectPath } from '@/lib/redirect';
import { AuthForm } from '@/components/site/AuthForm';

export const metadata: Metadata = {
  title: 'Daftar',
  robots: { index: false },
};

export default async function SignUpPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const params = await searchParams;
  const next = safeRedirectPath(params.next, '/');

  if (await getCurrentUser()) redirect(next);

  return (
    <main className="flex items-center justify-center px-4 py-12 sm:py-20">
      <AuthForm mode="daftar" next={next} />
    </main>
  );
}
