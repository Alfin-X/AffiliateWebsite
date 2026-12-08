'use client';

import { useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { EyeOff, MessageSquareReply, Pencil, ShieldCheck, Star, Trash2 } from 'lucide-react';
import {
  deleteMyReview,
  getProductReviews,
  saveMyReview,
  type MyReviewState,
  type ReviewPage,
  type ReviewSummary,
} from '@/lib/actions/reviews';
import {
  REVIEW_COMMENT_MAX,
  REVIEW_COMMENT_MIN,
  REVIEW_NAME_MAX,
  formatRating,
  reviewInputSchema,
} from '@/lib/reviews';
import type { ProductReview } from '@/types/database';
import { Stars } from '@/components/reviews/Stars';
import { StarInput } from '@/components/reviews/StarInput';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { Label } from '@/components/ui/Label';
import { Alert } from '@/components/ui/Alert';
import { cn, formatRelativeTime } from '@/lib/utils';

interface ProductReviewsClientProps {
  productId: string;
  productSlug: string;
  summary: ReviewSummary;
  initialPage: ReviewPage;
  me: MyReviewState;
}

export function ProductReviewsClient({ productId, productSlug, summary, initialPage, me }: ProductReviewsClientProps) {
  const [filter, setFilter] = useState<number | null>(null);
  const [page, setPage] = useState<ReviewPage>(initialPage);
  const [loading, setLoading] = useState(false);
  // Data dari server bisa berubah setelah router.refresh(); sinkronkan bila belum difilter
  const [lastInitial, setLastInitial] = useState(initialPage);
  if (initialPage !== lastInitial) {
    setLastInitial(initialPage);
    if (filter === null) setPage(initialPage);
  }

  const loadReviews = async (rating: number | null, offset: number) => {
    setLoading(true);
    try {
      const next = await getProductReviews(productId, { rating, offset });
      setPage((prev) =>
        offset === 0 ? next : { ...next, reviews: [...prev.reviews, ...next.reviews] }
      );
    } finally {
      setLoading(false);
    }
  };

  const toggleFilter = (rating: number) => {
    const next = filter === rating ? null : rating;
    setFilter(next);
    void loadReviews(next, 0);
  };

  return (
    <div className="grid gap-8 lg:grid-cols-3">
      {/* Ringkasan + form */}
      <div className="space-y-6 lg:col-span-1">
        <SummaryCard summary={summary} filter={filter} onFilter={toggleFilter} />
        <MyReviewPanel productId={productId} productSlug={productSlug} me={me} />
      </div>

      {/* Daftar ulasan */}
      <div className="lg:col-span-2">
        {filter !== null && (
          <div className="mb-4 flex items-center gap-2 text-sm text-zinc-600 dark:text-zinc-400">
            <span>
              Menampilkan ulasan bintang <strong>{filter}</strong>
            </span>
            <button
              type="button"
              onClick={() => toggleFilter(filter)}
              className="text-emerald-700 dark:text-emerald-400 hover:underline"
            >
              Tampilkan semua
            </button>
          </div>
        )}

        {page.reviews.length === 0 ? (
          <div className="rounded-xl border border-dashed border-zinc-300 dark:border-zinc-700 p-8 text-center">
            <Star className="mx-auto h-10 w-10 text-zinc-300 dark:text-zinc-600" aria-hidden="true" />
            <p className="mt-3 font-medium text-zinc-900 dark:text-white">
              {filter !== null
                ? `Belum ada ulasan bintang ${filter}.`
                : me.review
                  ? 'Belum ada ulasan dari pengunjung lain.'
                  : 'Belum ada ulasan.'}
            </p>
            {filter === null && !me.review && !me.isAdmin && (
              <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">Jadilah yang pertama memberi ulasan!</p>
            )}
          </div>
        ) : (
          <ul className="divide-y divide-zinc-200 dark:divide-zinc-800" aria-busy={loading}>
            {page.reviews.map((review) => (
              <li key={review.id} className="py-5 first:pt-0">
                <ReviewItem review={review} />
              </li>
            ))}
          </ul>
        )}

        {page.hasMore && (
          <div className="mt-4 text-center">
            <Button
              variant="outline"
              loading={loading}
              onClick={() => void loadReviews(filter, page.reviews.length)}
            >
              Tampilkan lebih banyak ulasan
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

// ============================================
// Ringkasan bintang
// ============================================

function SummaryCard({
  summary,
  filter,
  onFilter,
}: {
  summary: ReviewSummary;
  filter: number | null;
  onFilter: (rating: number) => void;
}) {
  return (
    <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5">
      <div className="flex items-center gap-4">
        <p className="text-5xl font-bold text-zinc-900 dark:text-white">
          {summary.total ? formatRating(summary.average) : '–'}
        </p>
        <div>
          <Stars value={summary.average} size="md" />
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            {summary.total ? `${summary.total} ulasan` : 'Belum ada ulasan'}
          </p>
        </div>
      </div>

      <div className="mt-4 space-y-1.5" role="group" aria-label="Saring ulasan berdasarkan bintang">
        {[5, 4, 3, 2, 1].map((star) => {
          const count = summary.distribution[star as 1 | 2 | 3 | 4 | 5];
          const percent = summary.total ? Math.round((count / summary.total) * 100) : 0;
          const active = filter === star;
          return (
            <button
              key={star}
              type="button"
              onClick={() => onFilter(star)}
              disabled={summary.total === 0}
              aria-pressed={active}
              aria-label={`${star} bintang: ${count} ulasan. Klik untuk menyaring.`}
              className={cn(
                'flex w-full items-center gap-2 rounded-md px-1.5 py-1 text-sm transition-colors',
                'focus:outline-none focus:ring-2 focus:ring-emerald-500 disabled:cursor-default',
                active ? 'bg-amber-50 dark:bg-amber-900/20' : 'enabled:hover:bg-zinc-50 dark:enabled:hover:bg-zinc-800'
              )}
            >
              <span className="flex w-7 items-center gap-0.5 text-zinc-700 dark:text-zinc-300">
                {star}
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" aria-hidden="true" />
              </span>
              <span className="h-2 flex-1 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-700">
                <span className="block h-full rounded-full bg-amber-400" style={{ width: `${percent}%` }} />
              </span>
              <span className="w-8 text-right text-zinc-500 dark:text-zinc-400">{count}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ============================================
// Satu ulasan
// ============================================

function ReviewItem({ review, mine }: { review: ProductReview; mine?: boolean }) {
  const edited = new Date(review.updated_at).getTime() - new Date(review.created_at).getTime() > 60_000;
  return (
    <article>
      <div className="flex items-start gap-3">
        <span
          className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-emerald-100 text-sm font-semibold text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300"
          aria-hidden="true"
        >
          {review.reviewer_name.trim().charAt(0).toUpperCase()}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <p className="font-medium text-zinc-900 dark:text-white break-words">
              {review.reviewer_name}
              {mine && <span className="ml-1 text-xs font-normal text-zinc-500">(Anda)</span>}
            </p>
            <span className="text-xs text-zinc-500 dark:text-zinc-400">
              <time dateTime={review.created_at}>{formatRelativeTime(review.created_at)}</time>
              {edited && ' · diedit'}
            </span>
          </div>
          <Stars value={review.rating} size="sm" className="mt-1" />
          {review.comment && (
            <p className="mt-2 whitespace-pre-line break-words text-zinc-700 dark:text-zinc-300">{review.comment}</p>
          )}

          {review.admin_reply && (
            <div className="mt-3 rounded-lg border-l-4 border-emerald-500 bg-emerald-50 px-3 py-2 dark:bg-emerald-900/20">
              <p className="flex items-center gap-1 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" /> Balasan Admin
                {review.admin_replied_at && (
                  <span className="font-normal text-emerald-700/80 dark:text-emerald-400/80">
                    · {formatRelativeTime(review.admin_replied_at)}
                  </span>
                )}
              </p>
              <p className="mt-1 whitespace-pre-line break-words text-sm text-emerald-900 dark:text-emerald-100">
                {review.admin_reply}
              </p>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}

// ============================================
// Ulasan saya (form / tampilan)
// ============================================

function MyReviewPanel({ productId, productSlug, me }: { productId: string; productSlug: string; me: MyReviewState }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  // Hasil simpan/hapus terakhir, dipakai sampai data server (router.refresh) datang
  const [override, setOverride] = useState<{ review: ProductReview | null; base: ProductReview | null } | null>(null);
  const review = override && override.base === me.review ? override.review : me.review;
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const panelClass = 'rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5';

  if (!me.loggedIn) {
    const next = encodeURIComponent(`/produk/${productSlug}`);
    return (
      <div className={panelClass}>
        <h3 className="font-semibold text-zinc-900 dark:text-white">Pernah pakai produk ini?</h3>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
          Bagikan pengalamanmu untuk membantu pembeli lain.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link
            href={`/masuk?next=${next}`}
            className="inline-flex items-center justify-center rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2"
          >
            Masuk untuk memberi ulasan
          </Link>
          <Link
            href={`/daftar?next=${next}`}
            className="inline-flex items-center justify-center rounded-lg border border-zinc-300 px-4 py-2 text-sm font-medium hover:bg-zinc-100 dark:border-zinc-600 dark:hover:bg-zinc-800"
          >
            Daftar gratis
          </Link>
        </div>
      </div>
    );
  }

  if (me.isAdmin) {
    return (
      <div className={panelClass}>
        <p className="flex items-start gap-2 text-sm text-zinc-600 dark:text-zinc-400">
          <ShieldCheck className="mt-0.5 h-4 w-4 flex-shrink-0 text-emerald-600" aria-hidden="true" />
          <span>
            Anda login sebagai admin. Admin tidak bisa memberi ulasan, tetapi bisa membalas dan mengelola ulasan di{' '}
            <Link href="/admin/ulasan" className="font-medium text-emerald-700 hover:underline dark:text-emerald-400">
              Panel Admin → Ulasan
            </Link>
            .
          </span>
        </p>
      </div>
    );
  }

  const handleDelete = () => {
    if (!window.confirm('Hapus ulasan Anda untuk produk ini?')) return;
    setError(null);
    startTransition(async () => {
      const res = await deleteMyReview(productId);
      if (!res.success) {
        setError(res.error);
        return;
      }
      setMessage('Ulasan Anda sudah dihapus.');
      setOverride({ review: null, base: me.review });
      setEditing(false);
      router.refresh();
    });
  };

  if (review && !editing) {
    return (
      <div className={panelClass}>
        <h3 className="mb-3 font-semibold text-zinc-900 dark:text-white">Ulasan Anda</h3>
        {message && <Alert variant="success" onClose={() => setMessage(null)} className="mb-3">{message}</Alert>}
        {error && <Alert variant="error" onClose={() => setError(null)} className="mb-3">{error}</Alert>}
        {review.is_hidden && (
          <p className="mb-3 flex items-start gap-2 rounded-lg bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-900/20 dark:text-amber-300">
            <EyeOff className="mt-0.5 h-4 w-4 flex-shrink-0" aria-hidden="true" />
            Ulasan ini disembunyikan oleh admin, jadi tidak terlihat oleh pengunjung lain.
          </p>
        )}
        <ReviewItem review={review} mine />
        <div className="mt-4 flex gap-2">
          <Button variant="outline" size="sm" onClick={() => { setMessage(null); setEditing(true); }} disabled={isPending}>
            <Pencil className="h-4 w-4" aria-hidden="true" /> Edit
          </Button>
          <Button variant="ghost" size="sm" onClick={handleDelete} loading={isPending} className="text-red-600 hover:text-red-700">
            <Trash2 className="h-4 w-4" aria-hidden="true" /> Hapus
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className={panelClass}>
      {message && <Alert variant="success" onClose={() => setMessage(null)} className="mb-3">{message}</Alert>}
      <ReviewForm
        productId={productId}
        initial={review}
        suggestedName={me.suggestedName}
        onCancel={review ? () => setEditing(false) : undefined}
        onSaved={(saved, isNew) => {
          setOverride({ review: saved, base: me.review });
          setEditing(false);
          setMessage(isNew ? 'Terima kasih! Ulasan Anda sudah tampil.' : 'Ulasan Anda sudah diperbarui.');
          router.refresh();
        }}
      />
    </div>
  );
}

function ReviewForm({
  productId,
  initial,
  suggestedName,
  onCancel,
  onSaved,
}: {
  productId: string;
  initial: ProductReview | null;
  suggestedName: string;
  onCancel?: () => void;
  onSaved: (review: ProductReview, isNew: boolean) => void;
}) {
  const [rating, setRating] = useState(initial?.rating ?? 0);
  const [name, setName] = useState(initial?.reviewer_name ?? suggestedName);
  const [comment, setComment] = useState(initial?.comment ?? '');
  const [errors, setErrors] = useState<Partial<Record<'rating' | 'reviewerName' | 'comment' | 'form', string>>>({});
  const [isPending, startTransition] = useTransition();

  const commentLength = comment.trim().length;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const input = { productId, rating, reviewerName: name, comment };
    const parsed = reviewInputSchema.safeParse(input);
    if (!parsed.success) {
      const next: typeof errors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof typeof errors;
        if (!next[key]) next[key] = issue.message;
      }
      setErrors(next);
      return;
    }
    setErrors({});
    startTransition(async () => {
      const res = await saveMyReview(parsed.data);
      if (!res.success) {
        setErrors({ form: res.error });
        return;
      }
      onSaved(res.data, !initial);
    });
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <h3 className="font-semibold text-zinc-900 dark:text-white">{initial ? 'Edit ulasan Anda' : 'Tulis ulasan'}</h3>
      {errors.form && <Alert variant="error" onClose={() => setErrors({})}>{errors.form}</Alert>}

      <fieldset>
        <legend className="mb-1 block text-sm font-medium text-zinc-700 dark:text-zinc-300">Rating Anda *</legend>
        <StarInput
          value={rating}
          onChange={(v) => { setRating(v); setErrors((p) => ({ ...p, rating: undefined })); }}
          disabled={isPending}
          invalid={Boolean(errors.rating)}
          name={`rating-${productId}`}
        />
        {errors.rating && <p className="mt-1 text-sm text-red-600 dark:text-red-400" role="alert">{errors.rating}</p>}
      </fieldset>

      <div>
        <Label htmlFor="review-name">Nama yang ditampilkan *</Label>
        <Input
          id="review-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Contoh: Budi S."
          maxLength={REVIEW_NAME_MAX}
          autoComplete="nickname"
          disabled={isPending}
          error={errors.reviewerName}
        />
        <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">Email Anda tidak akan ditampilkan.</p>
      </div>

      <div>
        <Label htmlFor="review-comment">Ceritakan pengalaman Anda (opsional)</Label>
        <Textarea
          id="review-comment"
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="Bagaimana kualitasnya? Sesuai deskripsi? Apa kelebihan dan kekurangannya?"
          rows={4}
          maxLength={REVIEW_COMMENT_MAX}
          disabled={isPending}
          error={errors.comment}
        />
        <p
          className={cn(
            'mt-1 text-right text-xs',
            commentLength > 0 && commentLength < REVIEW_COMMENT_MIN ? 'text-amber-600' : 'text-zinc-500 dark:text-zinc-400'
          )}
        >
          {commentLength > 0 && commentLength < REVIEW_COMMENT_MIN
            ? `Minimal ${REVIEW_COMMENT_MIN} karakter (${commentLength}/${REVIEW_COMMENT_MIN})`
            : `${commentLength}/${REVIEW_COMMENT_MAX}`}
        </p>
      </div>

      <div className="flex gap-2">
        <Button type="submit" loading={isPending} className="flex-1">
          <MessageSquareReply className="h-4 w-4" aria-hidden="true" />
          {initial ? 'Simpan perubahan' : 'Kirim ulasan'}
        </Button>
        {onCancel && (
          <Button variant="outline" onClick={onCancel} disabled={isPending}>
            Batal
          </Button>
        )}
      </div>
    </form>
  );
}
