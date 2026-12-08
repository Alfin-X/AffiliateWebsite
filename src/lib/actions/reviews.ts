'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/supabase/env';
import { getCurrentUser, requireUser } from '@/lib/auth/session';
import { runAction, type ActionResult } from '@/lib/actions/result';
import {
  REVIEWS_PAGE_SIZE,
  isMissingReviewSchema,
  reviewInputSchema,
  type ReviewInput,
} from '@/lib/reviews';
import type { ProductReview } from '@/types/database';

const REVIEW_COLUMNS =
  'id, product_id, reviewer_name, rating, comment, is_hidden, admin_reply, admin_replied_at, created_at, updated_at';

export interface ReviewPage {
  reviews: ProductReview[];
  total: number;
  hasMore: boolean;
}

export interface ReviewSummary {
  /** false bila migrasi 006 belum dijalankan */
  available: boolean;
  average: number;
  total: number;
  /** distribution[5] = jumlah ulasan bintang 5, dst. */
  distribution: Record<1 | 2 | 3 | 4 | 5, number>;
}

export interface MyReviewState {
  loggedIn: boolean;
  isAdmin: boolean;
  review: ProductReview | null;
  /** Nama yang pernah dipakai di ulasan lain, untuk mengisi otomatis */
  suggestedName: string;
}

const EMPTY_DISTRIBUTION = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };

/** Ringkasan bintang sebuah produk (rata-rata + jumlah per bintang). */
export async function getReviewSummary(productId: string): Promise<ReviewSummary> {
  const empty: ReviewSummary = { available: false, average: 0, total: 0, distribution: { ...EMPTY_DISTRIBUTION } };
  if (!isSupabaseConfigured()) return empty;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from('product_reviews')
    .select('rating')
    .eq('product_id', productId)
    .eq('is_hidden', false)
    .limit(10000);

  if (error) {
    if (!isMissingReviewSchema(error)) console.error('getReviewSummary:', error.message);
    return empty;
  }

  const distribution = { ...EMPTY_DISTRIBUTION };
  let sum = 0;
  for (const row of data ?? []) {
    const r = row.rating as 1 | 2 | 3 | 4 | 5;
    if (r >= 1 && r <= 5) {
      distribution[r]++;
      sum += r;
    }
  }
  const total = (data ?? []).length;
  return { available: true, average: total ? sum / total : 0, total, distribution };
}

/**
 * Daftar ulasan yang tampil, terbaru dulu. Ulasan milik pengguna yang sedang
 * login tidak ikut (sudah ditampilkan terpisah di bagian "Ulasan Anda").
 */
export async function getProductReviews(
  productId: string,
  options: { offset?: number; rating?: number | null } = {}
): Promise<ReviewPage> {
  const empty: ReviewPage = { reviews: [], total: 0, hasMore: false };
  if (!isSupabaseConfigured() || typeof productId !== 'string') return empty;

  const offset = Math.max(0, Math.floor(Number(options.offset) || 0));
  const rating = options.rating ? Math.floor(Number(options.rating)) : null;

  const supabase = await createClient();
  const current = await getCurrentUser();

  let query = supabase
    .from('product_reviews')
    .select(REVIEW_COLUMNS, { count: 'exact' })
    .eq('product_id', productId)
    .eq('is_hidden', false)
    .order('created_at', { ascending: false })
    .range(offset, offset + REVIEWS_PAGE_SIZE - 1);

  if (rating && rating >= 1 && rating <= 5) query = query.eq('rating', rating);
  if (current) query = query.neq('user_id', current.user.id);

  const { data, error, count } = await query;
  if (error) {
    if (!isMissingReviewSchema(error)) console.error('getProductReviews:', error.message);
    return empty;
  }

  const total = count ?? 0;
  return {
    reviews: (data ?? []) as ProductReview[],
    total,
    hasMore: offset + (data?.length ?? 0) < total,
  };
}

