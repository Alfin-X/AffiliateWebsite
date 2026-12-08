'use server';

import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/auth/session';
import { runAction, type ActionResult } from '@/lib/actions/result';
import { REVIEW_REPLY_MAX, isMissingReviewSchema } from '@/lib/reviews';
import type { ProductReview } from '@/types/database';

export type AdminReviewFilter = 'semua' | 'belum-dibalas' | 'disembunyikan';

export interface AdminReview extends ProductReview {
  product: { id: string; name: string; slug: string } | null;
}

export interface AdminReviewList {
  tableMissing: boolean;
  reviews: AdminReview[];
  total: number;
  page: number;
  totalPages: number;
  counts: { semua: number; belumDibalas: number; disembunyikan: number };
}

const PAGE_SIZE = 20;

export async function getAdminReviews(params: {
  filter?: AdminReviewFilter;
  rating?: number | null;
  q?: string;
  page?: number;
}): Promise<AdminReviewList> {
  const { supabase } = await requireAdmin();
  const page = Math.max(1, Math.floor(params.page || 1));
  const from = (page - 1) * PAGE_SIZE;

  let productIds: string[] | null = null;
  const q = params.q?.trim();
  if (q) {
    const { data } = await supabase.from('products').select('id').ilike('name', `%${q}%`).limit(500);
    productIds = (data ?? []).map((p) => p.id as string);
  }

  let query = supabase
    .from('product_reviews')
    .select(
      'id, product_id, reviewer_name, rating, comment, is_hidden, admin_reply, admin_replied_at, created_at, updated_at, product:products(id, name, slug)',
      { count: 'exact' }
    )
    .order('created_at', { ascending: false })
    .range(from, from + PAGE_SIZE - 1);

  if (params.filter === 'belum-dibalas') query = query.is('admin_reply', null).eq('is_hidden', false);
  if (params.filter === 'disembunyikan') query = query.eq('is_hidden', true);
  if (params.rating && params.rating >= 1 && params.rating <= 5) query = query.eq('rating', params.rating);
  if (productIds) query = query.in('product_id', productIds.length ? productIds : ['00000000-0000-0000-0000-000000000000']);

  const countAll = () => supabase.from('product_reviews').select('id', { count: 'exact', head: true });

  const [{ data, error, count }, all, unreplied, hidden] = await Promise.all([
    query,
    countAll(),
    countAll().is('admin_reply', null).eq('is_hidden', false),
    countAll().eq('is_hidden', true),
  ]);

  if (error) {
    if (!isMissingReviewSchema(error)) console.error('getAdminReviews:', error.message);
    return {
      tableMissing: isMissingReviewSchema(error),
      reviews: [],
      total: 0,
      page,
      totalPages: 0,
      counts: { semua: 0, belumDibalas: 0, disembunyikan: 0 },
    };
  }

  const reviews = (data ?? []).map((row) => {
    const product = Array.isArray(row.product) ? row.product[0] : row.product;
    return { ...row, product: product ?? null } as AdminReview;
  });

  const total = count ?? 0;
  return {
    tableMissing: false,
    reviews,
    total,
    page,
    totalPages: Math.ceil(total / PAGE_SIZE),
    counts: {
      semua: all.count ?? 0,
      belumDibalas: unreplied.count ?? 0,
      disembunyikan: hidden.count ?? 0,
    },
  };
}

function revalidateReviews(slug?: string | null) {
  revalidatePath('/admin/ulasan');
  revalidatePath('/');
  if (slug) revalidatePath(`/produk/${slug}`);
}

async function updateReview(id: string, values: Record<string, unknown>) {
  const { supabase } = await requireAdmin();
  const { data, error } = await supabase
    .from('product_reviews')
    .update(values)
    .eq('id', id)
    .select('id, product:products(slug)')
    .single();
  if (error || !data) {
    console.error('updateReview:', error?.message);
    throw new Error('Gagal memperbarui ulasan. Silakan coba lagi.');
  }
  const product = Array.isArray(data.product) ? data.product[0] : data.product;
  revalidateReviews((product as { slug?: string } | null)?.slug);
}

export async function replyToReview(id: string, reply: string): Promise<ActionResult> {
  return runAction(async () => {
    const text = (reply ?? '').trim();
    if (text.length > REVIEW_REPLY_MAX) throw new Error(`Balasan maksimal ${REVIEW_REPLY_MAX} karakter`);
    await updateReview(id, { admin_reply: text || null });
    return undefined;
  });
}

export async function setReviewHidden(id: string, hidden: boolean): Promise<ActionResult> {
  return runAction(async () => {
    await updateReview(id, { is_hidden: Boolean(hidden) });
    return undefined;
  });
}

export async function deleteReview(id: string): Promise<ActionResult> {
  return runAction(async () => {
    const { supabase } = await requireAdmin();
    const { data, error } = await supabase
      .from('product_reviews')
      .delete()
      .eq('id', id)
      .select('id, product:products(slug)');
    if (error) {
      console.error('deleteReview:', error.message);
      throw new Error('Gagal menghapus ulasan. Silakan coba lagi.');
    }
    const row = data?.[0];
    const product = row ? (Array.isArray(row.product) ? row.product[0] : row.product) : null;
    revalidateReviews((product as { slug?: string } | null)?.slug);
    return undefined;
  });
}
