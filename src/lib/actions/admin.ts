'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import type { SupabaseClient } from '@supabase/supabase-js';
import { requireAdmin } from '@/lib/auth/session';
import { runAction } from '@/lib/actions/result';
import { getStoragePathFromPublicUrl, PRODUCT_IMAGES_BUCKET } from '@/lib/storage';
import type { ProductWithRelations } from '@/types/database';

// ============================================
// Validasi
// ============================================

const slugRule = z
  .string()
  .trim()
  .min(1, 'Slug wajib diisi')
  .max(200)
  .regex(/^[a-z0-9-]+$/, 'Slug hanya boleh huruf kecil, angka, dan tanda hubung');

const productSchema = z.object({
  name: z.string().trim().min(1, 'Nama produk wajib diisi').max(200),
  slug: slugRule,
  category_id: z.string().uuid('Kategori tidak valid'),
  short_description: z.string().max(1000).nullable().optional(),
  is_featured: z.boolean().default(false),
  is_published: z.boolean().default(false),
  marketplace_links: z
    .array(
      z.object({
        platform: z.string().min(1),
        label: z.string().trim().min(1, 'Label tautan wajib diisi'),
        url: z.string().url('URL tautan marketplace tidak valid'),
      })
    )
    .max(10, 'Maksimal 10 tautan marketplace')
    .default([]),
});

const imageMetaSchema = z.array(
  z.object({
    id: z.string().uuid(),
    alt_text: z.string().max(125).nullable().optional(),
    is_primary: z.boolean(),
  })
);

const categorySchema = z.object({
  name: z.string().trim().min(1, 'Nama kategori wajib diisi').max(100),
  slug: slugRule.max(100),
});

export type ProductInput = z.input<typeof productSchema>;
export type ProductImageMeta = z.input<typeof imageMetaSchema>[number];

function firstZodMessage(error: z.ZodError) {
  return error.issues[0]?.message ?? 'Data tidak valid';
}

function revalidateCatalog(slug?: string) {
  revalidatePath('/');
  revalidatePath('/admin');
  revalidatePath('/admin/produk');
  if (slug) revalidatePath(`/produk/${slug}`);
}

// ============================================
// Dashboard
// ============================================

export async function getAdminStats() {
  const { supabase } = await requireAdmin();

  const [
    { count: totalProducts },
    { count: publishedProducts },
    { count: featuredProducts },
    { count: categories },
  ] = await Promise.all([
    supabase.from('products').select('id', { count: 'exact', head: true }),
    supabase.from('products').select('id', { count: 'exact', head: true }).eq('is_published', true),
    supabase.from('products').select('id', { count: 'exact', head: true }).eq('is_featured', true),
    supabase.from('categories').select('id', { count: 'exact', head: true }),
  ]);

  return {
    totalProducts: totalProducts || 0,
    totalCategories: categories || 0,
    featuredProducts: featuredProducts || 0,
    draftProducts: (totalProducts || 0) - (publishedProducts || 0),
  };
}

// ============================================
// Kategori
// ============================================

export interface AdminCategory {
  id: string;
  name: string;
  slug: string;
  product_count: number;
  created_at: string;
  updated_at: string;
}

export async function getAdminCategories(): Promise<AdminCategory[]> {
  const { supabase } = await requireAdmin();

  const { data, error } = await supabase
    .from('categories')
    .select('id, name, slug, created_at, updated_at, products(count)')
    .order('name');

  if (error) throw new Error(error.message);

  return (data || []).map((row) => {
    const counts = row.products as unknown as Array<{ count: number }> | null;
    return {
      id: row.id,
      name: row.name,
      slug: row.slug,
      created_at: row.created_at,
      updated_at: row.updated_at,
      product_count: counts?.[0]?.count ?? 0,
    };
  });
}

export async function createCategory(input: { name: string; slug: string }) {
  return runAction(async () => {
    const { supabase } = await requireAdmin();

    const parsed = categorySchema.safeParse(input);
    if (!parsed.success) throw new Error(firstZodMessage(parsed.error));

    const { data, error } = await supabase.from('categories').insert(parsed.data).select().single();

    if (error) {
      if (error.code === '23505') throw new Error('Slug kategori sudah digunakan');
      throw new Error(error.message);
    }

    revalidatePath('/admin/kategori');
    revalidatePath('/');
    return data;
  });
}

