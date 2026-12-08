'use client';

import Image from 'next/image';
import Link from 'next/link';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ProductWithRelations } from '@/types/database';
import { RatingBadge } from '@/components/reviews/Stars';
import { toRating } from '@/lib/reviews';

interface ProductCardProps {
  product: ProductWithRelations;
}

export function ProductCard({ product }: ProductCardProps) {
  const primaryImage = product.images?.find(img => img.is_primary) || product.images?.[0];
  const imageUrl = primaryImage?.url || '/placeholder-product.svg';
  const imageAlt = primaryImage?.alt_text || product.name;

  return (
    <article className="group bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-700 overflow-hidden transition-shadow hover:shadow-md">
      <Link
        href={`/produk/${product.slug}`}
        className="block aspect-square relative overflow-hidden focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2"
        aria-label={`Lihat detail ${product.name}`}
      >
        <Image
          src={imageUrl}
          alt={imageAlt}
          fill
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
          className="object-cover transition-transform duration-300 group-hover:scale-105"
          loading="lazy"
          placeholder="blur"
          blurDataURL="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="
        />
        {product.is_featured && (
          <span className="absolute top-2 left-2 z-10">
            <Badge variant="success">Pilihan</Badge>
          </span>
        )}
      </Link>

      <div className="p-4 space-y-2">
        <Link href={`/produk/${product.slug}`} className="block focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 rounded">
          <h3 className="font-medium text-zinc-900 dark:text-white line-clamp-2 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
            {product.name}
          </h3>
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="info" className="text-xs">
            {product.category?.name || 'Tanpa Kategori'}
          </Badge>
          <RatingBadge average={toRating(product.rating_avg)} count={product.rating_count ?? 0} />
        </div>

        <Link href={`/produk/${product.slug}`}>
          <Button variant="outline" size="sm" className="w-full">
            Lihat Produk
          </Button>
        </Link>
      </div>
    </article>
  );
}