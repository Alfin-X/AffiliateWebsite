// Aturan & helper ulasan yang dipakai di browser maupun server.
import { z } from 'zod';

export const REVIEW_NAME_MIN = 2;
export const REVIEW_NAME_MAX = 50;
export const REVIEW_COMMENT_MIN = 10;
export const REVIEW_COMMENT_MAX = 1000;
export const REVIEW_REPLY_MAX = 1000;
export const REVIEWS_PAGE_SIZE = 5;

export const reviewInputSchema = z.object({
  productId: z.string().regex(/^[0-9a-f-]{36}$/i, 'Produk tidak valid'),
  rating: z
    .number({ message: 'Pilih jumlah bintang (1–5)' })
    .int('Pilih jumlah bintang (1–5)')
    .min(1, 'Pilih jumlah bintang (1–5)')
    .max(5, 'Pilih jumlah bintang (1–5)'),
  reviewerName: z
    .string()
    .trim()
    .min(REVIEW_NAME_MIN, `Nama minimal ${REVIEW_NAME_MIN} karakter`)
    .max(REVIEW_NAME_MAX, `Nama maksimal ${REVIEW_NAME_MAX} karakter`),
  comment: z
    .string()
    .trim()
    .max(REVIEW_COMMENT_MAX, `Ulasan maksimal ${REVIEW_COMMENT_MAX} karakter`)
    .refine((v) => v.length === 0 || v.length >= REVIEW_COMMENT_MIN, {
      message: `Ulasan minimal ${REVIEW_COMMENT_MIN} karakter, atau kosongkan saja`,
    }),
});

export type ReviewInput = z.infer<typeof reviewInputSchema>;

export const RATING_LABELS: Record<number, string> = {
  1: 'Sangat buruk',
  2: 'Buruk',
  3: 'Cukup',
  4: 'Bagus',
  5: 'Sangat bagus',
};

/** rating_avg dari database bisa berupa string ("4.50") → angka */
export function toRating(value: number | string | null | undefined): number {
  const n = typeof value === 'string' ? parseFloat(value) : value ?? 0;
  return Number.isFinite(n) ? Math.min(5, Math.max(0, n)) : 0;
}

/** 4.5 → "4,5"; 4 → "4,0" */
export function formatRating(value: number): string {
  return value.toLocaleString('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

/** Kode error Postgres/PostgREST saat tabel/kolom ulasan belum dibuat */
export function isMissingReviewSchema(error: { code?: string } | null | undefined): boolean {
  return ['42P01', 'PGRST205', '42703', 'PGRST204'].includes(error?.code ?? '');
}
