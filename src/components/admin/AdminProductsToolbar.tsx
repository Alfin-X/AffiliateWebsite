'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Category } from '@/types/database';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';

const toolbarSchema = z.object({
  q: z.string().optional(),
  kategori: z.string().optional(),
  status: z.enum(['published', 'draft']).optional(),
  featured: z.boolean().optional(),
});

type ToolbarFormData = z.infer<typeof toolbarSchema>;

interface AdminProductsToolbarProps {
  categories: Category[];
  initialSearch?: string;
  initialCategory?: string | null;
  initialStatus?: 'published' | 'draft' | null;
  initialFeatured?: boolean;
}

export function AdminProductsToolbar({
  categories,
  initialSearch = '',
  initialCategory = null,
  initialStatus = null,
  initialFeatured = false,
}: AdminProductsToolbarProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const {
    register,
    watch,
    handleSubmit,
    setValue,
    formState: { isSubmitting },
  } = useForm<ToolbarFormData>({
    resolver: zodResolver(toolbarSchema),
    defaultValues: {
      q: initialSearch,
      kategori: initialCategory || undefined,
      status: initialStatus || undefined,
      featured: initialFeatured,
    },
  });

  const onSubmit = (data: ToolbarFormData) => {
    const params = new URLSearchParams();
    if (data.q?.trim()) params.set('q', data.q.trim());
    if (data.kategori) params.set('kategori', data.kategori);
    if (data.status) params.set('status', data.status);
    if (data.featured) params.set('featured', 'true');
    params.delete('halaman');

    router.push(`/admin/produk?${params.toString()}`);
  };

  const resetFilters = () => {
    router.push('/admin/produk');
  };

  const hasActiveFilters = initialSearch || initialCategory || initialStatus || initialFeatured;

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="p-4 space-y-4 border-b border-zinc-200 dark:border-zinc-800">
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Input
            {...register('q')}
            type="search"
            placeholder="Cari nama produk atau slug..."
            className="pl-10"
            autoComplete="off"
            aria-label="Cari produk"
          />
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-zinc-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </div>

        <Select
          value={watch('kategori') || ''}
          onChangeEvent={(e) => register('kategori').onChange(e)}
          options={[
            { value: '', label: 'Semua Kategori' },
            ...categories.map(c => ({ value: c.slug, label: c.name })),
          ]}
          placeholder="Semua Kategori"
          className="w-full sm:w-48"
          aria-label="Filter kategori"
        />

        <Select
          value={watch('status') || ''}
          onChangeEvent={(e) => register('status').onChange(e)}
          options={[
            { value: '', label: 'Semua Status' },
            { value: 'published', label: 'Dipublikasikan' },
            { value: 'draft', label: 'Draft' },
          ]}
          placeholder="Semua Status"
          className="w-full sm:w-40"
          aria-label="Filter status"
        />

        <div className="flex items-center gap-2">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              {...register('featured')}
              className="h-4 w-4 rounded border-zinc-300 text-primary focus:ring-primary"
              aria-label="Hanya produk pilihan"
            />
            <span className="text-sm text-zinc-700 dark:text-zinc-300">Pilihan</span>
          </label>
        </div>

        <Button type="submit" disabled={isSubmitting} className="whitespace-nowrap">
          {isSubmitting ? 'Menerapkan...' : 'Filter'}
        </Button>

        {hasActiveFilters && (
          <Button type="button" variant="outline" onClick={resetFilters} className="whitespace-nowrap">
            Reset
          </Button>
        )}
      </div>
    </form>
  );
}