export async function updateCategory(id: string, input: { name: string; slug: string }) {
  return runAction(async () => {
    const { supabase } = await requireAdmin();

    const parsed = categorySchema.safeParse(input);
    if (!parsed.success) throw new Error(firstZodMessage(parsed.error));

    const { data, error } = await supabase
      .from('categories')
      .update(parsed.data)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      if (error.code === '23505') throw new Error('Slug kategori sudah digunakan');
      throw new Error(error.message);
    }

    revalidatePath('/admin/kategori');
    revalidatePath('/');
    return data;
  });
}

export async function deleteCategory(id: string) {
  return runAction(async () => {
    const { supabase } = await requireAdmin();

    const { count } = await supabase
      .from('products')
      .select('id', { count: 'exact', head: true })
      .eq('category_id', id);

    if (count && count > 0) {
      throw new Error(
        `Kategori tidak bisa dihapus karena masih dipakai ${count} produk. Pindahkan atau hapus produknya dulu.`
      );
    }

    const { error } = await supabase.from('categories').delete().eq('id', id);
    if (error) throw new Error(error.message);

    revalidatePath('/admin/kategori');
    revalidatePath('/');
  });
}

// ============================================
// Produk
// ============================================

export async function getAdminProducts({
  page = 1,
  search,
  categorySlug,
  status,
  featured,
  limit = 20,
}: {
  page?: number;
  search?: string;
  categorySlug?: string;
  status?: string;
  featured?: boolean;
  limit?: number;
} = {}) {
  const { supabase } = await requireAdmin();
  const perPage = limit;
  const from = (page - 1) * perPage;
  const to = from + perPage - 1;

  let query = supabase
    .from('products')
    .select(
      `
      *,
      category:categories(*),
      images:product_images(*),
      marketplace_links:product_marketplace_links(*)
    `,
      { count: 'exact' }
    )
    .order('created_at', { ascending: false })
    .range(from, to);

  if (search) {
    query = query.ilike('name', `%${search}%`);
  }

  if (categorySlug) {
    // Filter lewat category_id (filter kolom tabel join tanpa `!inner` tidak menyaring)
    const { data: category } = await supabase
      .from('categories')
      .select('id')
      .eq('slug', categorySlug)
      .maybeSingle();

    if (!category) {
      return { products: [], pagination: { total: 0, totalPages: 0, page, limit: perPage } };
    }
    query = query.eq('category_id', category.id);
  }

  if (status === 'published') query = query.eq('is_published', true);
  else if (status === 'draft') query = query.eq('is_published', false);

  if (featured) query = query.eq('is_featured', true);

  const { data, error, count } = await query;
  if (error) throw new Error(error.message);

  // Urutkan gambar: gambar utama dulu, lalu sesuai sort_order
  const products = ((data || []) as ProductWithRelations[]).map((p) => ({
    ...p,
    images: [...(p.images || [])].sort(
      (a, b) => Number(b.is_primary) - Number(a.is_primary) || a.sort_order - b.sort_order
    ),
  }));

  return {
    products,
    pagination: {
      total: count || 0,
      totalPages: Math.ceil((count || 0) / perPage),
      page,
      limit: perPage,
    },
  };
}

export async function getAdminProductById(id: string) {
  const { supabase } = await requireAdmin();

  const { data, error } = await supabase
    .from('products')
    .select(
      `
      *,
      category:categories(*),
      images:product_images(*),
      marketplace_links:product_marketplace_links(*)
    `
    )
    .eq('id', id)
    .single();

  if (error) throw new Error(error.code === 'PGRST116' ? 'Produk tidak ditemukan' : error.message);

  return {
    ...data,
    images: [...(data.images || [])].sort(
      (a: { sort_order: number }, b: { sort_order: number }) => a.sort_order - b.sort_order
    ),
    marketplace_links: [...(data.marketplace_links || [])].sort(
      (a: { sort_order: number }, b: { sort_order: number }) => a.sort_order - b.sort_order
    ),
  };
}

