import { getMyReview, getProductReviews, getReviewSummary } from '@/lib/actions/reviews';
import { formatRating } from '@/lib/reviews';
import { ProductReviewsClient } from '@/components/reviews/ProductReviewsClient';

interface ProductReviewsProps {
  productId: string;
  productSlug: string;
}

/** Bagian "Ulasan Pembeli" di halaman detail produk. */
export async function ProductReviews({ productId, productSlug }: ProductReviewsProps) {
  const [summary, initialPage, me] = await Promise.all([
    getReviewSummary(productId),
    getProductReviews(productId),
    getMyReview(productId),
  ]);

  // Migrasi 006 belum dijalankan → sembunyikan bagian ulasan sepenuhnya
  if (!summary.available) return null;

  return (
    <section
      id="ulasan"
      className="mt-16 scroll-mt-24 border-t border-zinc-200 pt-8 dark:border-zinc-800"
      aria-labelledby="reviews-heading"
    >
      <h2 id="reviews-heading" className="mb-6 text-2xl font-bold text-zinc-900 dark:text-white">
        Ulasan Pembeli
      </h2>

      {summary.total > 0 && (
        <div itemProp="aggregateRating" itemScope itemType="https://schema.org/AggregateRating" hidden>
          <meta itemProp="ratingValue" content={summary.average.toFixed(1)} />
          <meta itemProp="reviewCount" content={String(summary.total)} />
          <meta itemProp="bestRating" content="5" />
          <meta itemProp="worstRating" content="1" />
          <span>{formatRating(summary.average)}</span>
        </div>
      )}

      <ProductReviewsClient
        productId={productId}
        productSlug={productSlug}
        summary={summary}
        initialPage={initialPage}
        me={me}
      />
    </section>
  );
}
