'use client';

import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/Button';
import { ExternalLink, ShoppingBag, Tag } from 'lucide-react';
import { ProductMarketplaceLink } from '@/types/database';

interface MarketplaceLinksProps {
  links: ProductMarketplaceLink[];
  productName: string;
}

const platformIcons: Record<string, React.ComponentType<{ className?: string }>> = {
  shopee: ShoppingBag,
  tokopedia: ShoppingBag,
  lazada: ShoppingBag,
  bukalapak: ShoppingBag,
  blibli: ShoppingBag,
  amazon: ShoppingBag,
  default: ShoppingBag,
};

const platformColors: Record<string, string> = {
  shopee: 'bg-orange-600 hover:bg-orange-700 text-white',
  tokopedia: 'bg-green-600 hover:bg-green-700 text-white',
  lazada: 'bg-red-600 hover:bg-red-700 text-white',
  bukalapak: 'bg-blue-600 hover:bg-blue-700 text-white',
  blibli: 'bg-purple-600 hover:bg-purple-700 text-white',
  amazon: 'bg-yellow-600 hover:bg-yellow-700 text-white',
  default: 'bg-zinc-600 hover:bg-zinc-700 text-white',
};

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
          const Icon = platformIcons[link.platform.toLowerCase()] || platformIcons.default;
          const colorClass = platformColors[link.platform.toLowerCase()] || platformColors.default;

          return (
            <a
              key={link.id}
              href={link.url}
              target="_blank"
              rel="noopener noreferrer sponsored"
              className={cn(
                'flex items-center justify-center gap-3 px-6 py-4 rounded-xl font-medium transition-all duration-200',
                'focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2',
                colorClass,
                'hover:shadow-lg hover:-translate-y-0.5',
                'group'
              )}
              role="listitem"
              aria-label={`Beli ${productName} di ${link.label} (${link.platform})`}
            >
              <Icon className="h-5 w-5 flex-shrink-0" aria-hidden="true" />
              <span className="text-base">{link.label}</span>
              <ExternalLink className="h-4 w-4 opacity-0 group-hover:opacity-100 transition-opacity" aria-hidden="true" />
            </a>
          );
        })}
      </div>
    </section>
  );
}

import { brandConfig } from '@/config/brand';