function parseProductInput(input: ProductInput) {
  const parsed = productSchema.safeParse({
    ...input,
    short_description: input.short_description?.trim() || null,
  });
  if (!parsed.success) throw new Error(firstZodMessage(parsed.error));

  const validated = parsed.data;
  if (validated.is_published && validated.marketplace_links.length === 0) {
    throw new Error('Produk yang diterbitkan harus memiliki minimal satu tautan marketplace');
  }
  return validated;
}

async function replaceMarketplaceLinks(
  supabase: SupabaseClient,
  productId: string,
  links: Array<{ platform: string; label: string; url: string }>
) {
  const { error: deleteError } = await supabase
    .from('product_marketplace_links')
    .delete()
    .eq('product_id', productId);
  if (deleteError) throw new Error(deleteError.message);

  if (links.length === 0) return;

  const { error } = await supabase.from('product_marketplace_links').insert(
    links.map((link, index) => ({
      product_id: productId,
      platform: link.platform,
      label: link.label,
      url: link.url,
      sort_order: index,
    }))
  );
  if (error) throw new Error(error.message);
}

export async function createProduct(input: ProductInput) {
  return runAction(async () => {
    const { supabase } = await requireAdmin();
    const validated = parseProductInput(input);

    const { data: product, error } = await supabase
      .from('products')
      .insert({
        name: validated.name,
        slug: validated.slug,
        category_id: validated.category_id,
        short_description: validated.short_description,
        is_featured: validated.is_featured,
        is_published: validated.is_published,
      })
      .select()
      .single();

    if (error) {
      if (error.code === '23505') throw new Error('Slug produk sudah digunakan, ganti dengan slug lain');
      throw new Error(error.message);
    }

    try {
      await replaceMarketplaceLinks(supabase, product.id, validated.marketplace_links);
    } catch (err) {
      // Jangan tinggalkan produk setengah jadi
      await supabase.from('products').delete().eq('id', product.id);
      throw err;
    }

    revalidateCatalog(product.slug);
    return product;
  });
}

export async function updateProduct(
  id: string,
  input: ProductInput & { images?: ProductImageMeta[] }
) {
  return runAction(async () => {
    const { supabase } = await requireAdmin();
    const validated = parseProductInput(input);

    const { data: product, error } = await supabase
      .from('products')
      .update({
        name: validated.name,
        slug: validated.slug,
        category_id: validated.category_id,
        short_description: validated.short_description,
        is_featured: validated.is_featured,
        is_published: validated.is_published,
      })
      .eq('id', id)
      .select()
      .single();

    if (error) {
      if (error.code === '23505') throw new Error('Slug produk sudah digunakan, ganti dengan slug lain');
      throw new Error(error.message);
    }

    await replaceMarketplaceLinks(supabase, id, validated.marketplace_links);

    // Simpan urutan, gambar utama, dan teks alternatif gambar
    if (input.images) {
      const images = imageMetaSchema.safeParse(input.images);
      if (!images.success) throw new Error('Data gambar tidak valid');

      const list = images.data;
      const primaryIndex = Math.max(0, list.findIndex((img) => img.is_primary));

      const results = await Promise.all(
        list.map((img, index) =>
          supabase
            .from('product_images')
            .update({
              sort_order: index,
              is_primary: index === primaryIndex,
              alt_text: img.alt_text?.trim() || null,
            })
            .eq('id', img.id)
            .eq('product_id', id)
        )
      );
      const failed = results.find((r) => r.error);
      if (failed?.error) throw new Error('Gagal menyimpan pengaturan gambar');
    }

    revalidateCatalog(product.slug);
    revalidatePath(`/admin/produk/${id}/edit`);
    return product;
  });
}

/** Hapus semua file gambar milik produk dari Supabase Storage. */
async function removeProductImageFiles(
  supabase: SupabaseClient,
  productId: string,
  imageUrls: string[]
) {
  const paths = new Set<string>();

  // 1. File yang tercatat di database
  for (const url of imageUrls) {
    const path = getStoragePathFromPublicUrl(url);
    if (path) paths.add(path);
  }

  // 2. Semua file di folder produk (termasuk file "yatim" yang gagal tercatat)
  const { data: files } = await supabase.storage.from(PRODUCT_IMAGES_BUCKET).list(productId, { limit: 1000 });
  for (const file of files || []) {
    if (file.name) paths.add(`${productId}/${file.name}`);
  }

  if (paths.size === 0) return;

  const { error } = await supabase.storage.from(PRODUCT_IMAGES_BUCKET).remove([...paths]);
  if (error) {
    // Produk sudah terhapus; cukup catat di log agar bisa dibersihkan manual
    console.error('Gagal menghapus file gambar dari Storage:', error.message);
  }
}

