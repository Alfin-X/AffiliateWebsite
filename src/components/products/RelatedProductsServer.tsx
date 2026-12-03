import { getProducts } from '@/lib/actions/products';
import { ProductGrid } from './ProductGrid';
import { ProductCardSkeleton } from '@/components/ui/Skeleton';

interface RelatedProductsServerProps {
  categoryId: string;
  currentProductId: string;
  categorySlug: string;
  limit?: number;
}

export async function RelatedProductsServer({
  categoryId,
  currentProductId,
  categorySlug,
  limit = 4,
}: RelatedProductsServerProps) {
  const result = await getProducts({
    page: 1,
    categorySlug,
  });

  const products = (result.products || [])
    .filter((p) => p.category_id === categoryId && p.id !== currentProductId)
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