'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { generateSlug } from '@/lib/utils';
import { getAdminCategories } from '@/lib/actions/admin';
import { createProduct } from '@/lib/actions/admin';
import { uploadProductImage, deleteProductImage, setPrimaryImage } from '@/lib/actions/upload';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { Select } from '@/components/ui/Select';
import { Checkbox } from '@/components/ui/Checkbox';
import { Card } from '@/components/ui/Card';
import { Alert } from '@/components/ui/Alert';
import { Label } from '@/components/ui/Label';
import { ImageUpload } from '@/components/admin/ImageUpload';
import { MarketplaceLinksEditor } from '@/components/admin/MarketplaceLinksEditor';
import { Loader2, ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { cn } from '@/lib/utils';

const productSchema = z.object({
  name: z.string().min(2, 'Nama minimal 2 karakter').max(200, 'Nama maksimal 200 karakter'),
  slug: z.string().min(2, 'Slug minimal 2 karakter').max(200, 'Slug maksimal 200 karakter').regex(/^[a-z0-9-]+$/, 'Slug hanya boleh huruf kecil, angka, dan tanda hubung'),
  category_id: z.string().uuid('Pilih kategori yang valid'),
  short_description: z.string().max(500, 'Deskripsi maksimal 500 karakter').optional(),
  is_featured: z.boolean(),
  is_published: z.boolean(),
});

type ProductFormData = z.infer<typeof productSchema>;

export default function CreateProductPage() {
  const router = useRouter();
  const [categories, setCategories] = useState<Array<{ id: string; name: string; slug: string }>>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [images, setImages] = useState<Array<{ id: string; url: string; alt_text: string; sort_order: number; is_primary: boolean }>>([]);
  const [marketplaceLinks, setMarketplaceLinks] = useState<Array<{ platform: string; label: string; url: string; sort_order: number }>>([]);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<ProductFormData>({
    resolver: zodResolver(productSchema),
    defaultValues: {
      is_featured: false,
      is_published: false,
    },
  });

  const name = watch('name');
  const slug = watch('slug');

  const fetchCategories = async () => {
    const result = await getAdminCategories();
    if (Array.isArray(result)) setCategories(result);
  };

  const handleNameChange = (value: string) => {
    setValue('name', value);
    if (!slug || slug === generateSlug(name)) {
      setValue('slug', generateSlug(value));
    }
  };

  const onSubmit = async (data: ProductFormData): Promise<void> => {
    setIsLoading(true);
    setError(null);

    try {
      const result = await createProduct({
        ...data,
        marketplace_links: marketplaceLinks.map((link, index) => ({
          ...link,
          sort_order: index,
        })),
      });

      setSuccess(true);
      setTimeout(() => router.push(`/admin/produk/${result.product.id}/edit`), 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membuat produk');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <Link href="/admin/produk" className="inline-flex items-center gap-2 text-zinc-500 hover:text-zinc-700 dark:text-zinc-400 dark:hover:text-zinc-200 mb-4">
            <ArrowLeft className="h-5 w-5" />
            Kembali
          </Link>
          <h1 className="text-3xl font-bold text-zinc-900 dark:text-white">Tambah Produk Baru</h1>
          <p className="mt-1 text-zinc-500 dark:text-zinc-400">Isi formulir di bawah untuk menambah produk affiliate</p>
        </div>
      </div>

      {success && (
        <Alert variant="success" className="mb-6 animate-slide-up">
          Produk berhasil dibuat! Mengalihkan ke halaman edit...
        </Alert>
      )}

      {error && (
        <Alert variant="error" className="mb-6 animate-slide-up">
          {error}
        </Alert>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate>
        <Card className="p-6 space-y-6">
          <h2 className="text-lg font-semibold text-zinc-900 dark:text-white">Informasi Dasar</h2>

          <div className="space-y-4">
            <div>
              <Label htmlFor="name">Nama Produk *</Label>
              <Input
                id="name"
                value={name}
                onChange={(e) => handleNameChange(e.target.value)}
                placeholder="Contoh: iPhone 15 Pro Max 256GB"
                className={cn(errors.name && 'border-red-500 focus:ring-red-500')}
                aria-invalid={errors.name ? 'true' : 'false'}
                aria-describedby={errors.name ? 'name-error' : undefined}
                disabled={isLoading}
              />
              {errors.name && (
                <p id="name-error" className="mt-1.5 text-sm text-red-600 dark:text-red-400" role="alert">
                  {errors.name.message}
                </p>
              )}
            </div>

            <div>
              <Label htmlFor="slug">Slug URL *</Label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400">/{brandConfig.url.replace(/https?:\/\//, '')}/produk/</span>
                <Input
                  id="slug"
                  {...register('slug')}
                  placeholder="iphone-15-pro-max-256gb"
                  className={cn('pl-40', errors.slug && 'border-red-500 focus:ring-red-500')}
                  aria-invalid={errors.slug ? 'true' : 'false'}
                  aria-describedby={errors.slug ? 'slug-error' : undefined}
                  disabled={isLoading}
                />
              </div>
              {errors.slug && (
                <p id="slug-error" className="mt-1.5 text-sm text-red-600 dark:text-red-400" role="alert">
                  {errors.slug.message}
                </p>
              )}
              <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                Otomatis terisi dari nama. Hanya huruf kecil, angka, dan tanda hubung.
              </p>
            </div>

            <div>
              <Label htmlFor="category_id">Kategori *</Label>
              <Select
                value={watch('category_id') || ''}
                onChangeEvent={register('category_id').onChange}
                options={categories.map(c => ({ value: c.id, label: c.name }))}
                placeholder="Pilih kategori"
                aria-invalid={errors.category_id ? 'true' : 'false'}
                aria-describedby={errors.category_id ? 'category-error' : undefined}
                disabled={isLoading}
              />
              {errors.category_id && (
                <p id="category-error" className="mt-1.5 text-sm text-red-600 dark:text-red-400" role="alert">
                  {errors.category_id.message}
                </p>
              )}
            </div>

            <div>
              <Label htmlFor="short_description">Deskripsi Singkat</Label>
              <Textarea
                id="short_description"
                {...register('short_description')}
                placeholder="Deskripsi singkat yang akan ditampilkan di kartu produk (maks 500 karakter)"
                rows={3}
                maxLength={500}
                disabled={isLoading}
              />
              <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                {watch('short_description')?.length || 0}/500 karakter
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex items-center gap-3">
                <Checkbox
                  id="is_featured"
                  {...register('is_featured')}
                  disabled={isLoading}
                />
                <Label htmlFor="is_featured" className="cursor-pointer font-normal">
                  Tandai sebagai Produk Pilihan
                </Label>
              </div>
              <div className="flex items-center gap-3">
                <Checkbox
                  id="is_published"
                  {...register('is_published')}
                  disabled={isLoading}
                />
                <Label htmlFor="is_published" className="cursor-pointer font-normal">
                  Publikasikan Sekarang
                </Label>
              </div>
            </div>
          </div>
        </Card>

        <Card className="p-6 space-y-6">
          <h2 className="text-lg font-semibold text-zinc-900 dark:text-white">Gambar Produk</h2>
          <ImageUpload
            images={images}
            onImagesChange={setImages}
            disabled={isLoading}
          />
        </Card>

        <Card className="p-6 space-y-6">
          <h2 className="text-lg font-semibold text-zinc-900 dark:text-white">Tautan Marketplace</h2>
          <MarketplaceLinksEditor
            links={marketplaceLinks}
            onLinksChange={setMarketplaceLinks}
            disabled={isLoading}
          />
        </Card>

        <div className="flex gap-3 sticky bottom-0 bg-white dark:bg-zinc-950 py-4 border-t border-zinc-200 dark:border-zinc-800">
          <Link href="/admin/produk">
            <Button type="button" variant="outline" disabled={isLoading}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Batal
            </Button>
          </Link>
          <Button type="submit" disabled={isLoading} className="ml-auto">
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Menyimpan...
              </>
            ) : (
              'Simpan Produk'
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}

import { brandConfig } from '@/config/brand';