'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { cn, generateSlug } from '@/lib/utils';
import { createProduct, updateProduct } from '@/lib/actions/admin';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { Select } from '@/components/ui/Select';
import { Checkbox } from '@/components/ui/Checkbox';
import { Card } from '@/components/ui/Card';
import { Alert } from '@/components/ui/Alert';
import { Label } from '@/components/ui/Label';
import { ImageUpload, type EditableImage } from '@/components/admin/ImageUpload';
import { MarketplaceLinksEditor } from '@/components/admin/MarketplaceLinksEditor';
import { Loader2, ArrowLeft, ExternalLink, ImageIcon } from 'lucide-react';

const productFormSchema = z.object({
  name: z.string().trim().min(2, 'Nama minimal 2 karakter').max(200, 'Nama maksimal 200 karakter'),
  slug: z
    .string()
    .trim()
    .min(2, 'Slug minimal 2 karakter')
    .max(200, 'Slug maksimal 200 karakter')
    .regex(/^[a-z0-9-]+$/, 'Slug hanya boleh huruf kecil, angka, dan tanda hubung'),
  category_id: z.string().uuid('Pilih kategori'),
  short_description: z.string().max(500, 'Deskripsi maksimal 500 karakter'),
  is_featured: z.boolean(),
  is_published: z.boolean(),
});

type ProductFormData = z.infer<typeof productFormSchema>;

export interface ProductFormLink {
  platform: string;
  label: string;
  url: string;
  sort_order: number;
}

export interface ProductFormInitial extends ProductFormData {
  id: string;
  images: EditableImage[];
  marketplace_links: ProductFormLink[];
}

interface ProductFormProps {
  categories: Array<{ id: string; name: string }>;
  /** Tidak diisi = mode tambah produk baru */
  product?: ProductFormInitial;
}

