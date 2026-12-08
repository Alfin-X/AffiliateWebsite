'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { Search } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

interface SearchFormProps {
  categories: { slug: string; name: string }[];
  initialSearch?: string;
  initialCategory?: string | null;
}

export function SearchForm({ categories, initialSearch = '', initialCategory = null }: SearchFormProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const search = formData.get('search') as string;
    const category = formData.get('category') as string;

    const params = new URLSearchParams();
    if (search.trim()) params.set('q', search.trim());
    if (category) params.set('kategori', category);
    const sort = searchParams.get('urut');
    if (sort) params.set('urut', sort);
    params.delete('halaman');

    router.push(`/?${params.toString()}`);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4" role="search" aria-label="Cari produk">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-zinc-400" aria-hidden="true" />
        <Input
          name="search"
          type="search"
          placeholder="Cari nama produk..."
          defaultValue={initialSearch}
          className="pl-10"
          autoComplete="off"
          aria-label="Cari produk"
        />
      </div>

      <select
        name="category"
        defaultValue={initialCategory || ''}
        className="w-full px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-600 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
        aria-label="Filter kategori"
      >
        <option value="">Semua Kategori</option>
        {categories.map((cat) => (
          <option key={cat.slug} value={cat.slug}>
            {cat.name}
          </option>
        ))}
      </select>

      <Button type="submit" className="w-full" size="lg">
        Cari
      </Button>
    </form>
  );
}