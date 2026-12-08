import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { brandConfig } from '@/config/brand';
import { getProductBySlug } from '@/lib/actions/products';
import { ProductGallery } from '@/components/products/ProductGallery';
import { ProductInfo } from '@/components/products/ProductInfo';
import { MarketplaceLinks } from '@/components/products/MarketplaceLinks';
import { RelatedProductsServer } from '@/components/products/RelatedProductsServer';
import { AffiliateDisclosure } from '@/components/products/AffiliateDisclosure';
import { Breadcrumb } from '@/components/ui/Breadcrumb';
import { ProductReviews } from '@/components/reviews/ProductReviews';

interface ProductPageProps {
  params: Promise<{ slug: string }>;
}

async function ProductDetail({ params }: ProductPageProps) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);

  if (!product || !product.is_published) {
    notFound();
  }

  return (
    <article className="py-8 sm:py-12" itemScope itemType="https://schema.org/Product">
      <div className="container-custom">
        <Breadcrumb
          items={[
            { label: 'Beranda', href: '/' },
            { label: product.category?.name || 'Produk', href: product.category ? `/?kategori=${product.category.slug}` : undefined },
            { label: product.name, href: undefined },
          ]}
        />

        <div className="grid gap-8 lg:grid-cols-2 mt-8">
          <div className="space-y-4">
            <ProductGallery images={product.images || []} productName={product.name} />
            <AffiliateDisclosure />
          </div>

          <div className="space-y-6">
            <ProductInfo
              product={product}
              productUrl={`${brandConfig.url}/produk/${product.slug}`}
            />
            <MarketplaceLinks links={product.marketplace_links || []} productName={product.name} />
          </div>
        </div>

        <ProductReviews productId={product.id} productSlug={product.slug} />

        {product.category && (
          <RelatedProductsServer
            categoryId={product.category_id}
            currentProductId={product.id}
            categorySlug={product.category.slug}
          />
        )}
      </div>
    </article>
  );
}

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);

  if (!product) {
    return {
      title: 'Produk Tidak Ditemukan',
      robots: 'noindex',
    };
  }

  const primaryImage = product.images?.find((img: { is_primary: boolean }) => img.is_primary) || product.images?.[0];
  const imageUrl = primaryImage?.url ? new URL(primaryImage.url, brandConfig.url).toString() : undefined;

  return {
    title: product.name,
    description: product.short_description || `Lihat detail ${product.name} di ${brandConfig.name}. ${brandConfig.tagline}`,
    openGraph: {
      type: 'website',
      title: product.name,
      description: product.short_description || `Lihat detail ${product.name} di ${brandConfig.name}.`,
      images: imageUrl ? [{ url: imageUrl, width: 800, height: 800, alt: product.name }] : [],
    },
    twitter: {
      card: 'summary_large_image',
      title: product.name,
      description: product.short_description || `Lihat detail ${product.name} di ${brandConfig.name}.`,
      images: imageUrl ? [imageUrl] : [],
    },
    other: {
      'product:slug': product.slug,
      'product:category': product.category?.name || '',
    },
  };
}

export default ProductDetail;