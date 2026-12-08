'use client';

import { useState } from 'react';
import { Star } from 'lucide-react';
import { cn } from '@/lib/utils';
import { RATING_LABELS } from '@/lib/reviews';

interface StarInputProps {
  value: number;
  onChange: (value: number) => void;
  disabled?: boolean;
  name?: string;
  invalid?: boolean;
}

/** Pilihan bintang 1–5. Bisa diklik, disentuh, atau dipilih dengan tombol panah. */
export function StarInput({ value, onChange, disabled, name = 'rating', invalid }: StarInputProps) {
  const [hover, setHover] = useState(0);
  const shown = hover || value;

  return (
    <div className="flex flex-wrap items-center gap-3">
      <div
        role="radiogroup"
        aria-label="Beri bintang"
        aria-invalid={invalid || undefined}
        className="flex items-center"
        onMouseLeave={() => setHover(0)}
      >
        {[1, 2, 3, 4, 5].map((star) => (
          <label
            key={star}
            className={cn('cursor-pointer p-1 rounded-md', disabled && 'cursor-not-allowed opacity-60')}
            onMouseEnter={() => !disabled && setHover(star)}
          >
            <input
              type="radio"
              name={name}
              value={star}
              checked={value === star}
              onChange={() => onChange(star)}
              disabled={disabled}
              className="peer sr-only"
              aria-label={`${star} bintang – ${RATING_LABELS[star]}`}
            />
            <Star
              aria-hidden="true"
              className={cn(
                'h-8 w-8 sm:h-9 sm:w-9 transition-transform peer-focus-visible:ring-2 peer-focus-visible:ring-emerald-500 rounded',
                star <= shown ? 'fill-amber-400 text-amber-400' : 'text-zinc-300 dark:text-zinc-600',
                !disabled && 'hover:scale-110'
              )}
            />
          </label>
        ))}
      </div>
      <span className="text-sm font-medium text-zinc-700 dark:text-zinc-300 min-w-24" aria-live="polite">
        {shown ? RATING_LABELS[shown] : 'Pilih bintang'}
      </span>
    </div>
  );
}
