export type Category = {
  id: string;
  name: string;
  slug: string;
  created_at: string;
  updated_at: string;
};

export type Product = {
  id: string;
  name: string;
  slug: string;
  category_id: string;
  short_description: string | null;
  is_featured: boolean;
  is_published: boolean;
  created_at: string;
  updated_at: string;
  category?: Category;
  images?: ProductImage[];
  marketplace_links?: ProductMarketplaceLink[];
};

export type ProductImage = {
  id: string;
  product_id: string;
  url: string;
  alt_text: string | null;
  sort_order: number;
  is_primary: boolean;
  created_at: string;
};

export type ProductMarketplaceLink = {
  id: string;
  product_id: string;
  platform: string;
  label: string;
  url: string;
  sort_order: number;
  created_at: string;
};

export type AdminUser = {
  id: string;
  email: string;
  created_at: string;
};

export type ProductWithRelations = Product & {
  category: Category;
  images: ProductImage[];
  marketplace_links: ProductMarketplaceLink[];
};

export type CategoryWithCount = Category & {
  product_count: number;
};