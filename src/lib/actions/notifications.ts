'use server';

import { getCurrentUser } from '@/lib/auth/session';
import { createClient } from '@/lib/supabase/server';

export interface UserNotification {
  id: string;
  title: string;
  message: string | null;
  link: string | null;
  created_at: string;
  unread: boolean;
}

export interface NotificationFeed {
  items: UserNotification[];
  unreadCount: number;
}

const EMPTY_FEED: NotificationFeed = { items: [], unreadCount: 0 };
const FEED_LIMIT = 20;

type NotificationRow = {
  id: string;
  title: string;
  message: string | null;
  link: string | null;
  product_id: string | null;
  created_at: string;
  product: { slug: string } | { slug: string }[] | null;
};

/** Notifikasi terbaru untuk pengguna yang sedang login. */
export async function getMyNotifications(): Promise<NotificationFeed> {
  const current = await getCurrentUser();
  if (!current) return EMPTY_FEED;

  const supabase = await createClient();

  const [{ data: rows, error }, { data: state }] = await Promise.all([
    supabase
      .from('notifications')
      .select('id, title, message, link, product_id, created_at, product:products(slug)')
      .order('created_at', { ascending: false })
      .limit(FEED_LIMIT),
    supabase
      .from('user_notification_state')
      .select('last_read_at')
      .eq('user_id', current.user.id)
      .maybeSingle(),
  ]);

  if (error) {
    // Tabel belum dibuat (migrasi 005 belum dijalankan) → anggap kosong
    if (error.code !== '42P01' && error.code !== 'PGRST205') {
      console.error('getMyNotifications:', error.message);
    }
    return EMPTY_FEED;
  }

  // Pengguna yang belum pernah membuka lonceng: hitung sejak akun dibuat
  const lastRead = new Date(state?.last_read_at ?? current.user.created_at).getTime();

  const items: UserNotification[] = [];
  for (const row of (rows || []) as NotificationRow[]) {
    let link = row.link;
    if (row.product_id) {
      const product = Array.isArray(row.product) ? row.product[0] : row.product;
      // Produk sudah tidak terbit/dihapus → sembunyikan notifikasinya
      if (!product && !current.isAdmin) continue;
      // Pakai slug terbaru (kalau slug produk diubah, link tetap benar)
      if (product) link = `/produk/${product.slug}`;
    }
    items.push({
      id: row.id,
      title: row.title,
      message: row.message,
      link,
      created_at: row.created_at,
      unread: new Date(row.created_at).getTime() > lastRead,
    });
  }

  return { items, unreadCount: items.filter((n) => n.unread).length };
}

/** Tandai semua notifikasi sudah dibaca. */
export async function markNotificationsRead(): Promise<void> {
  const current = await getCurrentUser();
  if (!current) return;

  const supabase = await createClient();
  const { error } = await supabase
    .from('user_notification_state')
    .upsert({ user_id: current.user.id, last_read_at: new Date().toISOString() });

  if (error && error.code !== '42P01' && error.code !== 'PGRST205') {
    console.error('markNotificationsRead:', error.message);
  }
}
