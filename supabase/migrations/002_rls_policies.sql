-- Enable Row Level Security on all tables
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_marketplace_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_users ENABLE ROW LEVEL SECURITY;

-- ============================================
-- PUBLIC READ POLICIES (for published content only)
-- ============================================

-- Categories: public can read all categories
CREATE POLICY "Public can read categories" ON categories
  FOR SELECT USING (true);

-- Products: public can only read published products
CREATE POLICY "Public can read published products" ON products
  FOR SELECT USING (is_published = true);

-- Product images: public can read images of published products
CREATE POLICY "Public can read images of published products" ON product_images
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM products
      WHERE products.id = product_images.product_id
      AND products.is_published = true
    )
  );

-- Product marketplace links: public can read links of published products
CREATE POLICY "Public can read links of published products" ON product_marketplace_links
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM products
      WHERE products.id = product_marketplace_links.product_id
      AND products.is_published = true
    )
  );

-- ============================================
-- ADMIN POLICIES (full CRUD for admin users)
-- ============================================

-- Helper function to check if user is admin
CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM admin_users
    WHERE admin_users.id = auth.uid()
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Categories: admin full access
CREATE POLICY "Admin can manage categories" ON categories
  FOR ALL USING (is_admin()) WITH CHECK (is_admin());

-- Products: admin full access
CREATE POLICY "Admin can manage products" ON products
  FOR ALL USING (is_admin()) WITH CHECK (is_admin());

-- Product images: admin full access
CREATE POLICY "Admin can manage product images" ON product_images
  FOR ALL USING (is_admin()) WITH CHECK (is_admin());

-- Product marketplace links: admin full access
CREATE POLICY "Admin can manage marketplace links" ON product_marketplace_links
  FOR ALL USING (is_admin()) WITH CHECK (is_admin());

-- Admin users: admin can read all admin users
CREATE POLICY "Admin can read admin users" ON admin_users
  FOR SELECT USING (is_admin());

-- Admin users: only service role can insert (for initial admin creation)
CREATE POLICY "Service role can manage admin users" ON admin_users
  FOR ALL USING (auth.role() = 'service_role') WITH CHECK (auth.role() = 'service_role');