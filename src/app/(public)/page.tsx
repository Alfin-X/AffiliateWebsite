import { Suspense } from 'react';
import Link from 'next/link';
import { Metadata } from 'next';
import { brandConfig } from '@/config/brand';
import { getCategories, getProducts, type ProductSort } from '@/lib/actions/products';
import { SortSelect } from '@/components/products/SortSelect';
import { SearchForm } from '@/components/products/SearchForm';
import { CategoryFilter } from '@/components/products/CategoryFilter';
import { ProductGrid } from '@/components/products/ProductGrid';
import { Pagination } from '@/components/products/Pagination';
import { Card } from '@/components/ui/Card';
import { formatDate } from '@/lib/utils';
import { isSupabaseConfigured } from '@/lib/supabase/env';

interface HomePageProps {
  searchParams: Promise<{
    q?: string;
    kategori?: string;
    halaman?: string;
    urut?: string;
  }>;
}

async function ProductCatalog({ searchParams }: HomePageProps) {
  const params = await searchParams;
  const search = params.q || '';
  const categorySlug = params.kategori || null;
  const page = parseInt(params.halaman || '1', 10);
  const sort: ProductSort = params.urut === 'rating' ? 'rating' : 'terbaru';

  const [categories, productsResult] = await Promise.all([
    getCategories(),
    getProducts({
      search: search || undefined,
      categorySlug: categorySlug || undefined,
      page,
      sort,
    }),
  ]);

  const { products, totalCount, totalPages } = productsResult;
  const pagination = { total: totalCount, totalPages, page, limit: 12 };

  return (
    <section className="py-8 sm:py-12" aria-labelledby="catalog-heading">
      <div className="container-custom">
        <header className="mb-8">
          <h1 id="catalog-heading" className="text-3xl sm:text-4xl font-bold text-zinc-900 dark:text-white tracking-tight">
            {brandConfig.name}
          </h1>
          <p className="mt-2 text-zinc-600 dark:text-zinc-400 text-lg">{brandConfig.tagline}</p>
        </header>

        <div className="grid gap-8 lg:grid-cols-4">
          <aside className="lg:col-span-1 space-y-6" aria-label="Filter dan pencarian">
            <Card className="sticky top-24">
              <SearchForm
                categories={categories.map((c: { slug: string; name: string }) => ({ slug: c.slug, name: c.name }))}
                initialSearch={search}
                initialCategory={categorySlug}
              />
            </Card>

            <Card>
              <h2 className="text-sm font-semibold text-zinc-900 dark:text-white mb-4">Kategori</h2>
              <CategoryFilter
                categories={categories}
                selectedCategory={categorySlug}
              />
            </Card>
          </aside>

          <main className="lg:col-span-3 space-y-6" role="main">
            {search || categorySlug ? (
              <div className="flex items-center gap-2 text-sm text-zinc-600 dark:text-zinc-400">
                <span>Menampilkan hasil untuk:</span>
                {search && (
                  <span className="font-medium text-zinc-900 dark:text-white">&quot;{search}&quot;</span>
                )}
                {search && categorySlug && <span>di</span>}
                {categorySlug && (
                  <span className="font-medium text-zinc-900 dark:text-white">
                    {categories.find((c: { slug: string; name: string }) => c.slug === categorySlug)?.name || categorySlug}
                  </span>
                )}
                <Link
                  href="/"
                  className="text-primary hover:underline ml-2"
                >
                  Reset filter
                </Link>
              </div>
            ) : null}

            {!isSupabaseConfigured() && (
              <div
                role="alert"
                className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-700 dark:bg-amber-900/20 dark:text-amber-200"
              >
                <p className="font-semibold">Database belum terhubung</p>
                <p className="mt-1">
                  Environment variable <code>NEXT_PUBLIC_SUPABASE_URL</code> dan{' '}
                  <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> belum diisi. Tambahkan di Vercel →
                  Settings → Environment Variables, lalu redeploy.
                </p>
              </div>
            )}

            <div className="flex items-center justify-end">
              <SortSelect value={sort} />
            </div>

            <ProductGrid products={products} />

            {pagination.totalPages > 1 && (
              <Pagination
                currentPage={pagination.page}
                totalPages={pagination.totalPages}
                baseParams={{
                  ...(search && { q: search }),
                  ...(categorySlug && { kategori: categorySlug }),
                  ...(sort !== 'terbaru' && { urut: sort }),
                }}
              />
            )}

            <footer className="pt-8 border-t border-zinc-200 dark:border-zinc-800 text-sm text-zinc-500 dark:text-zinc-400">
              <p className="text-center">
                Menampilkan {pagination.total} produk • Halaman {pagination.page} dari {pagination.totalPages || 1}
              </p>
              <p className="mt-2 text-center">
                Data diperbarui: {formatDate(new Date().toISOString())}
              </p>
            </footer>
          </main>
        </div>
      </div>
    </section>
  );
}

export const metadata: Metadata = {
  // `absolute` agar tidak menjadi "CYB Produk | CYB Produk" lewat template di layout
  title: { absolute: `${brandConfig.name} — ${brandConfig.tagline}` },
  description: brandConfig.description,
  openGraph: {
    title: `${brandConfig.name} — ${brandConfig.tagline}`,
    description: brandConfig.description,
    type: 'website',
  },
};

export default function HomePage({ searchParams }: HomePageProps) {
  return (
    <main className="flex-1">
      <Suspense fallback={
        <div className="container-custom py-8">
          <div className="animate-pulse space-y-8">
            <div className="h-8 bg-zinc-200 dark:bg-zinc-700 rounded w-3/4"></div>
            <div className="grid gap-4" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))' }}>
              {[...Array(8)].map((_, i) => (
                <div key={i} className="space-y-2">
                  <div className="aspect-square bg-zinc-200 dark:bg-zinc-700 rounded-xl"></div>
                  <div className="h-4 bg-zinc-200 dark:bg-zinc-700 rounded w-3/4"></div>
                  <div className="h-4 bg-zinc-200 dark:bg-zinc-700 rounded w-1/2"></div>
                </div>
              ))}
            </div>
          </div>
        </div>
      }>
        <ProductCatalog searchParams={searchParams} />
      </Suspense>
    </main>
  );
}export const dynamic = 'force-dynamic'
