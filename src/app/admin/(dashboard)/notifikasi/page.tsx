import type { Metadata } from 'next';
import Link from 'next/link';
import { getAdminNotifications } from '@/lib/actions/admin';
import { Card } from '@/components/ui/Card';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { formatRelativeTime } from '@/lib/utils';
import { NotificationComposer, DeleteNotificationButton } from '@/components/admin/NotificationAdmin';

export const metadata: Metadata = {
  title: 'Notifikasi',
};

export default async function AdminNotificationsPage() {
  const { notifications, tableMissing } = await getAdminNotifications();

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-zinc-900 dark:text-white">Notifikasi Pengunjung</h1>
        <p className="mt-1 text-zinc-500 dark:text-zinc-400">
          Kirim pengumuman ke semua pengunjung yang sudah login. Notifikasi &quot;Produk baru&quot; dibuat otomatis
          saat sebuah produk pertama kali dipublikasikan.
        </p>
      </div>

      {tableMissing ? (
        <Alert variant="warning">
          Tabel notifikasi belum dibuat di database. Buka Supabase → <strong>SQL Editor</strong>, tempel isi file{' '}
          <code>supabase/migrations/005_visitor_notifications.sql</code>, lalu klik <strong>Run</strong>. Setelah itu
          muat ulang halaman ini.
        </Alert>
      ) : (
        <>
          <Card className="p-6">
            <h2 className="text-lg font-semibold text-zinc-900 dark:text-white mb-4">Buat Pengumuman</h2>
            <NotificationComposer />
          </Card>

          <Card>
            <h2 className="text-lg font-semibold text-zinc-900 dark:text-white mb-4">
              Riwayat ({notifications.length})
            </h2>
            {notifications.length === 0 ? (
              <p className="py-8 text-center text-zinc-500 dark:text-zinc-400">Belum ada notifikasi.</p>
            ) : (
              <ul className="divide-y divide-zinc-200 dark:divide-zinc-800">
                {notifications.map((n) => (
                  <li key={n.id} className="flex items-start justify-between gap-4 py-4">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-medium text-zinc-900 dark:text-white">{n.title}</p>
                        <Badge variant={n.product_id ? 'info' : 'success'} className="text-xs">
                          {n.product_id ? 'Otomatis' : 'Pengumuman'}
                        </Badge>
                      </div>
                      {n.message && (
                        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400 whitespace-pre-line">{n.message}</p>
                      )}
                      <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                        <time dateTime={n.created_at}>{formatRelativeTime(n.created_at)}</time>
                        {n.link && (
                          <>
                            {' · '}
                            <Link href={n.link} target="_blank" className="text-emerald-700 dark:text-emerald-400 hover:underline break-all">
                              {n.link}
                            </Link>
                          </>
                        )}
                      </p>
                    </div>
                    <DeleteNotificationButton id={n.id} title={n.title} />
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </>
      )}
    </div>
  );
}
