'use client';

import { useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Eye, EyeOff, MessageSquareReply, Search, ShieldCheck, Trash2 } from 'lucide-react';
import { deleteReview, replyToReview, setReviewHidden, type AdminReview } from '@/lib/actions/admin-reviews';
import { REVIEW_REPLY_MAX } from '@/lib/reviews';
import { Stars } from '@/components/reviews/Stars';
import { Button } from '@/components/ui/Button';
import { Textarea } from '@/components/ui/Textarea';
import { Badge } from '@/components/ui/Badge';
import { Alert } from '@/components/ui/Alert';
import { formatRelativeTime } from '@/lib/utils';

export function AdminReviewSearch({ initialQuery }: { initialQuery: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [q, setQ] = useState(initialQuery);

  return (
    <form
      role="search"
      className="relative w-full sm:w-64"
      onSubmit={(e) => {
        e.preventDefault();
        const params = new URLSearchParams(searchParams.toString());
        if (q.trim()) params.set('q', q.trim());
        else params.delete('q');
        params.delete('halaman');
        const query = params.toString();
        router.push(query ? `/admin/ulasan?${query}` : '/admin/ulasan');
      }}
    >
      <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" aria-hidden="true" />
      <input
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Cari nama produk…"
        aria-label="Cari ulasan berdasarkan nama produk"
        className="w-full rounded-lg border border-zinc-300 bg-white py-2 pl-9 pr-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 dark:border-zinc-600 dark:bg-zinc-800"
      />
    </form>
  );
}

export function AdminReviewItem({ review }: { review: AdminReview }) {
  const router = useRouter();
  const [replying, setReplying] = useState(false);
  const [reply, setReply] = useState(review.admin_reply ?? '');
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const run = (action: () => Promise<{ success: boolean; error?: string }>, after?: () => void) => {
    setError(null);
    startTransition(async () => {
      const res = await action();
      if (!res.success) {
        setError(res.error ?? 'Terjadi kesalahan');
        return;
      }
      after?.();
      router.refresh();
    });
  };

  return (
    <article className={review.is_hidden ? 'opacity-70' : undefined}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          {review.product ? (
            <Link
              href={`/produk/${review.product.slug}#ulasan`}
              target="_blank"
              className="text-sm font-medium text-emerald-700 hover:underline dark:text-emerald-400"
            >
              {review.product.name}
            </Link>
          ) : (
            <span className="text-sm text-zinc-500">(produk dihapus)</span>
          )}
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <Stars value={review.rating} size="sm" />
            <span className="font-medium text-zinc-900 dark:text-white">{review.reviewer_name}</span>
            <span className="text-xs text-zinc-500">{formatRelativeTime(review.created_at)}</span>
            {review.is_hidden && <Badge variant="warning">Disembunyikan</Badge>}
            {!review.admin_reply && !review.is_hidden && <Badge variant="info">Belum dibalas</Badge>}
          </div>
        </div>
      </div>

      {review.comment ? (
        <p className="mt-2 whitespace-pre-line break-words text-zinc-700 dark:text-zinc-300">{review.comment}</p>
      ) : (
        <p className="mt-2 text-sm italic text-zinc-400">(hanya bintang, tanpa teks)</p>
      )}

      {review.admin_reply && !replying && (
        <div className="mt-3 rounded-lg border-l-4 border-emerald-500 bg-emerald-50 px-3 py-2 dark:bg-emerald-900/20">
          <p className="flex items-center gap-1 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" /> Balasan Anda
          </p>
          <p className="mt-1 whitespace-pre-line break-words text-sm text-emerald-900 dark:text-emerald-100">
            {review.admin_reply}
          </p>
        </div>
      )}

      {error && (
        <div className="mt-3">
          <Alert variant="error" onClose={() => setError(null)}>{error}</Alert>
        </div>
      )}

      {replying ? (
        <form
          className="mt-3 space-y-2"
          onSubmit={(e) => {
            e.preventDefault();
            run(() => replyToReview(review.id, reply), () => setReplying(false));
          }}
        >
          <Textarea
            id={`reply-${review.id}`}
            aria-label="Balasan admin"
            value={reply}
            onChange={(e) => setReply(e.target.value)}
            placeholder="Tulis balasan yang akan tampil di bawah ulasan ini…"
            rows={3}
            maxLength={REVIEW_REPLY_MAX}
            disabled={isPending}
            autoFocus
          />
          <div className="flex flex-wrap gap-2">
            <Button type="submit" size="sm" loading={isPending} disabled={!reply.trim()}>
              Simpan balasan
            </Button>
            <Button size="sm" variant="outline" onClick={() => { setReplying(false); setReply(review.admin_reply ?? ''); }} disabled={isPending}>
              Batal
            </Button>
            {review.admin_reply && (
              <Button
                size="sm"
                variant="ghost"
                className="text-red-600"
                disabled={isPending}
                onClick={() => run(() => replyToReview(review.id, ''), () => { setReplying(false); setReply(''); })}
              >
                Hapus balasan
              </Button>
            )}
          </div>
        </form>
      ) : (
        <div className="mt-3 flex flex-wrap gap-2">
          <Button size="sm" variant="outline" onClick={() => setReplying(true)} disabled={isPending}>
            <MessageSquareReply className="h-4 w-4" aria-hidden="true" />
            {review.admin_reply ? 'Edit balasan' : 'Balas'}
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={isPending}
            onClick={() => run(() => setReviewHidden(review.id, !review.is_hidden))}
          >
            {review.is_hidden ? (
              <>
                <Eye className="h-4 w-4" aria-hidden="true" /> Tampilkan
              </>
            ) : (
              <>
                <EyeOff className="h-4 w-4" aria-hidden="true" /> Sembunyikan
              </>
            )}
          </Button>
          <Button
            size="sm"
            variant="ghost"
            className="text-red-600 hover:text-red-700"
            disabled={isPending}
            onClick={() => {
              if (window.confirm(`Hapus ulasan dari "${review.reviewer_name}"? Tindakan ini tidak bisa dibatalkan.`)) {
                run(() => deleteReview(review.id));
              }
            }}
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" /> Hapus
          </Button>
        </div>
      )}
    </article>
  );
}