export async function deleteProduct(id: string) {
  return runAction(async () => {
    const { supabase } = await requireAdmin();

    const { data: product } = await supabase
      .from('products')
      .select('slug, images:product_images(url)')
      .eq('id', id)
      .maybeSingle();

    const { error } = await supabase.from('products').delete().eq('id', id);
    if (error) throw new Error(error.message);

    const urls = ((product?.images as Array<{ url: string }> | undefined) || []).map((img) => img.url);
    await removeProductImageFiles(supabase, id, urls);

    revalidateCatalog(product?.slug);
  });
}

export async function toggleProductFeatured(id: string, isFeatured: boolean) {
  return runAction(async () => {
    const { supabase } = await requireAdmin();

    const { error } = await supabase.from('products').update({ is_featured: isFeatured }).eq('id', id);
    if (error) throw new Error(error.message);

    revalidateCatalog();
  });
}

export async function toggleProductPublished(id: string, isPublished: boolean) {
  return runAction(async () => {
    const { supabase } = await requireAdmin();

    if (isPublished) {
      const { count } = await supabase
        .from('product_marketplace_links')
        .select('id', { count: 'exact', head: true })
        .eq('product_id', id);

      if (!count) {
        throw new Error('Produk harus memiliki minimal satu tautan marketplace untuk diterbitkan');
      }
    }

    const { error } = await supabase.from('products').update({ is_published: isPublished }).eq('id', id);
    if (error) throw new Error(error.message);

    revalidateCatalog();
  });
}

// ============================================
// Pengumuman / notifikasi (dikelola admin)
// ============================================

const notificationSchema = z.object({
  title: z.string().trim().min(1, 'Judul wajib diisi').max(120, 'Judul maksimal 120 karakter'),
  message: z.string().trim().max(500, 'Isi pesan maksimal 500 karakter').optional(),
  link: z
    .string()
    .trim()
    .max(500)
    .refine(
      (v) => v === '' || (v.startsWith('/') && !v.startsWith('//')) || /^https?:\/\/[^\s]+$/.test(v),
      'Link harus diawali "/" (halaman di website ini) atau "https://"'
    )
    .optional(),
});

export interface AdminNotification {
  id: string;
  title: string;
  message: string | null;
  link: string | null;
  product_id: string | null;
  created_at: string;
}

export async function getAdminNotifications(): Promise<{
  notifications: AdminNotification[];
  tableMissing: boolean;
}> {
  const { supabase } = await requireAdmin();

  const { data, error } = await supabase
    .from('notifications')
    .select('id, title, message, link, product_id, created_at')
    .order('created_at', { ascending: false })
    .limit(100);

  if (error) {
    // 42P01 / PGRST205 = tabel belum ada (migrasi 005 belum dijalankan)
    const missing = error.code === '42P01' || error.code === 'PGRST205';
    if (!missing) throw new Error(error.message);
    return { notifications: [], tableMissing: true };
  }

  return { notifications: data || [], tableMissing: false };
}

export async function createNotification(input: { title: string; message?: string; link?: string }) {
  return runAction(async () => {
    const { supabase, user } = await requireAdmin();

    const parsed = notificationSchema.safeParse(input);
    if (!parsed.success) throw new Error(firstZodMessage(parsed.error));

    const { error } = await supabase.from('notifications').insert({
      title: parsed.data.title,
      message: parsed.data.message || null,
      link: parsed.data.link || null,
      created_by: user.id,
    });
    if (error) throw new Error(error.message);

    revalidatePath('/admin/notifikasi');
    revalidatePath('/', 'layout');
  });
}

export async function deleteNotification(id: string) {
  return runAction(async () => {
    const { supabase } = await requireAdmin();

    const { error } = await supabase.from('notifications').delete().eq('id', id);
    if (error) throw new Error(error.message);

    revalidatePath('/admin/notifikasi');
    revalidatePath('/', 'layout');
  });
}