export function ProductForm({ categories, product }: ProductFormProps) {
  const router = useRouter();
  const isEdit = Boolean(product);

  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [images, setImages] = useState<EditableImage[]>(product?.images ?? []);
  const [marketplaceLinks, setMarketplaceLinks] = useState<ProductFormLink[]>(
    product?.marketplace_links ?? []
  );
  const [savedSlug, setSavedSlug] = useState(product?.slug ?? '');

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<ProductFormData>({
    resolver: zodResolver(productFormSchema),
    defaultValues: product
      ? {
          name: product.name,
          slug: product.slug,
          category_id: product.category_id,
          short_description: product.short_description,
          is_featured: product.is_featured,
          is_published: product.is_published,
        }
      : {
          name: '',
          slug: '',
          category_id: '',
          short_description: '',
          is_featured: false,
          is_published: false,
        },
  });

  const name = watch('name');
  const slug = watch('slug');
  const categoryId = watch('category_id');
  const description = watch('short_description');

  const handleNameChange = (value: string) => {
    setValue('name', value, { shouldValidate: Boolean(errors.name) });
    // Slug ikut berubah selama admin belum mengubahnya secara manual.
    // Untuk produk yang sudah ada, slug tidak diubah otomatis agar link lama tidak rusak.
    if (!isEdit && (!slug || slug === generateSlug(name || ''))) {
      setValue('slug', generateSlug(value), { shouldValidate: Boolean(errors.slug) });
    }
  };

  const onSubmit = async (data: ProductFormData) => {
    setError(null);
    setSuccessMessage(null);

    if (data.is_published && marketplaceLinks.length === 0) {
      setError('Produk yang dipublikasikan harus memiliki minimal satu tautan marketplace.');
      return;
    }

    setIsSaving(true);
    const links = marketplaceLinks.map(({ platform, label, url }) => ({ platform, label, url }));

    if (product) {
      const result = await updateProduct(product.id, {
        ...data,
        marketplace_links: links,
        images: images.map((img) => ({
          id: img.id,
          alt_text: img.alt_text,
          is_primary: img.is_primary,
        })),
      });
      setIsSaving(false);

      if (!result.success) {
        setError(result.error);
        return;
      }
      setSavedSlug(data.slug);
      setSuccessMessage('Perubahan berhasil disimpan!');
      router.refresh();
      return;
    }

    const result = await createProduct({ ...data, marketplace_links: links });
    if (!result.success) {
      setIsSaving(false);
      setError(result.error);
      return;
    }
    // Lanjut ke halaman edit agar admin bisa mengunggah gambar
    router.push(`/admin/produk/${result.data.id}/edit?baru=1`);
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex flex-wrap items-start justify-between gap-4 mb-8">
        <div>
          <Link
            href="/admin/produk"
            className="inline-flex items-center gap-2 text-zinc-500 hover:text-zinc-700 dark:text-zinc-400 dark:hover:text-zinc-200 mb-4"
          >
            <ArrowLeft className="h-5 w-5" />
            Kembali
          </Link>
          <h1 className="text-3xl font-bold text-zinc-900 dark:text-white">
            {isEdit ? 'Edit Produk' : 'Tambah Produk Baru'}
          </h1>
          <p className="mt-1 text-zinc-500 dark:text-zinc-400">
            {isEdit ? 'Perbarui informasi produk affiliate' : 'Isi formulir di bawah untuk menambah produk affiliate'}
          </p>
        </div>
        {isEdit && savedSlug && (
          <Link
            href={`/produk/${savedSlug}`}
            target="_blank"
            className="inline-flex items-center gap-2 text-sm text-primary hover:text-primary/80"
          >
            <ExternalLink className="h-4 w-4" />
            Lihat di Situs
          </Link>
        )}
      </div>

      {successMessage && (
        <Alert variant="success" className="mb-6" onClose={() => setSuccessMessage(null)}>
          {successMessage}
        </Alert>
      )}

      {error && (
        <Alert variant="error" className="mb-6" onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      {categories.length === 0 && (
        <Alert variant="warning" className="mb-6">
          Belum ada kategori. <Link href="/admin/kategori" className="underline font-medium">Buat kategori</Link>{' '}
          terlebih dahulu sebelum menambah produk.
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
              <div className="flex items-stretch">
                <span className="inline-flex items-center rounded-l-lg border border-r-0 border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 px-3 text-sm text-zinc-500">
                  /produk/
                </span>
                <Input
                  id="slug"
                  {...register('slug')}
                  placeholder="iphone-15-pro-max-256gb"
                  className={cn('rounded-l-none', errors.slug && 'border-red-500 focus:ring-red-500')}
                  aria-invalid={errors.slug ? 'true' : 'false'}
                  aria-describedby={errors.slug ? 'slug-error' : 'slug-help'}
                  disabled={isSaving}
                />
              </div>
              {errors.slug ? (
                <p id="slug-error" className="mt-1.5 text-sm text-red-600 dark:text-red-400" role="alert">
                  {errors.slug.message}
                </p>
              ) : (
                <p id="slug-help" className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                  {isEdit
                    ? 'Mengubah slug akan mengubah alamat halaman produk (link lama tidak berlaku).'
                    : 'Otomatis terisi dari nama. Hanya huruf kecil, angka, dan tanda hubung.'}
                </p>
              )}
            </div>

            <div>
              <Label htmlFor="category_id">Kategori *</Label>
              <Select
                id="category_id"
                value={categoryId}
                onChange={(value) => setValue('category_id', value, { shouldValidate: true })}
                options={categories.map((c) => ({ value: c.id, label: c.name }))}
                placeholder="Pilih kategori"
                error={errors.category_id?.message}
                disabled={isSaving}
              />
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
              <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">{description?.length || 0}/500 karakter</p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Checkbox
                id="is_featured"
                label="Tandai sebagai Produk Pilihan"
                description="Tampil di bagian atas katalog"
                {...register('is_featured')}
                disabled={isSaving}
              />
              <Checkbox
                id="is_published"
                label={isEdit ? 'Publikasikan' : 'Publikasikan Sekarang'}
                description="Jika tidak dicentang, produk disimpan sebagai draft"
                {...register('is_published')}
                disabled={isSaving}
              />
            </div>
          </div>
        </Card>

        <Card className="p-6 space-y-6">
          <h2 className="text-lg font-semibold text-zinc-900 dark:text-white">Gambar Produk</h2>
          {product ? (
            <ImageUpload images={images} onImagesChange={setImages} disabled={isSaving} productId={product.id} />
          ) : (
            <div className="flex items-start gap-3 rounded-xl border border-dashed border-zinc-300 dark:border-zinc-700 p-6 text-sm text-zinc-600 dark:text-zinc-400">
              <ImageIcon className="h-5 w-5 shrink-0 text-zinc-400" aria-hidden="true" />
              <p>
                Gambar bisa diunggah setelah produk disimpan. Klik <strong>Simpan Produk</strong>, lalu Anda akan
                diarahkan ke halaman edit untuk menambahkan gambar.
              </p>
            </div>
          )}
        </Card>

        <Card className="p-6 space-y-6">
          <h2 className="text-lg font-semibold text-zinc-900 dark:text-white">Tautan Marketplace</h2>
          <MarketplaceLinksEditor links={marketplaceLinks} onLinksChange={setMarketplaceLinks} disabled={isSaving} />
        </Card>

        <div className="flex gap-3 sticky bottom-0 bg-white dark:bg-zinc-950 py-4 border-t border-zinc-200 dark:border-zinc-800">
          <Link href="/admin/produk">
            <Button variant="outline" disabled={isSaving}>
              <ArrowLeft className="h-4 w-4" />
              Batal
            </Button>
          </Link>
          <Button type="submit" disabled={isSaving || categories.length === 0} className="ml-auto">
            {isSaving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Menyimpan...
              </>
            ) : isEdit ? (
              'Simpan Perubahan'
            ) : (
              'Simpan Produk'
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
