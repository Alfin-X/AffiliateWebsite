'use client';

import { cn } from '@/lib/utils';
import { ExternalLink, ShoppingBag, Tag } from 'lucide-react';
import type { ProductMarketplaceLink } from '@/types/database';
import { brandConfig } from '@/config/brand';
import { getMarketplace } from '@/config/marketplaces';

interface MarketplaceLinksProps {
  links: ProductMarketplaceLink[];
  productName: string;
}

export function MarketplaceLinks({ links, productName }: MarketplaceLinksProps) {
  const sortedLinks = [...links].sort((a, b) => a.sort_order - b.sort_order);

  if (sortedLinks.length === 0) {
    return (
      <div className="bg-zinc-50 dark:bg-zinc-800/50 rounded-xl p-6 text-center">
        <Tag className="mx-auto h-12 w-12 text-zinc-400" />
        <h3 className="mt-3 text-lg font-medium text-zinc-900 dark:text-white">
          Belum ada tautan marketplace
        </h3>
        <p className="mt-1 text-zinc-500 dark:text-zinc-400">
          Tautan belanja akan muncul di sini saat tersedia.
        </p>
      </div>
    );
  }

  return (
    <section aria-labelledby="marketplace-heading">
      <h2 id="marketplace-heading" className="text-xl font-semibold text-zinc-900 dark:text-white mb-4">
        Beli di Marketplace
      </h2>
      <p className="text-sm text-zinc-500 dark:text-zinc-400 mb-4">
        Klik tombol di bawah untuk membuka produk di marketplace favoritmu.
        {brandConfig.affiliateDisclosure && (
          <span className="ml-2"> {brandConfig.affiliateDisclosure}</span>
        )}
      </p>

      <div className="grid gap-3 sm:grid-cols-2" role="list">
        {sortedLinks.map((link) => {
          const marketplace = getMarketplace(link.platform);

          return (
            <a
              key={link.id}
              href={link.url}
              target="_blank"
              rel="noopener noreferrer sponsored"
              className={cn(
                'flex items-center justify-center gap-3 px-6 py-4 rounded-xl font-medium transition-all duration-200',
                'focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2',
                marketplace.buttonClass,
                'hover:shadow-lg hover:-translate-y-0.5',
                'group'
              )}
              role="listitem"
              aria-label={`Beli ${productName} di ${marketplace.label} (tautan affiliate)`}
            >
              <ShoppingBag className="h-5 w-5 flex-shrink-0" aria-hidden="true" />
              <span className="text-base">{link.label}</span>
              <ExternalLink className="h-4 w-4 opacity-0 group-hover:opacity-100 transition-opacity" aria-hidden="true" />
            </a>
          );
        })}
      </div>
    </section>
  );
}
