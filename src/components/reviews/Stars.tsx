import { Star } from 'lucide-react';
import { cn } from '@/lib/utils';
import { formatRating } from '@/lib/reviews';

interface StarsProps {
  /** 0–5, boleh pecahan (mis. 4,6) */
  value: number;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZES = { xs: 'h-3 w-3', sm: 'h-4 w-4', md: 'h-5 w-5', lg: 'h-7 w-7' };

/** Bintang tampilan saja (bukan input). Mendukung bintang sebagian. */
export function Stars({ value, size = 'sm', className }: StarsProps) {
  const clamped = Math.max(0, Math.min(5, value));
  return (
    <span
      className={cn('inline-flex items-center gap-0.5', className)}
      role="img"
      aria-label={`${formatRating(clamped)} dari 5 bintang`}
    >
      {[0, 1, 2, 3, 4].map((i) => {
        const fill = Math.max(0, Math.min(1, clamped - i));
        return (
          <span key={i} className={cn('relative inline-block', SIZES[size])} aria-hidden="true">
            <Star className={cn('absolute inset-0 text-zinc-300 dark:text-zinc-600', SIZES[size])} />
            {fill > 0 && (
              <span className="absolute inset-0 overflow-hidden" style={{ width: `${fill * 100}%` }}>
                <Star className={cn('fill-amber-400 text-amber-400', SIZES[size])} />
              </span>
            )}
          </span>
        );
      })}
    </span>
  );
}

/** Contoh: ★ 4,6 (12) — untuk kartu produk */
export function RatingBadge({ average, count, className }: { average: number; count: number; className?: string }) {
  if (count <= 0) return null;
  return (
    <span
      className={cn('inline-flex items-center gap-1 text-sm text-zinc-700 dark:text-zinc-300', className)}
      aria-label={`Rating ${formatRating(average)} dari 5, ${count} ulasan`}
    >
      <Star className="h-4 w-4 fill-amber-400 text-amber-400" aria-hidden="true" />
      <span className="font-semibold">{formatRating(average)}</span>
      <span className="text-zinc-500 dark:text-zinc-400">({count})</span>
    </span>
  );
}
