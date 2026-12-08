'use server';

import { createClient } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/supabase/env';
import { type Category, type ProductWithRelations } from '@/types/database';

const PRODUCTS_PER_PAGE = 12;

// Untuk halaman publik: kalau Supabase belum dikonfigurasi, kembalikan null
// (bukan error) supaya website tetap tampil dan tidak crash.
async function getPublicClient() {
  if (!isSupabaseConfigured()) {
    console.error('Supabase belum dikonfigurasi: NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY kosong.');
    return null;
  }
  return createClient();
}

export async function getCategories(): Promise<Category[]> {
  const supabase = await getPublicClient();
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('categories')
    .select('*')
    .order('name');

  if (error) {
    console.error('Error fetching categories:', error);
    console.error('Error fetching categories (keys):', Object.keys(error));
    console.error('Error fetching categories (string):', String(error));
    return [];
  }
  return data || [];
}

export async function getCategoryBySlug(slug: string): Promise<Category | null> {
  const supabase = await getPublicClient();
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('categories')
    .select('*')
    .eq('slug', slug)
    .single();

  if (error) {
    console.error('Error fetching category:', error);
    console.error('Error fetching category (keys):', Object.keys(error));
    console.error('Error fetching category (string):', String(error));
    return null;
  }
  return data;
}

export type ProductSort = 'terbaru' | 'rating';

export async function getProducts({
  page = 1,
  categorySlug,
  search,
  sort = 'terbaru',
}: {
  page?: number;
  categorySlug?: string;
  search?: string;
  sort?: ProductSort;
} = {}): Promise<{
  products: ProductWithRelations[];
  totalCount: number;
  totalPages: number;
}> {
  const supabase = await getPublicClient();
  if (!supabase) return { products: [], totalCount: 0, totalPages: 0 };
  const from = (page - 1) * PRODUCTS_PER_PAGE;
  const to = from + PRODUCTS_PER_PAGE - 1;

  const category = categorySlug ? await getCategoryBySlug(categorySlug) : null;

  const buildQuery = (sortBy: ProductSort) => {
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
      .eq('is_published', true);

    if (sortBy === 'rating') {
      query = query
        .order('rating_avg', { ascending: false })
        .order('rating_count', { ascending: false });
    } else {
      query = query.order('is_featured', { ascending: false });
    }
    query = query.order('created_at', { ascending: false }).range(from, to);

    if (category) query = query.eq('category_id', category.id);
    if (search) query = query.ilike('name', `%${search}%`);
    return query;
  };

  let { data, error, count } = await buildQuery(sort);

  // Kolom rating belum ada (migrasi 006 belum dijalankan) → pakai urutan biasa
  if (error && sort === 'rating' && error.code === '42703') {
    ({ data, error, count } = await buildQuery('terbaru'));
  }

  if (error) {
    console.error('Error fetching products:', error);
    console.error('Error fetching products (keys):', Object.keys(error));
    console.error('Error fetching products (string):', String(error));
    return { products: [], totalCount: 0, totalPages: 0 };
  }

  const totalCount = count || 0;
  const totalPages = Math.ceil(totalCount / PRODUCTS_PER_PAGE);

  return {
    products: (data as ProductWithRelations[]) || [],
    totalCount,
    totalPages,
  };
}

export async function getProductBySlug(slug: string): Promise<ProductWithRelations | null> {
  const supabase = await getPublicClient();
  if (!supabase) return null;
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
    .eq('slug', slug)
    .eq('is_published', true)
    .single();

  if (error) {
    console.error('Error fetching product:', error);
    console.error('Error fetching product (keys):', Object.keys(error));
    console.error('Error fetching product (string):', String(error));
    return null;
  }

  return data as ProductWithRelations;
}

export async function getProductCount(): Promise<{
  total: number;
  published: number;
  draft: number;
}> {
  const supabase = await getPublicClient();
  if (!supabase) return { total: 0, published: 0, draft: 0 };

  const [{ count: total }, { count: published }] = await Promise.all([
    supabase.from('products').select('*', { count: 'exact', head: true }),
    supabase.from('products').select('*', { count: 'exact', head: true }).eq('is_published', true),
  ]);

  return {
    total: total || 0,
    published: published || 0,
    draft: (total || 0) - (published || 0),
  };
}

export async function getCategoryCount(): Promise<number> {
  const supabase = await getPublicClient();
  if (!supabase) return 0;
  const { count, error } = await supabase
    .from('categories')
    .select('*', { count: 'exact', head: true });

  if (error) {
    console.error('Error fetching category count:', error);
    console.error('Error fetching category count (keys):', Object.keys(error));
    console.error('Error fetching category count (string):', String(error));
    return 0;
  }
  return count || 0;
}