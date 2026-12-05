'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, Send, Trash2 } from 'lucide-react';
import { createNotification, deleteNotification } from '@/lib/actions/admin';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { Label } from '@/components/ui/Label';
import { Alert } from '@/components/ui/Alert';

export function NotificationComposer() {
  const router = useRouter();
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [link, setLink] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSent(false);

    if (!title.trim()) {
      setError('Judul wajib diisi');
      return;
    }

    startTransition(async () => {
      const result = await createNotification({ title, message, link });
      if (!result.success) {
        setError(result.error);
        return;
      }
      setTitle('');
      setMessage('');
      setLink('');
      setSent(true);
      router.refresh();
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {error && <Alert variant="error" onClose={() => setError(null)}>{error}</Alert>}
      {sent && <Alert variant="success" onClose={() => setSent(false)}>Pengumuman terkirim ke semua pengunjung yang login.</Alert>}

      <div>
        <Label htmlFor="notif-title">Judul *</Label>
        <Input
          id="notif-title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Contoh: Promo 12.12 sudah dimulai!"
          maxLength={120}
          disabled={isPending}
        />
      </div>

      <div>
        <Label htmlFor="notif-message">Isi Pesan</Label>
        <Textarea
          id="notif-message"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Opsional, maksimal 500 karakter"
          rows={3}
          maxLength={500}
          disabled={isPending}
        />
        <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">{message.length}/500 karakter</p>
      </div>

      <div>
        <Label htmlFor="notif-link">Link (opsional)</Label>
        <Input
          id="notif-link"
          value={link}
          onChange={(e) => setLink(e.target.value)}
          placeholder="/produk/nama-produk atau https://shopee.co.id/..."
          maxLength={500}
          disabled={isPending}
        />
        <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
          Pengunjung diarahkan ke link ini saat mengklik notifikasi.
        </p>
      </div>

      <div className="flex justify-end">
        <Button type="submit" disabled={isPending}>
          {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          Kirim Pengumuman
        </Button>
      </div>
    </form>
  );
}

export function DeleteNotificationButton({ id, title }: { id: string; title: string }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const handleDelete = () => {
    if (!confirm(`Hapus notifikasi "${title}"? Pengunjung tidak akan melihatnya lagi.`)) return;
    startTransition(async () => {
      const result = await deleteNotification(id);
      if (!result.success) {
        alert(result.error);
        return;
      }
      router.refresh();
    });
  };

  return (
    <Button
      variant="ghost"
      size="icon"
      className="shrink-0 text-zinc-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20"
      onClick={handleDelete}
      disabled={isPending}
      aria-label={`Hapus notifikasi: ${title}`}
    >
      {isPending ? <Loader2 className="h-5 w-5 animate-spin" /> : <Trash2 className="h-5 w-5" />}
    </Button>
  );
}
