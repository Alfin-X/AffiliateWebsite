'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { generateSlug } from '@/lib/utils';
import { getAdminCategories, createCategory, updateCategory, deleteCategory } from '@/lib/actions/admin';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { Select } from '@/components/ui/Select';
import { Card } from '@/components/ui/Card';
import { Alert } from '@/components/ui/Alert';
import { Label } from '@/components/ui/Label';
import { Badge } from '@/components/ui/Badge';
import { Checkbox } from '@/components/ui/Checkbox';
import { Loader2, Plus, Edit, Trash2, Search, X, ChevronDown, ChevronUp } from 'lucide-react';
import { cn } from '@/lib/utils';
import Link from 'next/link';

const categorySchema = z.object({
  name: z.string().min(2, 'Nama minimal 2 karakter').max(100, 'Nama maksimal 100 karakter'),
  slug: z.string().min(2, 'Slug minimal 2 karakter').max(100, 'Slug maksimal 100 karakter').regex(/^[a-z0-9-]+$/, 'Slug hanya boleh huruf kecil, angka, dan tanda hubung'),
  description: z.string().max(500, 'Deskripsi maksimal 500 karakter').optional(),
  parent_id: z.string().uuid('Pilih kategori induk yang valid').optional().nullable(),
  is_active: z.boolean(),
  sort_order: z.number().int().min(0),
}).strict();

type CategoryFormData = z.infer<typeof categorySchema>;

interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  parent_id: string | null;
  is_active: boolean;
  sort_order: number;
  children?: Category[];
  product_count: number;
  created_at: string;
  updated_at: string;
}

