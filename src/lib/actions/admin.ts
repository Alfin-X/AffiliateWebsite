'use server';

import { createClient } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/supabase/env';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import slugify from 'slugify';
import { z } from 'zod';

// Validation schemas
const productSchema = z.object({
  name: z.string().min(1, 'Nama produk wajib diisi').max(200),
  slug: z.string().min(1, 'Slug wajib diisi').max(200),
  category_id: z.string().uuid('Kategori tidak valid'),
  short_description: z.string().max(1000).optional(),
  is_featured: z.boolean().default(false),
  is_published: z.boolean().default(false),
  marketplace_links: z.array(
    z.object({
      platform: z.string().min(1),
      label: z.string().min(1),
      url: z.string().url('URL tidak valid'),
    })
  ).default([]),
});

const categorySchema = z.object({
  name: z.string().min(1, 'Nama kategori wajib diisi').max(100),
  slug: z.string().min(1, 'Slug wajib diisi').max(100),
});

const adminCheckSchema = z.object({
  isAdmin: z.boolean(),
});

async function checkAdmin(): Promise<boolean> {
  if (!isSupabaseConfigured()) return false;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) return false;

  const { data } = await supabase
    .from('admin_users')
    .select('id')
    .eq('id', user.id)
    .single();

  return !!data;
}

export async function getAdminStats() {
  const isAdmin = await checkAdmin();
  if (!isAdmin) {
    throw new Error('Unauthorized');
  }

  const supabase = await createClient();

  const [
    { count: totalProducts },
    { count: publishedProducts },
    { count: featuredProducts },
    { count: categories },
  ] = await Promise.all([
    supabase.from('products').select('*', { count: 'exact', head: true }),
    supabase.from('products').select('*', { count: 'exact', head: true }).eq('is_published', true),
    supabase.from('products').select('*', { count: 'exact', head: true }).eq('is_featured', true),
    supabase.from('categories').select('*', { count: 'exact', head: true }),
  ]);

  return {
    totalProducts: totalProducts || 0,
    totalCategories: categories || 0,
    featuredProducts: featuredProducts || 0,
    draftProducts: (totalProducts || 0) - (publishedProducts || 0),
  };
}

// Categories
export async function getAdminCategories() {
  const isAdmin = await checkAdmin();
  if (!isAdmin) throw new Error('Unauthorized');

  const supabase = await createClient();
  const { data, error } = await supabase
    .from('categories')
    .select('*')
    .order('name');

  if (error) throw error;
  return data;
}

export async function createCategory(input: FormData | { name: string; slug: string }) {
  const isAdmin = await checkAdmin();
  if (!isAdmin) throw new Error('Unauthorized');

  let name: string, slug: string;

  if (input instanceof FormData) {
    name = input.get('name') as string;
    slug = (input.get('slug') as string) || slugify(input.get('name') as string, { lower: true, strict: true });
  } else {
    name = input.name;
    slug = input.slug;
  }

  const validated = categorySchema.parse({ name, slug });

  const supabase = await createClient();
  const { data, error } = await supabase
    .from('categories')
    .insert(validated)
    .select()
    .single();

  if (error) {
    if (error.code === '23505') {
      throw new Error('Slug kategori sudah digunakan');
    }
    throw error;
  }

  revalidatePath('/admin/kategori');
  return { success: true, data };
}

export async function updateCategory(id: string, input: FormData | { name: string; slug: string }) {
  const isAdmin = await checkAdmin();
  if (!isAdmin) throw new Error('Unauthorized');

  let name: string, slug: string;

  if (input instanceof FormData) {
    name = input.get('name') as string;
    slug = (input.get('slug') as string) || slugify(input.get('name') as string, { lower: true, strict: true });
  } else {
    name = input.name;
    slug = input.slug;
  }

  const validated = categorySchema.parse({ name, slug });

  const supabase = await createClient();
  const { data, error } = await supabase
    .from('categories')
    .update(validated)
    .eq('id', id)
    .select()
    .single();

  if (error) {
    if (error.code === '23505') {
      throw new Error('Slug kategori sudah digunakan');
    }
    throw error;
  }

  revalidatePath('/admin/kategori');
  return { success: true, data };
}

export async function deleteCategory(id: string) {
  const isAdmin = await checkAdmin();
  if (!isAdmin) throw new Error('Unauthorized');

  const supabase = await createClient();

  // Check if category has products
  const { count } = await supabase
    .from('products')
    .select('*', { count: 'exact', head: true })
    .eq('category_id', id);

  if (count && count > 0) {
    throw new Error('Kategori tidak bisa dihapus karena masih memiliki produk');
  }

  const { error } = await supabase.from('categories').delete().eq('id', id);
  if (error) throw error;

  revalidatePath('/admin/kategori');
  return { success: true };
}

