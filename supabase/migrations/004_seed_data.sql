-- Seed data for development only
-- Run this only in local development, NOT in production

-- Categories
INSERT INTO categories (name, slug) VALUES
  ('Fashion', 'fashion'),
  ('Elektronik', 'elektronik'),
  ('Rumah Tangga', 'rumah-tangga'),
  ('Kecantikan', 'kecantikan'),
  ('Lainnya', 'lainnya')
ON CONFLICT (slug) DO NOTHING;

-- Products (using category IDs from above)
-- Note: These use placeholder images from via.placeholder.com for demo purposes
-- In production, upload real images to Supabase Storage

DO $$
DECLARE
  cat_fashion UUID;
  cat_elektronik UUID;
  cat_rumah_tangga UUID;
  cat_kecantikan UUID;
  cat_lainnya UUID;
  prod_id UUID;
BEGIN
  -- Get category IDs
  SELECT id INTO cat_fashion FROM categories WHERE slug = 'fashion';
  SELECT id INTO cat_elektronik FROM categories WHERE slug = 'elektronik';
  SELECT id INTO cat_rumah_tangga FROM categories WHERE slug = 'rumah-tangga';
  SELECT id INTO cat_kecantikan FROM categories WHERE slug = 'kecantikan';
  SELECT id INTO cat_lainnya FROM categories WHERE slug = 'lainnya';

  -- Product 1: Kaos Polos Premium
  INSERT INTO products (name, slug, category_id, short_description, is_featured, is_published)
  VALUES (
    'Kaos Polos Premium Cotton',
    'kaos-polos-premium-cotton',
    cat_fashion,
    'Kaos polos bahan cotton premium 30s, nyaman dipakai sehari-hari, tersedia berbagai warna.',
    true,
    true
  ) RETURNING id INTO prod_id;

  INSERT INTO product_images (product_id, url, alt_text, sort_order, is_primary)
  VALUES
    (prod_id, 'https://via.placeholder.com/400x400/10b981/ffffff?text=Kaos+Polos', 'Kaos Polos Premium Cotton', 0, true),
    (prod_id, 'https://via.placeholder.com/400x400/059669/ffffff?text=Kaos+Polos+Back', 'Kaos Polos Premium Cotton - Back', 1, false);

  INSERT INTO product_marketplace_links (product_id, platform, label, url, sort_order)
  VALUES
    (prod_id, 'shopee', 'Lihat di Shopee', 'https://shopee.co.id/example-affiliate-link-1', 0),
    (prod_id, 'tokopedia', 'Lihat di Tokopedia', 'https://tokopedia.com/example-affiliate-link-1', 1),
    (prod_id, 'tiktok', 'Lihat di TikTok Shop', 'https://tiktok.com/example-affiliate-link-1', 2);

  -- Product 2: Wireless Earbuds
  INSERT INTO products (name, slug, category_id, short_description, is_featured, is_published)
  VALUES (
    'Wireless Earbuds Pro ANC',
    'wireless-earbuds-pro-anc',
    cat_elektronik,
    'Earbuds nirkabel dengan Active Noise Cancellation, battery 30 jam, IPX4 water resistant.',
    true,
    true
  ) RETURNING id INTO prod_id;

  INSERT INTO product_images (product_id, url, alt_text, sort_order, is_primary)
  VALUES
    (prod_id, 'https://via.placeholder.com/400x400/3b82f6/ffffff?text=Earbuds', 'Wireless Earbuds Pro ANC', 0, true);

  INSERT INTO product_marketplace_links (product_id, platform, label, url, sort_order)
  VALUES
    (prod_id, 'shopee', 'Lihat di Shopee', 'https://shopee.co.id/example-affiliate-link-2', 0),
    (prod_id, 'tokopedia', 'Lihat di Tokopedia', 'https://tokopedia.com/example-affiliate-link-2', 1);

  -- Product 3: Robot Vacuum Cleaner
  INSERT INTO products (name, slug, category_id, short_description, is_featured, is_published)
  VALUES (
    'Robot Vacuum Cleaner Smart',
    'robot-vacuum-cleaner-smart',
    cat_rumah_tangga,
    'Robot penyedot debu otomatis dengan navigasi LiDAR, pengaturan via aplikasi, daya sedot 4000Pa.',
    false,
    true
  ) RETURNING id INTO prod_id;

  INSERT INTO product_images (product_id, url, alt_text, sort_order, is_primary)
  VALUES
    (prod_id, 'https://via.placeholder.com/400x400/8b5cf6/ffffff?text=Robot+Vacuum', 'Robot Vacuum Cleaner Smart', 0, true);

  INSERT INTO product_marketplace_links (product_id, platform, label, url, sort_order)
  VALUES
    (prod_id, 'shopee', 'Lihat di Shopee', 'https://shopee.co.id/example-affiliate-link-3', 0);

  -- Product 4: Skincare Set
  INSERT INTO products (name, slug, category_id, short_description, is_featured, is_published)
  VALUES (
    'Skincare Set Lengkap Glowing',
    'skincare-set-lengkap-glowing',
    cat_kecantikan,
    'Paket perawatan wajah lengkap: cleanser, toner, serum vitamin C, moisturizer, dan sunscreen SPF 50.',
    true,
    true
  ) RETURNING id INTO prod_id;

  INSERT INTO product_images (product_id, url, alt_text, sort_order, is_primary)
  VALUES
    (prod_id, 'https://via.placeholder.com/400x400/ec4899/ffffff?text=Skincare+Set', 'Skincare Set Lengkap Glowing', 0, true),
    (prod_id, 'https://via.placeholder.com/400x400/db2777/ffffff?text=Skincare+Detail', 'Skincare Set Detail', 1, false);

  INSERT INTO product_marketplace_links (product_id, platform, label, url, sort_order)
  VALUES
    (prod_id, 'shopee', 'Lihat di Shopee', 'https://shopee.co.id/example-affiliate-link-4', 0),
    (prod_id, 'tiktok', 'Lihat di TikTok Shop', 'https://tiktok.com/example-affiliate-link-4', 1),
    (prod_id, 'tokopedia', 'Lihat di Tokopedia', 'https://tokopedia.com/example-affiliate-link-4', 2);

  -- Product 5: Mechanical Keyboard
  INSERT INTO products (name, slug, category_id, short_description, is_featured, is_published)
  VALUES (
    'Mechanical Keyboard RGB Hot-swap',
    'mechanical-keyboard-rgb-hotswap',
    cat_elektronik,
    'Keyboard mekanikal 75% layout, switch hot-swap, RGB per-key, koneksi Bluetooth/2.4GHz/USB-C.',
    false,
    true
  ) RETURNING id INTO prod_id;

  INSERT INTO product_images (product_id, url, alt_text, sort_order, is_primary)
  VALUES
    (prod_id, 'https://via.placeholder.com/400x400/f97316/ffffff?text=Keyboard', 'Mechanical Keyboard RGB', 0, true);

  INSERT INTO product_marketplace_links (product_id, platform, label, url, sort_order)
  VALUES
    (prod_id, 'shopee', 'Lihat di Shopee', 'https://shopee.co.id/example-affiliate-link-5', 0),
    (prod_id, 'tokopedia', 'Lihat di Tokopedia', 'https://tokopedia.com/example-affiliate-link-5', 1);

  -- Product 6: Air Fryer
  INSERT INTO products (name, slug, category_id, short_description, is_featured, is_published)
  VALUES (
    'Air Fryer 5.5L Digital',
    'air-fryer-5-5l-digital',
    cat_rumah_tangga,
    'Air fryer kapasitas 5.5 liter, panel digital sentuh, 8 preset masak, non-stick basket, mudah dibersihkan.',
    false,
    true
  ) RETURNING id INTO prod_id;

  INSERT INTO product_images (product_id, url, alt_text, sort_order, is_primary)
  VALUES
    (prod_id, 'https://via.placeholder.com/400x400/ef4444/ffffff?text=Air+Fryer', 'Air Fryer 5.5L Digital', 0, true);

  INSERT INTO product_marketplace_links (product_id, platform, label, url, sort_order)
  VALUES
    (prod_id, 'shopee', 'Lihat di Shopee', 'https://shopee.co.id/example-affiliate-link-6', 0);

  -- Product 7: Hoodie Unisex
  INSERT INTO products (name, slug, category_id, short_description, is_featured, is_published)
  VALUES (
    'Hoodie Unisex Fleece Premium',
    'hoodie-unisex-fleece-premium',
    cat_fashion,
    'Hoodie bahan fleece tebal 320gsm, lengan panjang, kantung kangaroo, cocok untuk pria dan wanita.',
    false,
    true
  ) RETURNING id INTO prod_id;

  INSERT INTO product_images (product_id, url, alt_text, sort_order, is_primary)
  VALUES
    (prod_id, 'https://via.placeholder.com/400x400/64748b/ffffff?text=Hoodie', 'Hoodie Unisex Fleece Premium', 0, true);

  INSERT INTO product_marketplace_links (product_id, platform, label, url, sort_order)
  VALUES
    (prod_id, 'shopee', 'Lihat di Shopee', 'https://shopee.co.id/example-affiliate-link-7', 0),
    (prod_id, 'tiktok', 'Lihat di TikTok Shop', 'https://tiktok.com/example-affiliate-link-7', 1);

  -- Product 8: Serum Vitamin C
  INSERT INTO products (name, slug, category_id, short_description, is_featured, is_published)
  VALUES (
    'Serum Vitamin C 20% Brightening',
    'serum-vitamin-c-20-brightening',
    cat_kecantikan,
    'Serum wajah vitamin C 20% untuk mencerahkan, memudarkan bekas jerawat, dan memperbaiki tekstur kulit.',
    false,
    true
  ) RETURNING id INTO prod_id;

  INSERT INTO product_images (product_id, url, alt_text, sort_order, is_primary)
  VALUES
    (prod_id, 'https://via.placeholder.com/400x400/22c55e/ffffff?text=Serum', 'Serum Vitamin C 20%', 0, true);

  INSERT INTO product_marketplace_links (product_id, platform, label, url, sort_order)
  VALUES
    (prod_id, 'shopee', 'Lihat di Shopee', 'https://shopee.co.id/example-affiliate-link-8', 0),
    (prod_id, 'tokopedia', 'Lihat di Tokopedia', 'https://tokopedia.com/example-affiliate-link-8', 1);

  -- Draft product example (not published)
  INSERT INTO products (name, slug, category_id, short_description, is_featured, is_published)
  VALUES (
    'Draft Product Example',
    'draft-product-example',
    cat_lainnya,
    'Ini adalah produk draft untuk testing. Tidak akan tampil di halaman publik.',
    false,
    false
  ) RETURNING id INTO prod_id;

  INSERT INTO product_images (product_id, url, alt_text, sort_order, is_primary)
  VALUES
    (prod_id, 'https://via.placeholder.com/400x400/9ca3af/ffffff?text=Draft', 'Draft Product', 0, true);

END $$;