function CategoryRow({
  category,
  categories,
  onEdit,
  onDelete,
  level = 0,
}: {
  category: Category;
  categories: Category[];
  onEdit: (cat: Category) => void;
  onDelete: (id: string, name: string) => void;
  level: number;
}) {
  const hasChildren = category.children && category.children.length > 0;
  const [isExpanded, setIsExpanded] = useState(true);

  return (
    <>
      <tr className="hover:bg-zinc-50 dark:hover:bg-zinc-900/50">
        <td className="px-4 py-3">
          <div className="flex items-center gap-2">
            {hasChildren ? (
              <Button
                variant="ghost"
                size="icon"
                className="p-1 h-7 w-7 text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-200"
                onClick={() => setIsExpanded(!isExpanded)}
                aria-label={isExpanded ? 'Tutup' : 'Buka'}
                aria-expanded={isExpanded}
              >
                {isExpanded ? (
                  <ChevronDown className="h-4 w-4" />
                ) : (
                  <ChevronUp className="h-4 w-4" />
                )}
              </Button>
            ) : (
              <span className="w-7" />
            )}
            <div className={cn('flex-1 min-w-0', level > 0 && 'pl-4 border-l border-zinc-200 dark:border-zinc-700')}>
              <div className="flex items-center gap-2">
                <Link
                  href={`/kategori/${category.slug}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-zinc-900 dark:text-white hover:text-primary transition-colors line-clamp-1"
                >
                  {category.name}
                </Link>
                {!category.is_active && (
                  <Badge variant="secondary" className="text-xs">
                    Tidak Aktif
                  </Badge>
                )}
              </div>
              <p className="text-sm text-zinc-500 dark:text-zinc-400 truncate">
                /{category.slug}
              </p>
            </div>
          </div>
        </td>
        <td className="px-4 py-3 hidden md:table-cell">
          {category.parent_id ? (
            <span className="text-sm text-zinc-700 dark:text-zinc-300">
              {categories.find(c => c.id === category.parent_id)?.name || 'Kategori Induk'}
            </span>
          ) : (
            <span className="text-sm text-zinc-400 italic">Kategori Utama</span>
          )}
        </td>
        <td className="px-4 py-3 hidden lg:table-cell">
          <span className="text-sm text-zinc-700 dark:text-zinc-300">
            {category.product_count} produk
          </span>
        </td>
        <td className="px-4 py-3 hidden lg:table-cell">
          <span className="text-sm text-zinc-700 dark:text-zinc-300">
            Urutan: {category.sort_order}
          </span>
        </td>
        <td className="px-4 py-3 text-right">
          <div className="flex items-center justify-end gap-1">
            <Button
              variant="ghost"
              size="icon"
              className="text-zinc-500 hover:text-primary hover:bg-zinc-100 dark:hover:bg-zinc-800"
              onClick={() => onEdit(category)}
              aria-label={`Edit: ${category.name}`}
            >
              <Edit className="h-5 w-5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="text-zinc-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20"
              onClick={() => onDelete(category.id, category.name)}
              aria-label={`Hapus: ${category.name}`}
            >
              <Trash2 className="h-5 w-5" />
            </Button>
          </div>
        </td>
      </tr>
      {isExpanded && hasChildren && category.children?.map(child => (
        <CategoryRow
          key={child.id}
          category={child}
          categories={categories}
          onEdit={onEdit}
          onDelete={onDelete}
          level={level + 1}
        />
      ))}
    </>
  );
}

export default function AdminCategoriesPage() {
  const router = useRouter();
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<CategoryFormData>({
    resolver: zodResolver(categorySchema),
    defaultValues: {
      is_active: true,
      sort_order: 0,
      parent_id: null,
    },
  });

  const name = watch('name');
  const slug = watch('slug');

  const fetchCategories = async () => {
    const result = await getAdminCategories();
    if (Array.isArray(result)) {
      setCategories(result);
    }
    setIsLoading(false);
  };

  const handleNameChange = (value: string) => {
    setValue('name', value);
    if (!slug || slug === generateSlug(name)) {
      setValue('slug', generateSlug(value));
    }
  };

  const buildCategoryTree = (cats: Category[]): Category[] => {
    const categoryMap = new Map(cats.map(c => [c.id, { ...c, children: [] as Category[] }]));
    const roots: Category[] = [];

    cats.forEach(cat => {
      const catWithChildren = categoryMap.get(cat.id)!;
      if (cat.parent_id) {
        const parent = categoryMap.get(cat.parent_id);
        if (parent) {
          parent.children!.push(catWithChildren);
        } else {
          roots.push(catWithChildren);
        }
      } else {
        roots.push(catWithChildren);
      }
    });

    return roots;
  };

  const onSubmit = async (data: CategoryFormData): Promise<void> => {
    setIsSubmitting(true);
    setError(null);

    try {
      const payload = {
        ...data,
        parent_id: data.parent_id || null,
      };

      if (editingCategory) {
        await updateCategory(editingCategory.id, payload);
      } else {
        await createCategory(payload);
      }

      setSuccess(true);
      setShowForm(false);
      setEditingCategory(null);
      reset({ is_active: true, sort_order: 0, parent_id: null });
      fetchCategories();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Terjadi kesalahan. Silakan coba lagi.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEdit = (category: Category) => {
    setEditingCategory(category);
    reset({
      name: category.name,
      slug: category.slug,
      description: category.description || '',
      parent_id: category.parent_id,
      is_active: category.is_active,
      sort_order: category.sort_order,
    });
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Yakin ingin menghapus kategori "${name}"? Semua sub-kategori juga akan terhapus. Tindakan ini tidak bisa dibatalkan.`)) {
      return;
    }

    try {
      await deleteCategory(id);
      fetchCategories();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Terjadi kesalahan jaringan');
    }
  };

  const handleCancel = () => {
    setShowForm(false);
    setEditingCategory(null);
    reset({ is_active: true, sort_order: 0, parent_id: null });
  };

  const rootCategories = buildCategoryTree(categories);
  const topLevelCategories = categories.filter(c => !c.parent_id);

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-zinc-900 dark:text-white">Kelola Kategori</h1>
          <p className="mt-1 text-zinc-500 dark:text-zinc-400">Kelola kategori produk untuk organisasi yang lebih baik</p>
        </div>
        <Button onClick={() => { setEditingCategory(null); reset({ is_active: true, sort_order: 0, parent_id: null }); setShowForm(true); }}>
          <Plus className="h-4 w-4 mr-2" />
          Tambah Kategori
        </Button>
      </div>

      {success && (
        <Alert variant="success" className="mb-6 animate-slide-up">
          {editingCategory ? 'Kategori berhasil diperbarui!' : 'Kategori berhasil dibuat!'}
        </Alert>
      )}

      {error && (
        <Alert variant="error" className="mb-6 animate-slide-up">
          {error}
        </Alert>
      )}

      {showForm && (
        <Card className="mb-6 p-6 animate-slide-up">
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
                aria-describedby={errors.slug ? 'slug-error' : undefined}
                disabled={isSubmitting}
              />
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
              <Label htmlFor="description">Deskripsi</Label>
              <Textarea
                id="description"
                {...register('description')}
                placeholder="Deskripsi singkat tentang kategori ini (maks 500 karakter)"
                rows={3}
                maxLength={500}
                disabled={isSubmitting}
              />
              <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                {watch('description')?.length || 0}/500 karakter
              </p>
            </div>

            <div>
              <Label htmlFor="parent_id">Kategori Induk</Label>
              <Select
                value={watch('parent_id') || ''}
                onChangeEvent={register('parent_id').onChange}
                options={[
                  { value: '', label: 'Tidak ada (Kategori Utama)' },
                  ...topLevelCategories.map(c => ({ value: c.id, label: c.name })),
                ]}
                placeholder="Pilih kategori induk (opsional)"
                disabled={isSubmitting}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="flex items-center gap-3">
                <Checkbox
                  id="is_active"
                  label="Aktif"
                  {...register('is_active')}
                  disabled={isSubmitting}
                />
              </div>
              <div>
                <Label htmlFor="sort_order">Urutan Tampil</Label>
                <Input
                  id="sort_order"
                  type="number"
                  {...register('sort_order', { valueAsNumber: true })}
                  min={0}
                  className="w-24"
                  disabled={isSubmitting}
                />
              </div>
            </div>

            <div className="flex gap-3 pt-4 border-t border-zinc-200 dark:border-zinc-800">
              <Button type="button" variant="outline" onClick={handleCancel} disabled={isSubmitting}>
                Batal
              </Button>
              <Button type="submit" disabled={isSubmitting} className="ml-auto">
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Menyimpan...
                  </>
                ) : (
                  editingCategory ? 'Simpan Perubahan' : 'Buat Kategori'
                )}
              </Button>
            </div>
          </form>
        </Card>
      )}

      <Card>
        {categories.length === 0 ? (
          <div className="text-center py-12">
            <svg className="mx-auto h-12 w-12 text-zinc-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
            </svg>
            <h3 className="mt-4 text-lg font-medium text-zinc-900 dark:text-white">Belum ada kategori</h3>
            <p className="mt-1 text-zinc-500 dark:text-zinc-400">Buat kategori pertama untuk mulai mengorganisir produk.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full" role="table">
              <thead>
                <tr className="border-b border-zinc-200 dark:border-zinc-800">
                  <th className="px-4 py-3 text-left text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                    Kategori
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider hidden md:table-cell">
                    Induk
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider hidden lg:table-cell">
                    Produk
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider hidden lg:table-cell">
                    Urutan
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                    Aksi
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                {rootCategories.map(category => (
                  <CategoryRow
                    key={category.id}
                    category={category}
                    categories={categories}
                    onEdit={handleEdit}
                    onDelete={handleDelete}
                    level={0}
                  />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}