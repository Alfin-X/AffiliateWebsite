'use client';

import { brandConfig } from '@/config/brand';
import { Info } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Card } from '@/components/ui/Card';

export function AffiliateDisclosure() {
  return (
    <Card className="bg-emerald-50 dark:bg-emerald-900/20 border-emerald-200 dark:border-emerald-800">
      <div className="flex gap-3">
        <Info className="h-5 w-5 text-emerald-600 dark:text-emerald-400 mt-0.5 flex-shrink-0" aria-hidden="true" />
        <div>
          <p className="text-sm font-medium text-emerald-800 dark:text-emerald-200">
            Informasi Affiliate
          </p>
          <p className="mt-1 text-sm text-emerald-700 dark:text-emerald-300">
            {brandConfig.affiliateDisclosure}
          </p>
        </div>
      </div>
    </Card>
  );
}