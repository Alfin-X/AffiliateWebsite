import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getAdminCategories, getAdminProductById } from '@/lib/actions/admin';
import { ProductForm } from '@/components/admin/ProductForm';
import { Alert } from '@/components/ui/Alert';

export const metadata: Metadata = {
  title: 'Edit Produk',
};

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function EditProductPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ baru?: string }>;
}) {
  const [{ id }, { baru }] = await Promise.all([params, searchParams]);
  if (!UUID_PATTERN.test(id)) notFound();

  const [product, categories] = await Promise.all([
    getAdminProductById(id).catch(() => null),
    getAdminCategories(),
  ]);

  if (!product) notFound();

  return (
    <>
      {baru === '1' && (
        <div className="max-w-4xl mx-auto mb-6">
          <Alert variant="success">
            Produk berhasil dibuat! Sekarang Anda bisa mengunggah gambar produk di bawah.
          </Alert>
        </div>
      )}
      <ProductForm
        categories={categories.map(({ id, name }) => ({ id, name }))}
        product={{
          id: product.id,
          name: product.name,
          slug: product.slug,
          category_id: product.category_id,
          short_description: product.short_description ?? '',
          is_featured: product.is_featured,
          is_published: product.is_published,
          images: product.images.map(
            (img: { id: string; url: string; alt_text: string | null; sort_order: number; is_primary: boolean }) => ({
              id: img.id,
              url: img.url,
              alt_text: img.alt_text ?? '',
              sort_order: img.sort_order,
              is_primary: img.is_primary,
            })
          ),
          marketplace_links: product.marketplace_links.map(
            (link: { platform: string; label: string; url: string; sort_order: number }) => ({
              platform: link.platform,
              label: link.label,
              url: link.url,
              sort_order: link.sort_order,
            })
          ),
        }}
      />
    </>
  );
}
