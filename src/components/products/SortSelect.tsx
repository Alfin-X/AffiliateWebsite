'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowUpDown } from 'lucide-react';

const OPTIONS = [
  { value: 'terbaru', label: 'Terbaru & Pilihan' },
  { value: 'rating', label: 'Rating tertinggi' },
];

/** Pilihan urutan produk di katalog (?urut=rating). */
export function SortSelect({ value }: { value: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const handleChange = (next: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (next === 'terbaru') params.delete('urut');
    else params.set('urut', next);
    params.delete('halaman');
    const query = params.toString();
    router.push(query ? `/?${query}` : '/');
  };

  return (
    <label className="inline-flex items-center gap-2 text-sm text-zinc-600 dark:text-zinc-400">
      <ArrowUpDown className="h-4 w-4" aria-hidden="true" />
      <span>Urutkan:</span>
      <select
        value={value}
        onChange={(e) => handleChange(e.target.value)}
        className="rounded-lg border border-zinc-300 bg-white px-2 py-1.5 text-sm text-zinc-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 dark:border-zinc-600 dark:bg-zinc-800 dark:text-white"
      >
        {OPTIONS.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}
