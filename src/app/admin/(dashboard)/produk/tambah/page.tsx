import type { Metadata } from 'next';
import { getAdminCategories } from '@/lib/actions/admin';
import { ProductForm } from '@/components/admin/ProductForm';

export const metadata: Metadata = {
  title: 'Tambah Produk',
};

export default async function CreateProductPage() {
  // Kategori dimuat di server, jadi pilihan kategori langsung terisi
  // saat halaman tampil (sebelumnya tidak pernah dimuat sama sekali).
  const categories = await getAdminCategories();

  return <ProductForm categories={categories.map(({ id, name }) => ({ id, name }))} />;
}
