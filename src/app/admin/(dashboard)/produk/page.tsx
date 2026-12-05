import { Suspense } from 'react';
import { getAdminProducts, getAdminCategories } from '@/lib/actions/admin';
import { AdminProductsTable } from '@/components/admin/AdminProductsTable';
import { AdminProductsToolbar } from '@/components/admin/AdminProductsToolbar';
import { Pagination } from '@/components/products/Pagination';
import { Card } from '@/components/ui/Card';
import { formatDate } from '@/lib/utils';

export const revalidate = 0;

interface AdminProductsPageProps {
  searchParams: Promise<{
    q?: string;
    kategori?: string;
    status?: string;
    featured?: string;
    halaman?: string;
  }>;
}

async function AdminProductsContent({ searchParams }: AdminProductsPageProps) {
  const params = await searchParams;
  const page = parseInt(params.halaman || '1', 10);

  const [productsResult, categoriesResult] = await Promise.all([
    getAdminProducts({
      search: params.q || undefined,
      categorySlug: params.kategori || undefined,
      status: params.status as 'published' | 'draft' | undefined,
      featured: params.featured === 'true' ? true : undefined,
      page,
      limit: 20,
    }),
    getAdminCategories(),
  ]);

  const { products, pagination } = productsResult;
  const categories = categoriesResult || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-zinc-900 dark:text-white">Kelola Produk</h1>
          <p className="mt-1 text-zinc-500 dark:text-zinc-400">
            {pagination.total} produk • Halaman {pagination.page} dari {pagination.totalPages || 1}
          </p>
        </div>
      </div>

      <Card>
        <AdminProductsToolbar
          categories={categories}
          initialSearch={params.q || ''}
          initialCategory={params.kategori || null}
          initialStatus={(params.status === 'published' || params.status === 'draft') ? params.status : null}
          initialFeatured={params.featured === 'true'}
        />

        <AdminProductsTable products={products} />

        {pagination.totalPages > 1 && (
          <div className="mt-6 border-t border-zinc-200 dark:border-zinc-800 pt-6">
            <Pagination
              currentPage={pagination.page}
              totalPages={pagination.totalPages}
              baseParams={{
                ...(params.q && { q: params.q }),
                ...(params.kategori && { kategori: params.kategori }),
                ...(params.status && { status: params.status }),
                ...(params.featured && { featured: params.featured }),
              }}
            />
          </div>
        )}
      </Card>
    </div>
  );
}

export const metadata = {
  title: 'Kelola Produk',
};

export default function AdminProductsPage({ searchParams }: AdminProductsPageProps) {
  return (
    <Suspense fallback={
      <div className="animate-pulse space-y-6">
        <div className="h-8 bg-zinc-200 dark:bg-zinc-700 rounded w-48"></div>
        <div className="h-12 bg-zinc-200 dark:bg-zinc-700 rounded"></div>
        <div className="space-y-4">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-16 bg-zinc-200 dark:bg-zinc-700 rounded"></div>
          ))}
        </div>
      </div>
    }>
      <AdminProductsContent searchParams={searchParams} />
    </Suspense>
  );
}