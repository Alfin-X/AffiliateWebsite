import { redirect } from 'next/navigation';
import Link from 'next/link';
import { Bell, ExternalLink, LayoutDashboard, MessageSquare, Package, Tag } from 'lucide-react';
import { getSession } from '@/lib/actions/auth';
import { brandConfig } from '@/config/brand';
import { AdminUserMenu } from '@/components/admin/AdminUserMenu';

// Area admin selalu bergantung pada sesi login → selalu render dinamis
export const dynamic = 'force-dynamic';

const navigation = [
  { name: 'Dashboard', href: '/admin', icon: LayoutDashboard },
  { name: 'Produk', href: '/admin/produk', icon: Package },
  { name: 'Kategori', href: '/admin/kategori', icon: Tag },
  { name: 'Ulasan', href: '/admin/ulasan', icon: MessageSquare },
  { name: 'Notifikasi', href: '/admin/notifikasi', icon: Bell },
];

// Layout ini hanya membungkus halaman admin yang dilindungi.
// Halaman /admin/login berada di luar route group (dashboard),
// sehingga tidak terkena redirect dan tidak terjadi redirect loop.
export default async function AdminLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const sessionResult = await getSession();

  if (!sessionResult?.user || !sessionResult.isAdmin) {
    redirect('/admin/login?callbackUrl=/admin');
  }

  const user = sessionResult.user;

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
      <header className="bg-white dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800 sticky top-0 z-40">
        <div className="container-custom">
          <div className="flex h-16 items-center justify-between">
            <div className="flex items-center gap-8">
              <Link href="/admin" className="flex items-center gap-2">
                <span className="text-xl font-bold text-zinc-900 dark:text-white">
                  <span className="text-primary">{brandConfig.name}</span> Admin
                </span>
              </Link>
              <nav className="hidden md:flex items-center gap-1" aria-label="Navigasi admin utama">
                {navigation.map((item) => (
                  <Link
                    key={item.name}
                    href={item.href}
                    className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors hover:bg-zinc-100 dark:hover:bg-zinc-800"
                  >
                    <item.icon className="h-5 w-5" aria-hidden="true" />
                    {item.name}
                  </Link>
                ))}
              </nav>
            </div>

            <div className="flex items-center gap-2 sm:gap-4">
              <Link
                href="/"
                className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
              >
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
                <span className="hidden sm:inline">Lihat Situs</span>
              </Link>
              <AdminUserMenu email={user.email ?? 'Admin'} />
            </div>
          </div>

          {/* Navigasi mobile */}
          <nav className="flex md:hidden items-center gap-1 pb-3 overflow-x-auto" aria-label="Navigasi admin mobile">
            {navigation.map((item) => (
              <Link
                key={item.name}
                href={item.href}
                className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium whitespace-nowrap transition-colors hover:bg-zinc-100 dark:hover:bg-zinc-800"
              >
                <item.icon className="h-4 w-4" aria-hidden="true" />
                {item.name}
              </Link>
            ))}
          </nav>
        </div>
      </header>

      <main className="container-custom py-8">{children}</main>
    </div>
  );
}
