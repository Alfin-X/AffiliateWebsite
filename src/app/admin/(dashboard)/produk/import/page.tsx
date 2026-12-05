import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { ProductImport } from '@/components/admin/ProductImport';

export const metadata: Metadata = {
  title: 'Import Excel',
};

// Import ratusan produk bisa memakan waktu lebih dari 10 detik
export const maxDuration = 60;

export default function ProductImportPage() {
  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <Link
          href="/admin/produk"
          className="inline-flex items-center gap-1 text-sm text-zinc-500 hover:text-zinc-900 dark:hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Kembali ke daftar produk
        </Link>
        <h1 className="mt-2 text-3xl font-bold text-zinc-900 dark:text-white">Import Produk dari Excel</h1>
        <p className="mt-1 text-zinc-500 dark:text-zinc-400">
          Tambah atau perbarui banyak produk sekaligus dari file Excel.
        </p>
      </div>
      <ProductImport />
    </div>
  );
}