/** Ulasan milik pengguna yang sedang login untuk produk ini. */
export async function getMyReview(productId: string): Promise<MyReviewState> {
  const current = await getCurrentUser();
  if (!current) return { loggedIn: false, isAdmin: false, review: null, suggestedName: '' };

  const supabase = await createClient();
  const [{ data: mine, error }, { data: latest }] = await Promise.all([
    supabase
      .from('product_reviews')
      .select(REVIEW_COLUMNS)
      .eq('product_id', productId)
      .eq('user_id', current.user.id)
      .maybeSingle(),
    supabase
      .from('product_reviews')
      .select('reviewer_name')
      .eq('user_id', current.user.id)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  if (error && !isMissingReviewSchema(error)) console.error('getMyReview:', error.message);

  const metaName = current.user.user_metadata?.full_name ?? current.user.user_metadata?.name;

  return {
    loggedIn: true,
    isAdmin: current.isAdmin,
    review: (mine as ProductReview | null) ?? null,
    suggestedName: (latest?.reviewer_name as string | undefined) ?? (typeof metaName === 'string' ? metaName : ''),
  };
}

function revalidateProduct(slug?: string) {
  if (slug) revalidatePath(`/produk/${slug}`);
  revalidatePath('/');
  revalidatePath('/admin/ulasan');
}

async function getPublishedProductSlug(supabase: Awaited<ReturnType<typeof createClient>>, productId: string) {
  const { data } = await supabase
    .from('products')
    .select('slug')
    .eq('id', productId)
    .eq('is_published', true)
    .maybeSingle();
  return (data?.slug as string | undefined) ?? null;
}

/** Simpan (buat baru atau perbarui) ulasan milik pengguna yang login. */
export async function saveMyReview(input: ReviewInput): Promise<ActionResult<ProductReview>> {
  return runAction(async () => {
    const { supabase, user, isAdmin } = await requireUser();
    if (isAdmin) {
      throw new Error('Akun admin tidak bisa memberi ulasan. Balas ulasan pengunjung lewat Panel Admin → Ulasan.');
    }

    const parsed = reviewInputSchema.safeParse(input);
    if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? 'Data ulasan tidak valid');
    const { productId, rating, reviewerName, comment } = parsed.data;

    const slug = await getPublishedProductSlug(supabase, productId);
    if (!slug) throw new Error('Produk tidak ditemukan.');

    const values = { reviewer_name: reviewerName, rating, comment: comment || null };

    const { data: existing, error: findError } = await supabase
      .from('product_reviews')
      .select('id')
      .eq('product_id', productId)
      .eq('user_id', user.id)
      .maybeSingle();

    if (findError) {
      if (isMissingReviewSchema(findError)) throw new Error('Fitur ulasan belum diaktifkan oleh admin.');
      throw new Error('Gagal menyimpan ulasan. Silakan coba lagi.');
    }

    const query = existing
      ? supabase.from('product_reviews').update(values).eq('id', existing.id)
      : supabase.from('product_reviews').insert({ ...values, product_id: productId, user_id: user.id });

    const { data, error } = await query.select(REVIEW_COLUMNS).single();
    if (error || !data) {
      if (error?.code === '23505') throw new Error('Anda sudah memberi ulasan untuk produk ini. Muat ulang halaman.');
      console.error('saveMyReview:', error?.message);
      throw new Error('Gagal menyimpan ulasan. Silakan coba lagi.');
    }

    revalidateProduct(slug);
    return data as ProductReview;
  });
}

/** Hapus ulasan milik pengguna yang login. */
export async function deleteMyReview(productId: string): Promise<ActionResult> {
  return runAction(async () => {
    const { supabase, user } = await requireUser();
    const { error } = await supabase
      .from('product_reviews')
      .delete()
      .eq('product_id', productId)
      .eq('user_id', user.id);
    if (error) {
      console.error('deleteMyReview:', error.message);
      throw new Error('Gagal menghapus ulasan. Silakan coba lagi.');
    }
    const slug = await getPublishedProductSlug(supabase, productId);
    revalidateProduct(slug ?? undefined);
    return undefined;
  });
}
