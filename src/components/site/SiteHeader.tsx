import Link from 'next/link';
import { LayoutDashboard } from 'lucide-react';
import { brandConfig } from '@/config/brand';
import { getCurrentUser } from '@/lib/auth/session';
import { getMyNotifications } from '@/lib/actions/notifications';
import { NotificationBell } from '@/components/site/NotificationBell';
import { AccountMenu } from '@/components/site/AccountMenu';

export async function SiteHeader() {
  const current = await getCurrentUser();
  const feed = current ? await getMyNotifications() : null;

  return (
    <header className="sticky top-0 z-40 border-b border-zinc-200 dark:border-zinc-800 bg-white/90 dark:bg-zinc-950/90 backdrop-blur">
      <div className="container-custom">
        <div className="flex h-16 items-center justify-between gap-4">
          <Link href="/" className="text-lg sm:text-xl font-bold text-zinc-900 dark:text-white">
            <span className="text-primary">{brandConfig.name}</span>
          </Link>

          <nav className="flex items-center gap-2" aria-label="Akun">
            {current ? (
              <>
                {current.isAdmin && (
                  <Link
                    href="/admin"
                    className="hidden sm:inline-flex items-center gap-2 rounded-lg border border-zinc-300 dark:border-zinc-700 px-3 py-1.5 text-sm font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                  >
                    <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
                    Panel Admin
                  </Link>
                )}
                <NotificationBell initialFeed={feed ?? { items: [], unreadCount: 0 }} />
                <AccountMenu email={current.user.email ?? ''} isAdmin={current.isAdmin} />
              </>
            ) : (
              <>
                <Link
                  href="/masuk"
                  className="rounded-lg px-3 py-1.5 text-sm font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                >
                  Masuk
                </Link>
                <Link
                  href="/daftar"
                  className="rounded-lg bg-emerald-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-emerald-700 transition-colors"
                >
                  Daftar
                </Link>
              </>
            )}
          </nav>
        </div>
      </div>
    </header>
  );
}
