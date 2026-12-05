'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { cn, generateSlug } from '@/lib/utils';
import {
  getAdminCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  type AdminCategory,
} from '@/lib/actions/admin';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Card } from '@/components/ui/Card';
import { Alert } from '@/components/ui/Alert';
import { Label } from '@/components/ui/Label';
import { Loader2, Plus, Edit, Trash2, X, ExternalLink, RefreshCw } from 'lucide-react';

const categoryFormSchema = z.object({
  name: z.string().trim().min(2, 'Nama minimal 2 karakter').max(100, 'Nama maksimal 100 karakter'),
  slug: z
    .string()
    .trim()
    .min(2, 'Slug minimal 2 karakter')
    .max(100, 'Slug maksimal 100 karakter')
    .regex(/^[a-z0-9-]+$/, 'Slug hanya boleh huruf kecil, angka, dan tanda hubung'),
});

type CategoryFormData = z.infer<typeof categoryFormSchema>;

const EMPTY_FORM: CategoryFormData = { name: '', slug: '' };

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editingCategory, setEditingCategory] = useState<AdminCategory | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<CategoryFormData>({
    resolver: zodResolver(categoryFormSchema),
    defaultValues: EMPTY_FORM,
  });

  const name = watch('name');
  const slug = watch('slug');

  const fetchCategories = useCallback(async () => {
    setLoadError(null);
    try {
      const result = await getAdminCategories();
      setCategories(result);
    } catch {
      setLoadError('Gagal memuat kategori. Periksa koneksi internet lalu coba lagi.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Muat daftar kategori saat halaman dibuka (sebelumnya tidak pernah dipanggil,
  // sehingga halaman berputar "loading" terus).
  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  const handleNameChange = (value: string) => {
    setValue('name', value, { shouldValidate: Boolean(errors.name) });
    // Isi slug otomatis selama admin belum mengubahnya sendiri
    if (!slug || slug === generateSlug(name || '')) {
      setValue('slug', generateSlug(value), { shouldValidate: Boolean(errors.slug) });
    }
  };

  const openCreateForm = () => {
    setEditingCategory(null);
    reset(EMPTY_FORM);
    setError(null);
    setShowForm(true);
  };

  const handleEdit = (category: AdminCategory) => {
    setEditingCategory(category);
    reset({ name: category.name, slug: category.slug });
    setError(null);
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCancel = () => {
    setShowForm(false);
    setEditingCategory(null);
    reset(EMPTY_FORM);
  };

  const onSubmit = async (data: CategoryFormData) => {
    setIsSubmitting(true);
    setError(null);
    setSuccessMessage(null);

    const result = editingCategory
      ? await updateCategory(editingCategory.id, data)
      : await createCategory(data);

    setIsSubmitting(false);

    if (!result.success) {
      setError(result.error);
      return;
    }

    setSuccessMessage(editingCategory ? 'Kategori berhasil diperbarui!' : 'Kategori berhasil dibuat!');
    setShowForm(false);
    setEditingCategory(null);
    reset(EMPTY_FORM);
    fetchCategories();
  };

  const handleDelete = async (category: AdminCategory) => {
    if (category.product_count > 0) {
      setError(
        `Kategori "${category.name}" masih dipakai ${category.product_count} produk. Pindahkan produknya ke kategori lain terlebih dahulu.`
      );
      return;
    }
    if (!confirm(`Yakin ingin menghapus kategori "${category.name}"? Tindakan ini tidak bisa dibatalkan.`)) {
      return;
    }

    setDeletingId(category.id);
    setError(null);
    setSuccessMessage(null);
    const result = await deleteCategory(category.id);
    setDeletingId(null);

    if (!result.success) {
      setError(result.error);
      return;
    }
    setSuccessMessage(`Kategori "${category.name}" berhasil dihapus.`);
    fetchCategories();
  };

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-center h-64" role="status" aria-label="Memuat kategori">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-zinc-900 dark:text-white">Kelola Kategori</h1>
          <p className="mt-1 text-zinc-500 dark:text-zinc-400">
            Kategori membantu pengunjung menyaring produk di katalog
          </p>
        </div>
        <Button onClick={openCreateForm}>
          <Plus className="h-4 w-4" />
          Tambah Kategori
        </Button>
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

      {showForm && (
        <Card className="mb-6 p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-semibold text-zinc-900 dark:text-white">
              {editingCategory ? 'Edit Kategori' : 'Tambah Kategori Baru'}
            </h2>
            <Button variant="ghost" size="icon" onClick={handleCancel} aria-label="Tutup formulir">
              <X className="h-5 w-5" />
            </Button>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <div>
              <Label htmlFor="name">Nama Kategori *</Label>
              <Input
                id="name"
                value={name}
                onChange={(e) => handleNameChange(e.target.value)}
                placeholder="Contoh: Smartphone"
                className={cn(errors.name && 'border-red-500 focus:ring-red-500')}
                aria-invalid={errors.name ? 'true' : 'false'}
                aria-describedby={errors.name ? 'name-error' : undefined}
                disabled={isSubmitting}
                autoFocus
              />
              {errors.name && (
                <p id="name-error" className="mt-1.5 text-sm text-red-600 dark:text-red-400" role="alert">
                  {errors.name.message}
                </p>
              )}
            </div>

            <div>
              <Label htmlFor="slug">Slug URL *</Label>
              <Input
                id="slug"
                {...register('slug')}
                placeholder="smartphone"
                className={cn(errors.slug && 'border-red-500 focus:ring-red-500')}
                aria-invalid={errors.slug ? 'true' : 'false'}
                aria-describedby={errors.slug ? 'slug-error' : 'slug-help'}
                disabled={isSubmitting}
              />
              {errors.slug ? (
                <p id="slug-error" className="mt-1.5 text-sm text-red-600 dark:text-red-400" role="alert">
                  {errors.slug.message}
                </p>
              ) : (
                <p id="slug-help" className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                  Otomatis terisi dari nama. Hanya huruf kecil, angka, dan tanda hubung.
                </p>
              )}
            </div>

            <div className="flex gap-3 pt-4 border-t border-zinc-200 dark:border-zinc-800">
              <Button variant="outline" onClick={handleCancel} disabled={isSubmitting}>
                Batal
              </Button>
              <Button type="submit" disabled={isSubmitting} className="ml-auto">
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Menyimpan...
                  </>
                ) : editingCategory ? (
                  'Simpan Perubahan'
                ) : (
                  'Buat Kategori'
                )}
              </Button>
            </div>
          </form>
        </Card>
      )}

      <Card>
        {loadError ? (
          <div className="text-center py-12 space-y-4">
            <p className="text-zinc-700 dark:text-zinc-300">{loadError}</p>
            <Button
              variant="outline"
              onClick={() => {
                setIsLoading(true);
                fetchCategories();
              }}
            >
              <RefreshCw className="h-4 w-4" />
              Coba Lagi
            </Button>
          </div>
        ) : categories.length === 0 ? (
          <div className="text-center py-12">
            <h3 className="text-lg font-medium text-zinc-900 dark:text-white">Belum ada kategori</h3>
            <p className="mt-1 text-zinc-500 dark:text-zinc-400">
              Buat kategori pertama untuk mulai mengelompokkan produk.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-zinc-200 dark:border-zinc-800">
                  <th className="px-4 py-3 text-left text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                    Kategori
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                    Produk
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                    Aksi
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                {categories.map((category) => (
                  <tr key={category.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-900/50">
                    <td className="px-4 py-3">
                      <Link
                        href={`/?kategori=${category.slug}`}
                        target="_blank"
                        className="inline-flex items-center gap-1.5 font-medium text-zinc-900 dark:text-white hover:text-primary transition-colors"
                      >
                        {category.name}
                        <ExternalLink className="h-3.5 w-3.5 opacity-50" aria-hidden="true" />
                      </Link>
                      <p className="text-sm text-zinc-500 dark:text-zinc-400">/{category.slug}</p>
                    </td>
                    <td className="px-4 py-3 text-sm text-zinc-700 dark:text-zinc-300">
                      {category.product_count} produk
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-zinc-500 hover:text-primary"
                          onClick={() => handleEdit(category)}
                          aria-label={`Edit: ${category.name}`}
                        >
                          <Edit className="h-5 w-5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-zinc-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20"
                          onClick={() => handleDelete(category)}
                          disabled={deletingId === category.id}
                          aria-label={`Hapus: ${category.name}`}
                        >
                          {deletingId === category.id ? (
                            <Loader2 className="h-5 w-5 animate-spin" />
                          ) : (
                            <Trash2 className="h-5 w-5" />
                          )}
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
