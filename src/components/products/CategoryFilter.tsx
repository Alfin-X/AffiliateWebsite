'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { cn } from '@/lib/utils';
import { Category } from '@/types/database';

interface CategoryFilterProps {
  categories: Category[];
  selectedCategory: string | null;
}

export function CategoryFilter({ categories, selectedCategory }: CategoryFilterProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const handleSelect = (slug: string | null) => {
    const params = new URLSearchParams(searchParams.toString());
    if (slug) {
      params.set('kategori', slug);
    } else {
      params.delete('kategori');
    }
    params.set('halaman', '1');
    router.push(`/?${params.toString()}`);
  };

  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label="Filter kategori">
      <button
        type="button"
        onClick={() => handleSelect(null)}
        className={cn(
          'px-3 py-1.5 rounded-full text-sm font-medium transition-colors',
          'focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2',
          selectedCategory === null
            ? 'bg-emerald-600 text-white'
            : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700'
        )}
        aria-pressed={selectedCategory === null}
      >
        Semua
      </button>

      {categories.map((category) => (
        <button
          key={category.id}
          type="button"
          onClick={() => handleSelect(category.slug)}
          className={cn(
            'px-3 py-1.5 rounded-full text-sm font-medium transition-colors',
            'focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2',
            selectedCategory === category.slug
              ? 'bg-emerald-600 text-white'
              : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700'
          )}
          aria-pressed={selectedCategory === category.slug}
        >
          {category.name}
        </button>
      ))}
    </div>
  );
}