'use client';

import { Badge } from '@/components/ui/Badge';
import type { ProductWithRelations } from '@/types/database';
import { ShareButtons } from './ShareButtons';
import { Stars } from '@/components/reviews/Stars';
import { formatRating, toRating } from '@/lib/reviews';

interface ProductInfoProps {
  product: ProductWithRelations;
  productUrl: string;
}

export function ProductInfo({ product, productUrl }: ProductInfoProps) {
  const ratingAvg = toRating(product.rating_avg);
  const ratingCount = product.rating_count ?? 0;

  return (
    <div className="space-y-6">
      <header>
        <div className="flex items-center gap-2 flex-wrap mb-3">
          {product.is_featured && (
            <Badge variant="success">Pilihan</Badge>
          )}
          {product.category && (
            <Badge variant="info" className="text-sm">
              {product.category.name}
            </Badge>
          )}
        </div>
        <h1 className="text-3xl sm:text-4xl font-bold text-zinc-900 dark:text-white" itemProp="name">
          {product.name}
        </h1>
        {ratingCount > 0 && (
          <a
            href="#ulasan"
            className="mt-3 inline-flex items-center gap-2 rounded text-sm text-zinc-600 hover:text-zinc-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 dark:text-zinc-400 dark:hover:text-white"
          >
            <Stars value={ratingAvg} size="sm" />
            <span className="font-semibold text-zinc-900 dark:text-white">{formatRating(ratingAvg)}</span>
            <span className="underline-offset-2 hover:underline">({ratingCount} ulasan)</span>
          </a>
        )}
      </header>

      <div className="prose prose-zinc dark:prose-invert max-w-none" itemProp="description">
        <p className="text-lg text-zinc-600 dark:text-zinc-400 leading-relaxed">
          {product.short_description || 'Tidak ada deskripsi singkat untuk produk ini.'}
        </p>
      </div>

      <div className="border-t border-zinc-200 dark:border-zinc-800 pt-6 space-y-4">
        <dl className="space-y-3 text-sm">
          <div className="flex justify-between">
            <dt className="text-zinc-500 dark:text-zinc-400">Kategori</dt>
            <dd className="text-zinc-900 dark:text-white font-medium">
              {product.category?.name || 'Tanpa Kategori'}
            </dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-zinc-500 dark:text-zinc-400">Status</dt>
            <dd className="text-zinc-900 dark:text-white font-medium">
              {product.is_published ? 'Dipublikasikan' : 'Draf'}
            </dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-zinc-500 dark:text-zinc-400">Jumlah Gambar</dt>
            <dd className="text-zinc-900 dark:text-white font-medium">
              {product.images?.length || 0}
            </dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-zinc-500 dark:text-zinc-400">Tautan Marketplace</dt>
            <dd className="text-zinc-900 dark:text-white font-medium">
              {product.marketplace_links?.length || 0}
            </dd>
          </div>
        </dl>
      </div>

      <div className="border-t border-zinc-200 dark:border-zinc-800 pt-6">
        <h3 className="text-sm font-semibold text-zinc-900 dark:text-white mb-3">Bagikan produk ini</h3>
        <ShareButtons productName={product.name} productUrl={productUrl} />
      </div>
    </div>
  );
}