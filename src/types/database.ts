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
  /** Rata-rata bintang (0 bila belum ada ulasan). Ada setelah migrasi 006. */
  rating_avg?: number | string | null;
  /** Jumlah ulasan yang tampil. Ada setelah migrasi 006. */
  rating_count?: number | null;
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

export type ProductReview = {
  id: string;
  product_id: string;
  reviewer_name: string;
  rating: number;
  comment: string | null;
  is_hidden: boolean;
  admin_reply: string | null;
  admin_replied_at: string | null;
  created_at: string;
  updated_at: string;
};
