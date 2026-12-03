'use client';

import { Suspense } from 'react';
import { getProducts } from '@/lib/actions/products';
import { ProductGrid } from './ProductGrid';
import { ProductCardSkeleton } from '@/components/ui/Skeleton';

interface RelatedProductsProps {
  categoryId: string;
  currentProductId: string;
  categoryName: string;
  limit?: number;
}

async function RelatedProductsContent({ categoryId, currentProductId, categoryName, limit = 4 }: RelatedProductsProps) {
  // Fetch products (public API returns 12 per page, we filter client-side)
  const result = await getProducts({
    page: 1,
    categorySlug: categoryName,
  });

  const products = (result.products || [])
    .filter(p => p.category_id === categoryId && p.id !== currentProductId)
    .slice(0, limit);

  if (products.length === 0) return null;

  return (
    <section className="mt-16 pt-8 border-t border-zinc-200 dark:border-zinc-800" aria-labelledby="related-heading">
      <h2 id="related-heading" className="text-2xl font-bold text-zinc-900 dark:text-white mb-6">
        Produk Serupa
      </h2>
      <ProductGrid products={products} />
    </section>
  );
}

export function RelatedProducts({ categoryId, currentProductId, categoryName, limit = 4 }: RelatedProductsProps) {
  return (
    <Suspense fallback={
      <div className="mt-16 pt-8 border-t border-zinc-200 dark:border-zinc-800 animate-pulse">
        <div className="h-8 bg-zinc-200 dark:bg-zinc-700 rounded w-48 mb-6"></div>
        <div className="grid gap-4" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))' }}>
          {[...Array(limit)].map((_, i) => (
            <ProductCardSkeleton key={i} />
          ))}
        </div>
      </div>
    }>
      <RelatedProductsContent categoryId={categoryId} currentProductId={currentProductId} categoryName={categoryName} limit={limit} />
    </Suspense>
  );
}