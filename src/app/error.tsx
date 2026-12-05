'use client'; // Error boundary wajib Client Component

import { useEffect } from 'react';
import Link from 'next/link';

export default function Error({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const digest =
    error && typeof error === 'object' && 'digest' in error
      ? String((error as { digest?: string }).digest)
      : null;

  return (
    <main className="flex-1 flex items-center justify-center px-4 py-16">
      <div className="max-w-md text-center">
        <h1 className="text-2xl font-bold text-zinc-900 dark:text-white">Terjadi kesalahan</h1>
        <p className="mt-2 text-zinc-600 dark:text-zinc-400">
          Halaman ini gagal dimuat. Silakan coba lagi beberapa saat lagi.
        </p>
        <div className="mt-6 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => retry()}
            className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700"
          >
            Coba lagi
          </button>
          <Link
            href="/"
            className="rounded-lg border border-zinc-300 px-4 py-2 text-sm font-medium hover:bg-zinc-100 dark:border-zinc-600 dark:hover:bg-zinc-800"
          >
            Ke beranda
          </Link>
        </div>
        {digest && (
          <p className="mt-6 text-xs text-zinc-400">
            Kode error: <code>{digest}</code> (cari kode ini di Vercel → Logs)
          </p>
        )}
      </div>
    </main>
  );
}