// Products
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
  const isAdmin = await checkAdmin();
  if (!isAdmin) throw new Error('Unauthorized');

  const supabase = await createClient();
  const perPage = limit;
  const from = (page - 1) * perPage;
  const to = from + perPage - 1;

  let query = supabase
    .from('products')
    .select(
      `
      *,
      category:categories(name, slug),
      images:product_images(count),
      marketplace_links:product_marketplace_links(count)
    `,
      { count: 'exact' }
    )
    .order('created_at', { ascending: false })
    .range(from, to);

  if (search) {
    query = query.ilike('name', `%${search}%`);
  }

  if (categorySlug) {
    // Filter lewat category_id. Filter `.eq('category.slug', ...)` pada tabel
    // hasil join tanpa `!inner` tidak menyaring baris produk.
    const { data: category } = await supabase
      .from('categories')
      .select('id')
      .eq('slug', categorySlug)
      .maybeSingle();

    if (!category) {
      return {
        products: [],
        pagination: { total: 0, totalPages: 0, page, limit: perPage },
      };
    }

    query = query.eq('category_id', category.id);
  }

  if (status === 'published') {
    query = query.eq('is_published', true);
  } else if (status === 'draft') {
    query = query.eq('is_published', false);
  }

  if (featured) {
    query = query.eq('is_featured', true);
  }

  const { data, error, count } = await query;
  if (error) throw error;

  return {
    products: data,
    pagination: {
      total: count || 0,
      totalPages: Math.ceil((count || 0) / perPage),
      page,
      limit: perPage,
    },
  };
}

export async function getAdminProductById(id: string) {
  const isAdmin = await checkAdmin();
  if (!isAdmin) throw new Error('Unauthorized');

  const supabase = await createClient();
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

  if (error) throw error;
  return data;
}

export async function createProduct(input: FormData | {
  name: string;
  slug: string;
  category_id: string;
  short_description?: string | null;
  is_featured: boolean;
  is_published: boolean;
  marketplace_links?: Array<{ platform: string; label: string; url: string }>;
}) {
  const isAdmin = await checkAdmin();
  if (!isAdmin) throw new Error('Unauthorized');

  let marketplaceLinks: Array<{ platform: string; label: string; url: string }> = [];
  let name: string, slug: string, category_id: string;
  let short_description: string | null = null;
  let is_featured = false, is_published = false;

  if (input instanceof FormData) {
    const linkCount = parseInt(input.get('link_count') as string) || 0;
    for (let i = 0; i < linkCount; i++) {
      const platform = input.get(`link_${i}_platform`) as string;
      const label = input.get(`link_${i}_label`) as string;
      const url = input.get(`link_${i}_url`) as string;
      if (platform && label && url) {
        marketplaceLinks.push({ platform, label, url });
      }
    }
    name = input.get('name') as string;
    slug = (input.get('slug') as string) || slugify(input.get('name') as string, { lower: true, strict: true });
    category_id = input.get('category_id') as string;
    short_description = (input.get('short_description') as string) || null;
    is_featured = input.get('is_featured') === 'true';
    is_published = input.get('is_published') === 'true';
  } else {
    name = input.name;
    slug = input.slug;
    category_id = input.category_id;
    short_description = input.short_description || null;
    is_featured = input.is_featured;
    is_published = input.is_published;
    marketplaceLinks = input.marketplace_links || [];
  }

  const validated = productSchema.parse({
    name,
    slug,
    category_id,
    short_description,
    is_featured,
    is_published,
    marketplace_links: marketplaceLinks,
  });

  // Validate published products have at least one marketplace link
  if (validated.is_published && validated.marketplace_links.length === 0) {
    throw new Error('Produk terbit harus memiliki minimal satu link marketplace');
  }

  const supabase = await createClient();

  // Insert product
  const { data: product, error: productError } = await supabase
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

  if (productError) {
    if (productError.code === '23505') {
      throw new Error('Slug produk sudah digunakan');
    }
    throw productError;
  }

  // Insert marketplace links
  if (validated.marketplace_links.length > 0) {
    const linksWithProductId = validated.marketplace_links.map((link, index) => ({
      product_id: product.id,
      platform: link.platform,
      label: link.label,
      url: link.url,
      sort_order: index,
    }));

    const { error: linksError } = await supabase
      .from('product_marketplace_links')
      .insert(linksWithProductId);

    if (linksError) throw linksError;
  }

  revalidatePath('/admin/produk');
  return { success: true, product };
}

