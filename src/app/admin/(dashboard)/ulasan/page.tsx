import type { Metadata } from 'next';
import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { getAdminReviews, type AdminReviewFilter } from '@/lib/actions/admin-reviews';
import { Card } from '@/components/ui/Card';
import { Alert } from '@/components/ui/Alert';
import { AdminReviewItem, AdminReviewSearch } from '@/components/admin/ReviewAdmin';
import { cn } from '@/lib/utils';

export const metadata: Metadata = {
  title: 'Ulasan',
};

interface PageProps {
  searchParams: Promise<{ filter?: string; bintang?: string; q?: string; halaman?: string }>;
}

const FILTERS: Array<{ value: AdminReviewFilter; label: string; countKey: 'semua' | 'belumDibalas' | 'disembunyikan' }> = [
  { value: 'semua', label: 'Semua', countKey: 'semua' },
  { value: 'belum-dibalas', label: 'Belum dibalas', countKey: 'belumDibalas' },
  { value: 'disembunyikan', label: 'Disembunyikan', countKey: 'disembunyikan' },
];

export default async function AdminReviewsPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const filter: AdminReviewFilter =
    params.filter === 'belum-dibalas' || params.filter === 'disembunyikan' ? params.filter : 'semua';
  const rating = params.bintang ? parseInt(params.bintang, 10) : null;
  const q = params.q?.trim() || '';
  const page = Math.max(1, parseInt(params.halaman || '1', 10) || 1);

  const data = await getAdminReviews({ filter, rating, q, page });

  const href = (overrides: Record<string, string | number | null>) => {
    const next = new URLSearchParams();
    const merged = { filter, bintang: rating, q, halaman: page, ...overrides };
    if (merged.filter && merged.filter !== 'semua') next.set('filter', String(merged.filter));
    if (merged.bintang) next.set('bintang', String(merged.bintang));
    if (merged.q) next.set('q', String(merged.q));
    if (merged.halaman && Number(merged.halaman) > 1) next.set('halaman', String(merged.halaman));
    const query = next.toString();
    return query ? `/admin/ulasan?${query}` : '/admin/ulasan';
  };

  const chip = (active: boolean) =>
    cn(
      'inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium transition-colors',
      active
        ? 'bg-emerald-600 text-white'
        : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700'
    );

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-zinc-900 dark:text-white">Ulasan Produk</h1>
        <p className="mt-1 text-zinc-500 dark:text-zinc-400">
          Ulasan dari pengunjung langsung tampil di website. Di sini Anda bisa membalas, menyembunyikan, atau menghapusnya.
        </p>
      </div>

      {data.tableMissing ? (
        <Alert variant="warning">
          Tabel ulasan belum dibuat di database. Buka Supabase → <strong>SQL Editor</strong>, tempel isi file{' '}
          <code>supabase/migrations/006_product_reviews.sql</code>, lalu klik <strong>Run</strong>. Setelah itu muat ulang
          halaman ini.
        </Alert>
      ) : (
        <Card>
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2" aria-label="Saring status">
              {FILTERS.map((f) => (
                <Link key={f.value} href={href({ filter: f.value, halaman: 1 })} className={chip(filter === f.value)}>
                  {f.label}
                  <span className="rounded-full bg-black/10 px-1.5 text-xs dark:bg-white/10">{data.counts[f.countKey]}</span>
                </Link>
              ))}
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap gap-1.5" aria-label="Saring bintang">
                <Link href={href({ bintang: null, halaman: 1 })} className={chip(!rating)}>
                  Semua bintang
                </Link>
                {[5, 4, 3, 2, 1].map((star) => (
                  <Link key={star} href={href({ bintang: star, halaman: 1 })} className={chip(rating === star)}>
                    {star}★
                  </Link>
                ))}
              </div>
              <AdminReviewSearch initialQuery={q} />
            </div>
          </div>

          <div className="mt-6 border-t border-zinc-200 dark:border-zinc-800">
            {data.reviews.length === 0 ? (
              <p className="py-12 text-center text-zinc-500 dark:text-zinc-400">
                {data.counts.semua === 0 ? 'Belum ada ulasan dari pengunjung.' : 'Tidak ada ulasan yang cocok dengan filter.'}
              </p>
            ) : (
              <ul className="divide-y divide-zinc-200 dark:divide-zinc-800">
                {data.reviews.map((review) => (
                  <li key={review.id} className="py-5">
                    <AdminReviewItem review={review} />
                  </li>
                ))}
              </ul>
            )}
          </div>

          {data.totalPages > 1 && (
            <nav className="mt-4 flex items-center justify-between border-t border-zinc-200 pt-4 text-sm dark:border-zinc-800" aria-label="Halaman ulasan">
              {page > 1 ? (
                <Link href={href({ halaman: page - 1 })} className="inline-flex items-center gap-1 text-emerald-700 hover:underline dark:text-emerald-400">
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" /> Sebelumnya
                </Link>
              ) : (
                <span />
              )}
              <span className="text-zinc-500">
                Halaman {page} dari {data.totalPages}
              </span>
              {page < data.totalPages ? (
                <Link href={href({ halaman: page + 1 })} className="inline-flex items-center gap-1 text-emerald-700 hover:underline dark:text-emerald-400">
                  Berikutnya <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              ) : (
                <span />
              )}
            </nav>
          )}
        </Card>
      )}
    </div>
  );
}
