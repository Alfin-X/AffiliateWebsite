import { redirect } from 'next/navigation';
import { getSession } from '@/lib/actions/auth';
import { brandConfig } from '@/config/brand';
import Link from 'next/link';
import { cn } from '@/lib/utils';
import { LayoutDashboard, Package, Tag, LogOut, ChevronDown, User } from 'lucide-react';
import { Button } from '@/components/ui/Button';

const navigation = [
  { name: 'Dashboard', href: '/admin', icon: LayoutDashboard },
  { name: 'Produk', href: '/admin/produk', icon: Package },
  { name: 'Kategori', href: '/admin/kategori', icon: Tag },
];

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
                    className={cn(
                      'flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors',
                      'hover:bg-zinc-100 dark:hover:bg-zinc-800'
                    )}
                  >
                    <item.icon className="h-5 w-5" aria-hidden="true" />
                    {item.name}
                  </Link>
                ))}
              </nav>
            </div>

            <div className="flex items-center gap-4">
              <div className="relative" role="menu" aria-label="Menu pengguna">
                <Button
                  variant="ghost"
                  size="sm"
                  className="flex items-center gap-2"
                  onClick={(e) => {
                    e.currentTarget.parentElement?.querySelector('[role="menu"]')?.classList.toggle('hidden');
                  }}
                  aria-expanded="false"
                  aria-haspopup="true"
                >
                  <User className="h-5 w-5" aria-hidden="true" />
                  <span className="hidden sm:block text-zinc-700 dark:text-zinc-300">
                    {user.email}
                  </span>
                  <ChevronDown className="h-4 w-4 text-zinc-400" aria-hidden="true" />
                </Button>
                <div className="absolute right-0 mt-2 w-48 bg-white dark:bg-zinc-800 rounded-lg shadow-lg border border-zinc-200 dark:border-zinc-700 py-1 hidden" role="menu">
                  <div className="px-4 py-2 border-b border-zinc-200 dark:border-zinc-700">
                    <p className="text-sm font-medium text-zinc-900 dark:text-white">{user.email}</p>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">Administrator</p>
                  </div>
                  <form action={logout} className="w-full">
                    <Button
                      type="submit"
                      variant="ghost"
                      className="w-full justify-start px-4 py-2 text-red-600 dark:text-red-400 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                    >
                      <LogOut className="h-4 w-4 mr-2" aria-hidden="true" />
                      Keluar
                    </Button>
                  </form>
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="container-custom py-8">{children}</main>
    </div>
  );
}

async function logout() {
  'use server';
  const { logout } = await import('@/lib/actions/auth');
  await logout();
  redirect('/admin/login');
}