export async function updateProduct(id: string, input: FormData | {
  name: string;
  slug: string;
  category_id: string;
  short_description?: string | null;
  is_featured: boolean;
  is_published: boolean;
  marketplace_links?: Array<{ platform: string; label: string; url: string }>;
  images?: Array<{ id: string; url: string; alt_text: string; sort_order: number; is_primary: boolean }>;
}) {
  const isAdmin = await checkAdmin();
  if (!isAdmin) throw new Error('Unauthorized');

  let marketplaceLinks: Array<{ platform: string; label: string; url: string }> = [];
  let name: string, slug: string, category_id: string;
  let short_description: string | null = null;
  let is_featured = false, is_published = false;

  if (input instanceof FormData) {
    const linkCount = parseInt(input.get('link_count') as string) || 0;
    for (let i = 0; i < linkCount; i++) {
      const platform = input.get(`link_${i}_platform`) as string;
      const label = input.get(`link_${i}_label`) as string;
      const url = input.get(`link_${i}_url`) as string;
      if (platform && label && url) {
        marketplaceLinks.push({ platform, label, url });
      }
    }
    name = input.get('name') as string;
    slug = input.get('slug') as string;
    category_id = input.get('category_id') as string;
    short_description = (input.get('short_description') as string) || null;
    is_featured = input.get('is_featured') === 'true';
    is_published = input.get('is_published') === 'true';
  } else {
    name = input.name;
    slug = input.slug;
    category_id = input.category_id;
    short_description = input.short_description || null;
    is_featured = input.is_featured;
    is_published = input.is_published;
    marketplaceLinks = input.marketplace_links || [];
  }

  const validated = productSchema.parse({
    name,
    slug,
    category_id,
    short_description,
    is_featured,
    is_published,
    marketplace_links: marketplaceLinks,
  });

  if (validated.is_published && validated.marketplace_links.length === 0) {
    throw new Error('Produk terbit harus memiliki minimal satu link marketplace');
  }

  const supabase = await createClient();

  // Update product
  const { data: product, error: productError } = await supabase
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

  if (productError) {
    if (productError.code === '23505') {
      throw new Error('Slug produk sudah digunakan');
    }
    throw productError;
  }

  // Delete existing links and insert new ones
  await supabase.from('product_marketplace_links').delete().eq('product_id', id);

  if (validated.marketplace_links.length > 0) {
    const linksWithProductId = validated.marketplace_links.map((link, index) => ({
      product_id: id,
      platform: link.platform,
      label: link.label,
      url: link.url,
      sort_order: index,
    }));

    const { error: linksError } = await supabase
      .from('product_marketplace_links')
      .insert(linksWithProductId);

    if (linksError) throw linksError;
  }

  revalidatePath('/admin/produk');
  revalidatePath(`/admin/produk/${id}/edit`);
  return { success: true, product };
}

export async function deleteProduct(id: string) {
  const isAdmin = await checkAdmin();
  if (!isAdmin) throw new Error('Unauthorized');

  const supabase = await createClient();

  // Get images to delete from storage
  const { data: images } = await supabase
    .from('product_images')
    .select('url')
    .eq('product_id', id);

  // Delete product (cascades to images and links)
  const { error } = await supabase.from('products').delete().eq('id', id);
  if (error) throw error;

  // Delete images from storage
  if (images && images.length > 0) {
    const paths = images
      .map(img => {
        try {
          const url = new URL(img.url);
          return url.pathname.split('/').pop();
        } catch {
          return null;
        }
      })
      .filter((p): p is string => p !== null);

    if (paths.length > 0) {
      await supabase.storage.from('product-images').remove(paths);
    }
  }

  revalidatePath('/admin/produk');
  return { success: true };
}

export async function toggleProductFeatured(id: string, isFeatured: boolean) {
  const isAdmin = await checkAdmin();
  if (!isAdmin) throw new Error('Unauthorized');

  const supabase = await createClient();
  const { error } = await supabase
    .from('products')
    .update({ is_featured: isFeatured })
    .eq('id', id);

  if (error) throw error;
  revalidatePath('/admin/produk');
  return { success: true };
}

export async function toggleProductPublished(id: string, isPublished: boolean) {
  const isAdmin = await checkAdmin();
  if (!isAdmin) throw new Error('Unauthorized');

  const supabase = await createClient();

  // Check if product has marketplace links if publishing
  if (isPublished) {
    const { count } = await supabase
      .from('product_marketplace_links')
      .select('*', { count: 'exact', head: true })
      .eq('product_id', id);

    if (!count || count === 0) {
      throw new Error('Produk harus memiliki minimal satu link marketplace untuk diterbitkan');
    }
  }

  const { error } = await supabase
    .from('products')
    .update({ is_published: isPublished })
    .eq('id', id);

  if (error) throw error;
  revalidatePath('/admin/produk');
  return { success: true };
}