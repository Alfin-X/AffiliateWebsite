'use client';

import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { formatDate } from '@/lib/utils';
import { deleteProduct } from '@/lib/actions/admin';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ProductWithRelations } from '@/types/database';
import { Edit, Trash2, Eye, Loader2 } from 'lucide-react';
import Link from 'next/link';

interface AdminProductsTableProps {
  products: ProductWithRelations[];
}

export function AdminProductsTable({ products }: AdminProductsTableProps) {
  if (products.length === 0) {
    return (
      <div className="text-center py-12">
        <svg className="mx-auto h-12 w-12 text-zinc-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
        </svg>
        <h3 className="mt-4 text-lg font-medium text-zinc-900 dark:text-white">Tidak ada produk</h3>
        <p className="mt-1 text-zinc-500 dark:text-zinc-400">Coba ubah filter atau tambah produk baru.</p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full" role="table">
        <thead>
          <tr className="border-b border-zinc-200 dark:border-zinc-800">
            <th className="px-4 py-3 text-left text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
              Produk
            </th>
            <th className="px-4 py-3 text-left text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider hidden md:table-cell">
              Kategori
            </th>
            <th className="px-4 py-3 text-left text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider hidden lg:table-cell">
              Status
            </th>
            <th className="px-4 py-3 text-left text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider hidden lg:table-cell">
              Gambar
            </th>
            <th className="px-4 py-3 text-left text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider hidden md:table-cell">
              Tautan
            </th>
            <th className="px-4 py-3 text-left text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
              Diperbarui
            </th>
            <th className="px-4 py-3 text-right text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
              Aksi
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
          {products.map((product) => (
            <tr key={product.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-900/50">
              <td className="px-4 py-4">
                <div className="flex items-center gap-3 min-w-0">
                  <Link
                    href={`/produk/${product.slug}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-shrink-0 w-12 h-12 rounded-lg overflow-hidden bg-zinc-100 dark:bg-zinc-800"
                    aria-label={`Lihat ${product.name} di situs publik`}
                  >
                    {product.images?.[0] ? (
                      <img
                        src={product.images[0].url}
                        alt=""
                        className="w-full h-full object-cover"
                        loading="lazy"
                      />
                    ) : (
                      <svg className="w-full h-full text-zinc-400 p-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                    )}
                  </Link>
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/admin/produk/${product.id}/edit`}
                      className="font-medium text-zinc-900 dark:text-white hover:text-primary transition-colors line-clamp-1 block"
                    >
                      {product.name}
                    </Link>
                    <p className="text-sm text-zinc-500 dark:text-zinc-400 truncate">
                      {product.slug}
                    </p>
                  </div>
                </div>
              </td>

              <td className="px-4 py-4 hidden md:table-cell">
                {product.category ? (
                  <span className="text-sm text-zinc-700 dark:text-zinc-300">
                    {product.category.name}
                  </span>
                ) : (
                  <span className="text-sm text-zinc-400 italic">Tanpa kategori</span>
                )}
              </td>

              <td className="px-4 py-4 hidden lg:table-cell">
                <div className="flex items-center gap-2">
                  <Badge
                    variant={product.is_published ? 'success' : 'secondary'}
                    className="text-xs"
                  >
                    {product.is_published ? 'Dipublikasikan' : 'Draft'}
                  </Badge>
                  {product.is_featured && (
                    <Badge variant="info" className="text-xs">
                      Pilihan
                    </Badge>
                  )}
                </div>
              </td>

              <td className="px-4 py-4 hidden lg:table-cell">
                <span className="text-sm text-zinc-700 dark:text-zinc-300">
                  {product.images?.length || 0} gambar
                </span>
              </td>

              <td className="px-4 py-4 hidden md:table-cell">
                <span className="text-sm text-zinc-700 dark:text-zinc-300">
                  {product.marketplace_links?.length || 0} tautan
                </span>
              </td>

              <td className="px-4 py-4 hidden md:table-cell">
                <time dateTime={product.updated_at} className="text-sm text-zinc-500 dark:text-zinc-400">
                  {formatDate(product.updated_at)}
                </time>
              </td>

              <td className="px-4 py-4 text-right">
                <div className="flex items-center justify-end gap-2">
                  <Link
                    href={`/produk/${product.slug}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-2 text-zinc-500 hover:text-primary hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg transition-colors"
                    aria-label={`Lihat di situs: ${product.name}`}
                    title="Lihat di situs"
                  >
                    <Eye className="h-5 w-5" />
                  </Link>
                  <Link
                    href={`/admin/produk/${product.id}/edit`}
                    className="p-2 text-zinc-500 hover:text-primary hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg transition-colors"
                    aria-label={`Edit: ${product.name}`}
                    title="Edit"
                  >
                    <Edit className="h-5 w-5" />
                  </Link>
                  <DeleteProductButton productId={product.id} productName={product.name} />
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function DeleteProductButton({ productId, productName }: { productId: string; productName: string }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const handleDelete = () => {
    if (!confirm(`Yakin ingin menghapus "${productName}" beserta semua gambarnya? Tindakan ini tidak bisa dibatalkan.`)) {
      return;
    }

    startTransition(async () => {
      const result = await deleteProduct(productId);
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
      className="text-zinc-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20"
      onClick={handleDelete}
      disabled={isPending}
      aria-label={`Hapus: ${productName}`}
      title="Hapus"
    >
      {isPending ? <Loader2 className="h-5 w-5 animate-spin" /> : <Trash2 className="h-5 w-5" />}
    </Button>
  );
}
