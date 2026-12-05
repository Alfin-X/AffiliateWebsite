'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { generateSlug } from '@/lib/utils';
import { getAdminCategories } from '@/lib/actions/admin';
import { updateProduct, getAdminProductById } from '@/lib/actions/admin';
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
import { brandConfig } from '@/config/brand';

const productSchema = z.object({
  name: z.string().min(2, 'Nama minimal 2 karakter').max(200, 'Nama maksimal 200 karakter'),
  slug: z.string().min(2, 'Slug minimal 2 karakter').max(200, 'Slug maksimal 200 karakter').regex(/^[a-z0-9-]+$/, 'Slug hanya boleh huruf kecil, angka, dan tanda hubung'),
  category_id: z.string().uuid('Pilih kategori yang valid'),
  short_description: z.string().max(500, 'Deskripsi maksimal 500 karakter').optional(),
  is_featured: z.boolean(),
  is_published: z.boolean(),
});

type ProductFormData = z.infer<typeof productSchema>;

interface ProductWithRelations {
  id: string;
  name: string;
  slug: string;
  category_id: string | null;
  short_description: string | null;
  is_featured: boolean;
  is_published: boolean;
  images: Array<{ id: string; url: string; alt_text: string; sort_order: number; is_primary: boolean }>;
  marketplace_links: Array<{ platform: string; label: string; url: string; sort_order: number }>;
  updated_at: string;
}

export default function EditProductPage() {
  const router = useRouter();
  const params = useParams();
  const productId = params.id as string;
  const [categories, setCategories] = useState<Array<{ id: string; name: string; slug: string }>>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [images, setImages] = useState<Array<{ id: string; url: string; alt_text: string; sort_order: number; is_primary: boolean }>>([]);
  const [marketplaceLinks, setMarketplaceLinks] = useState<Array<{ platform: string; label: string; url: string; sort_order: number }>>([]);
  const [initialSlug, setInitialSlug] = useState('');

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors, isDirty },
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

  const fetchProduct = async () => {
    try {
      const product = await getAdminProductById(productId);
      if (product) {
        const p = product as ProductWithRelations;
        reset({
          name: p.name,
          slug: p.slug,
          category_id: p.category_id || '',
          short_description: p.short_description || '',
          is_featured: p.is_featured,
          is_published: p.is_published,
        });
        setInitialSlug(p.slug);
        setImages(p.images || []);
        setMarketplaceLinks(p.marketplace_links || []);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat produk');
    }
    setIsLoading(false);
  };

  useEffect(() => {
    fetchCategories();
    fetchProduct();
  }, [productId]);

  const handleNameChange = (value: string) => {
    setValue('name', value);
    if (!slug || slug === generateSlug(name) || slug === initialSlug) {
      setValue('slug', generateSlug(value));
    }
  };

  const onSubmit = async (data: ProductFormData): Promise<void> => {
    if (!isDirty) {
      setSuccess(true);
      setTimeout(() => setSuccess(false), 2000);
      return;
    }

    setIsSaving(true);
    setError(null);

    try {
      await updateProduct(productId, {
        ...data,
        images: images.map((img, index) => ({
          ...img,
          sort_order: index,
        })),
        marketplace_links: marketplaceLinks.map((link, index) => ({
          ...link,
          sort_order: index,
        })),
      });
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Terjadi kesalahan. Silakan coba lagi.');
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </div>
    );
  }

  if (error && !categories.length) {
    return (
      <div className="max-w-4xl mx-auto">
        <Alert variant="error" className="mb-6">
          {error}
        </Alert>
        <Link href="/admin/produk">
          <Button variant="outline">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Kembali ke Daftar Produk
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <Link href="/admin/produk" className="inline-flex items-center gap-2 text-zinc-500 hover:text-zinc-700 dark:text-zinc-400 dark:hover:text-zinc-200 mb-4">
            <ArrowLeft className="h-5 w-5" />
            Kembali
          </Link>
          <h1 className="text-3xl font-bold text-zinc-900 dark:text-white">Edit Produk</h1>
          <p className="mt-1 text-zinc-500 dark:text-zinc-400">Perbarui informasi produk affiliate</p>
        </div>
        <Link
          href={`/produk/${watch('slug') || initialSlug}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 text-sm text-primary hover:text-primary/80"
        >
          <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
          </svg>
          Lihat di Situs
        </Link>
      </div>

      {success && (
        <Alert variant="success" className="mb-6 animate-slide-up">
          Produk berhasil diperbarui!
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
                disabled={isSaving}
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
                  disabled={isSaving}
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
                disabled={isSaving}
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
                disabled={isSaving}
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
                  disabled={isSaving}
                />
                <Label htmlFor="is_featured" className="cursor-pointer font-normal">
                  Tandai sebagai Produk Pilihan
                </Label>
              </div>
              <div className="flex items-center gap-3">
                <Checkbox
                  id="is_published"
                  {...register('is_published')}
                  disabled={isSaving}
                />
                <Label htmlFor="is_published" className="cursor-pointer font-normal">
                  Publikasikan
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
            disabled={isSaving}
            productId={productId}
          />
        </Card>

        <Card className="p-6 space-y-6">
          <h2 className="text-lg font-semibold text-zinc-900 dark:text-white">Tautan Marketplace</h2>
          <MarketplaceLinksEditor
            links={marketplaceLinks}
            onLinksChange={setMarketplaceLinks}
            disabled={isSaving}
          />
        </Card>

        <div className="flex gap-3 sticky bottom-0 bg-white dark:bg-zinc-950 py-4 border-t border-zinc-200 dark:border-zinc-800">
          <Link href="/admin/produk">
            <Button type="button" variant="outline" disabled={isSaving}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Batal
            </Button>
          </Link>
          <Button type="submit" disabled={isSaving} className="ml-auto">
            {isSaving ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Menyimpan...
              </>
            ) : (
              'Simpan Perubahan'
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}