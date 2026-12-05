import { getAdminStats } from '@/lib/actions/admin';
import { Card } from '@/components/ui/Card';
import { FileSpreadsheet, Package, Tag, TrendingUp, Users } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/utils';

interface StatCardConfig {
  readonly name: string;
  readonly icon: typeof Package;
  readonly href: string;
  readonly color: string;
  readonly bgColor: string;
  readonly borderColor: string;
}

const statCards: StatCardConfig[] = [
  {
    name: 'Total Produk',
    icon: Package,
    href: '/admin/produk',
    color: 'bg-blue-500',
    bgColor: 'bg-blue-50 dark:bg-blue-900/20',
    borderColor: 'border-blue-200 dark:border-blue-800',
  },
  {
    name: 'Total Kategori',
    icon: Tag,
    href: '/admin/kategori',
    color: 'bg-emerald-500',
    bgColor: 'bg-emerald-50 dark:bg-emerald-900/20',
    borderColor: 'border-emerald-200 dark:border-emerald-800',
  },
  {
    name: 'Produk Pilihan',
    icon: TrendingUp,
    href: '/admin/produk?featured=true',
    color: 'bg-amber-500',
    bgColor: 'bg-amber-50 dark:bg-amber-900/20',
    borderColor: 'border-amber-200 dark:border-amber-800',
  },
  {
    name: 'Produk Draft',
    icon: Users,
    href: '/admin/produk?status=draft',
    color: 'bg-zinc-500',
    bgColor: 'bg-zinc-50 dark:bg-zinc-800',
    borderColor: 'border-zinc-200 dark:border-zinc-700',
  },
];

async function StatCard({ stat, value }: { stat: StatCardConfig; value: number }) {
  return (
    <Link href={stat.href} className="group">
      <Card className={cn(
        'overflow-hidden transition-all duration-200',
        'hover:shadow-lg hover:-translate-y-1',
        stat.bgColor,
        stat.borderColor
      )}>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-zinc-600 dark:text-zinc-400 group-hover:text-zinc-900 dark:group-hover:text-white">
              {stat.name}
            </p>
            <p className="mt-2 text-3xl font-bold text-zinc-900 dark:text-white">
              {value.toLocaleString('id-ID')}
            </p>
          </div>
          <div className={cn('p-3 rounded-xl', stat.color)}>
            <stat.icon className="h-6 w-6 text-white" aria-hidden="true" />
          </div>
        </div>
      </Card>
    </Link>
  );
}

export default async function AdminDashboard() {
  const stats = await getAdminStats();

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-zinc-900 dark:text-white">Dashboard</h1>
          <p className="mt-1 text-zinc-500 dark:text-zinc-400">
            Kelola katalog produk affiliate Anda
          </p>
        </div>
        <div className="flex gap-3">
          <Link href="/admin/produk/tambah">
            <Button>Tambah Produk</Button>
          </Link>
          <Link href="/admin/kategori">
            <Button variant="outline">Kelola Kategori</Button>
          </Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard stat={statCards[0]} value={stats.totalProducts} />
        <StatCard stat={statCards[1]} value={stats.totalCategories} />
        <StatCard stat={statCards[2]} value={stats.featuredProducts} />
        <StatCard stat={statCards[3]} value={stats.draftProducts} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-zinc-900 dark:text-white">Aksi Cepat</h2>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Link href="/admin/produk/tambah" className="group">
              <Button variant="outline" className="w-full justify-start h-auto py-4 gap-3 group-hover:bg-zinc-50 dark:group-hover:bg-zinc-800">
                <Package className="h-6 w-6 text-primary" aria-hidden="true" />
                <div className="text-left">
                  <p className="font-medium text-zinc-900 dark:text-white">Tambah Produk Baru</p>
                  <p className="text-sm text-zinc-500 dark:text-zinc-400">Buat entri produk affiliate</p>
                </div>
              </Button>
            </Link>
            <Link href="/admin/produk/import" className="group">
              <Button variant="outline" className="w-full justify-start h-auto py-4 gap-3 group-hover:bg-zinc-50 dark:group-hover:bg-zinc-800">
                <FileSpreadsheet className="h-6 w-6 text-primary" aria-hidden="true" />
                <div className="text-left">
                  <p className="font-medium text-zinc-900 dark:text-white">Import dari Excel</p>
                  <p className="text-sm text-zinc-500 dark:text-zinc-400">Tambah banyak produk sekaligus</p>
                </div>
              </Button>
            </Link>
            <Link href="/admin/kategori" className="group">
              <Button variant="outline" className="w-full justify-start h-auto py-4 gap-3 group-hover:bg-zinc-50 dark:group-hover:bg-zinc-800">
                <Tag className="h-6 w-6 text-primary" aria-hidden="true" />
                <div className="text-left">
                  <p className="font-medium text-zinc-900 dark:text-white">Kelola Kategori</p>
                  <p className="text-sm text-zinc-500 dark:text-zinc-400">Tambah, edit, hapus kategori</p>
                </div>
              </Button>
            </Link>
            <Link href="/admin/produk?status=draft" className="group">
              <Button variant="outline" className="w-full justify-start h-auto py-4 gap-3 group-hover:bg-zinc-50 dark:group-hover:bg-zinc-800">
                <Package className="h-6 w-6 text-zinc-500" aria-hidden="true" />
                <div className="text-left">
                  <p className="font-medium text-zinc-900 dark:text-white">Lihat Produk Draft</p>
                  <p className="text-sm text-zinc-500 dark:text-zinc-400">{stats.draftProducts} produk menunggu publikasi</p>
                </div>
              </Button>
            </Link>
            <Link href="/admin/produk?featured=true" className="group">
              <Button variant="outline" className="w-full justify-start h-auto py-4 gap-3 group-hover:bg-zinc-50 dark:group-hover:bg-zinc-800">
                <TrendingUp className="h-6 w-6 text-amber-500" aria-hidden="true" />
                <div className="text-left">
                  <p className="font-medium text-zinc-900 dark:text-white">Produk Pilihan</p>
                  <p className="text-sm text-zinc-500 dark:text-zinc-400">{stats.featuredProducts} produk ditandai pilihan</p>
                </div>
              </Button>
            </Link>
          </div>
        </Card>

        <Card>
          <h2 className="text-lg font-semibold text-zinc-900 dark:text-white mb-4">Informasi Sistem</h2>
          <dl className="space-y-3 text-sm">
            <div className="flex justify-between">
              <dt className="text-zinc-500 dark:text-zinc-400">Versi Aplikasi</dt>
              <dd className="text-zinc-900 dark:text-white font-mono">1.0.0</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-zinc-500 dark:text-zinc-400">Framework</dt>
              <dd className="text-zinc-900 dark:text-white font-mono">Next.js 16.5 (App Router)</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-zinc-500 dark:text-zinc-400">Database</dt>
              <dd className="text-zinc-900 dark:text-white font-mono">Supabase (PostgreSQL)</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-zinc-500 dark:text-zinc-400">Styling</dt>
              <dd className="text-zinc-900 dark:text-white font-mono">Tailwind CSS v4</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-zinc-500 dark:text-zinc-400">Deployment</dt>
              <dd className="text-zinc-900 dark:text-white font-mono">Vercel</dd>
            </div>
          </dl>
        </Card>
      </div>
    </div>
  );
}