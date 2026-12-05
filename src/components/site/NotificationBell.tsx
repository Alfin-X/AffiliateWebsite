'use client';

import { useCallback, useRef, useState } from 'react';
import Link from 'next/link';
import { Bell, Loader2 } from 'lucide-react';
import { cn, formatRelativeTime } from '@/lib/utils';
import { getMyNotifications, markNotificationsRead, type NotificationFeed } from '@/lib/actions/notifications';
import { useDismissable } from '@/lib/hooks/useDismissable';

interface NotificationBellProps {
  initialFeed: NotificationFeed;
}

export function NotificationBell({ initialFeed }: NotificationBellProps) {
  const [open, setOpen] = useState(false);
  const [feed, setFeed] = useState(initialFeed);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismissable(open, ref, close);

  const handleToggle = async () => {
    if (open) {
      setOpen(false);
      return;
    }
    setOpen(true);
    setIsRefreshing(true);
    try {
      // Ambil yang terbaru, lalu tandai sudah dibaca.
      // Item tetap ditandai "baru" selama popup ini terbuka.
      const latest = await getMyNotifications();
      setFeed(latest);
      if (latest.unreadCount > 0) {
        await markNotificationsRead();
      }
    } catch {
      // Biarkan daftar lama tampil kalau gagal memuat
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleItemClick = () => {
    setOpen(false);
    setFeed((f) => ({ items: f.items.map((n) => ({ ...n, unread: false })), unreadCount: 0 }));
  };

  const unread = open ? 0 : feed.unreadCount;

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={handleToggle}
        className="relative rounded-lg p-2 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={unread > 0 ? `Notifikasi, ${unread} belum dibaca` : 'Notifikasi'}
      >
        <Bell className="h-5 w-5" aria-hidden="true" />
        {unread > 0 && (
          <span className="absolute -top-0.5 -right-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-[11px] font-bold text-white">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Notifikasi"
          className="absolute right-0 mt-2 w-[min(22rem,calc(100vw-2rem))] rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 shadow-lg z-50 overflow-hidden"
        >
          <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-200 dark:border-zinc-700">
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-white">Notifikasi</h2>
            {isRefreshing && <Loader2 className="h-4 w-4 animate-spin text-zinc-400" aria-label="Memuat" />}
          </div>

          {feed.items.length === 0 ? (
            <div className="px-4 py-10 text-center">
              <Bell className="mx-auto h-8 w-8 text-zinc-300 dark:text-zinc-600" aria-hidden="true" />
              <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">Belum ada notifikasi</p>
              <p className="mt-1 text-xs text-zinc-400 dark:text-zinc-500">
                Pengumuman dan produk baru akan muncul di sini.
              </p>
            </div>
          ) : (
            <ul className="max-h-[60vh] overflow-y-auto divide-y divide-zinc-100 dark:divide-zinc-800">
              {feed.items.map((n) => {
                const content = (
                  <>
                    <div className="flex items-start gap-2">
                      {n.unread && (
                        <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-emerald-500" aria-label="Baru" />
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-zinc-900 dark:text-white">{n.title}</p>
                        {n.message && (
                          <p className="mt-0.5 text-sm text-zinc-600 dark:text-zinc-400 line-clamp-3 whitespace-pre-line">
                            {n.message}
                          </p>
                        )}
                        <p className="mt-1 text-xs text-zinc-400 dark:text-zinc-500">
                          <time dateTime={n.created_at}>{formatRelativeTime(n.created_at)}</time>
                        </p>
                      </div>
                    </div>
                  </>
                );
                const itemClass = cn(
                  'block px-4 py-3 transition-colors',
                  n.unread && 'bg-emerald-50/60 dark:bg-emerald-900/10',
                  n.link && 'hover:bg-zinc-50 dark:hover:bg-zinc-800'
                );

                if (!n.link) {
                  return (
                    <li key={n.id} className={itemClass}>
                      {content}
                    </li>
                  );
                }
                const external = /^https?:\/\//.test(n.link);
                return (
                  <li key={n.id}>
                    {external ? (
                      <a
                        href={n.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={handleItemClick}
                        className={itemClass}
                      >
                        {content}
                      </a>
                    ) : (
                      <Link href={n.link} onClick={handleItemClick} className={itemClass}>
                        {content}
                      </Link>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
