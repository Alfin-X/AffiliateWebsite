'use client';

import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/Badge';
import { ProductWithRelations } from '@/types/database';
import { Category } from '@/types/database';

interface ProductInfoProps {
  product: ProductWithRelations;
  categories: Category[];
}

export function ProductInfo({ product, categories }: ProductInfoProps) {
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
        <ShareButtons productName={product.name} productUrl={window.location.href} />
      </div>
    </div>
  );
}

function ShareButtons({ productName, productUrl }: { productName: string; productUrl: string }) {
  const encodedUrl = encodeURIComponent(productUrl);
  const encodedTitle = encodeURIComponent(`${productName} - TemuPilihan`);

  return (
    <div className="flex flex-wrap gap-2" role="list" aria-label="Bagikan ke media sosial">
      <a
        href={`https://wa.me/?text=${encodedTitle}%20${encodedUrl}`}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg text-sm font-medium hover:bg-green-700 transition-colors"
        role="listitem"
        aria-label="Bagikan ke WhatsApp"
      >
        <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24">
          <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.454.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.263.489 1.694.626.712.227 1.36.194 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z"/>
        </svg>
        WhatsApp
      </a>
      <a
        href={`https://twitter.com/intent/tweet?text=${encodedTitle}&url=${encodedUrl}`}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-2 px-4 py-2 bg-sky-500 text-white rounded-lg text-sm font-medium hover:bg-sky-600 transition-colors"
        role="listitem"
        aria-label="Bagikan ke X (Twitter)"
      >
        <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24">
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.695L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
        </svg>
        X
      </a>
      <a
        href={`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
        role="listitem"
        aria-label="Bagikan ke Facebook"
      >
        <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24">
          <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
        </svg>
        Facebook
      </a>
      <button
        type="button"
        className="inline-flex items-center gap-2 px-4 py-2 bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-white rounded-lg text-sm font-medium hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(productUrl);
            alert('Tautan disalin!');
          } catch {
            alert('Gagal menyalin tautan');
          }
        }}
        role="listitem"
        aria-label="Salin tautan"
      >
        <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
        </svg>
        Salin
      </button>
    </div>
  );
}