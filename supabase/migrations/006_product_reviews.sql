-- ============================================
-- 006: Rating & ulasan produk
-- ============================================
-- Jalankan sekali di Supabase → SQL Editor → New query → Run.
-- Aman dijalankan ulang (idempotent).
--
-- Aturan:
-- - Hanya pengguna yang login (bukan admin) yang bisa memberi ulasan.
-- - 1 akun = 1 ulasan per produk (bisa diedit/dihapus sendiri).
-- - Bintang 1–5 wajib; teks opsional (10–1000 karakter bila diisi).
-- - Ulasan langsung tampil; admin bisa menyembunyikan, menghapus, dan membalas.
-- - Rata-rata bintang disimpan di tabel products (rating_avg, rating_count)
--   dan dihitung ulang otomatis oleh database, hanya dari ulasan yang tampil.

-- 1. Tabel ulasan
CREATE TABLE IF NOT EXISTS product_reviews (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  reviewer_name TEXT NOT NULL CHECK (char_length(btrim(reviewer_name)) BETWEEN 2 AND 50),
  rating SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment TEXT CHECK (comment IS NULL OR char_length(btrim(comment)) BETWEEN 10 AND 1000),
  is_hidden BOOLEAN NOT NULL DEFAULT FALSE,
  admin_reply TEXT CHECK (admin_reply IS NULL OR char_length(btrim(admin_reply)) BETWEEN 1 AND 1000),
  admin_replied_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (product_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_product_reviews_product ON product_reviews (product_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_product_reviews_user ON product_reviews (user_id);
CREATE INDEX IF NOT EXISTS idx_product_reviews_created ON product_reviews (created_at DESC);

-- 2. Ringkasan rating di tabel produk (untuk kartu produk & urutan "Rating tertinggi")
ALTER TABLE products ADD COLUMN IF NOT EXISTS rating_avg NUMERIC(3,2) NOT NULL DEFAULT 0;
ALTER TABLE products ADD COLUMN IF NOT EXISTS rating_count INTEGER NOT NULL DEFAULT 0;
CREATE INDEX IF NOT EXISTS idx_products_rating ON products (rating_avg DESC, rating_count DESC);

-- Perubahan rating tidak boleh mengubah "terakhir diperbarui" produk:
-- trigger updated_at hanya berjalan saat data produk itu sendiri berubah.
DROP TRIGGER IF EXISTS update_products_updated_at ON products;
CREATE TRIGGER update_products_updated_at
  BEFORE UPDATE OF name, slug, category_id, short_description, is_featured, is_published ON products
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- 3. Penjaga data: pengunjung tidak bisa mengubah kolom milik admin, dan
--    admin tidak bisa mengubah isi ulasan pengunjung.
CREATE OR REPLACE FUNCTION product_reviews_guard()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  caller_is_admin BOOLEAN := is_admin();
BEGIN
  NEW.reviewer_name := btrim(NEW.reviewer_name);
  NEW.comment := NULLIF(btrim(coalesce(NEW.comment, '')), '');
  NEW.admin_reply := NULLIF(btrim(coalesce(NEW.admin_reply, '')), '');

  IF TG_OP = 'INSERT' THEN
    NEW.created_at := NOW();
    NEW.updated_at := NOW();
    NEW.is_hidden := FALSE;
    NEW.admin_reply := NULL;
    NEW.admin_replied_at := NULL;
    RETURN NEW;
  END IF;

  -- UPDATE: kolom identitas tidak boleh diubah siapa pun
  NEW.id := OLD.id;
  NEW.product_id := OLD.product_id;
  NEW.user_id := OLD.user_id;
  NEW.created_at := OLD.created_at;

  IF caller_is_admin AND auth.uid() IS DISTINCT FROM OLD.user_id THEN
    -- Admin: hanya boleh menyembunyikan & membalas
    NEW.reviewer_name := OLD.reviewer_name;
    NEW.rating := OLD.rating;
    NEW.comment := OLD.comment;
    NEW.updated_at := OLD.updated_at;
    IF NEW.admin_reply IS DISTINCT FROM OLD.admin_reply THEN
      NEW.admin_replied_at := CASE WHEN NEW.admin_reply IS NULL THEN NULL ELSE NOW() END;
    ELSE
      NEW.admin_replied_at := OLD.admin_replied_at;
    END IF;
  ELSE
    -- Pemilik ulasan: hanya boleh mengubah nama, bintang, dan teks
    NEW.is_hidden := OLD.is_hidden;
    NEW.admin_reply := OLD.admin_reply;
    NEW.admin_replied_at := OLD.admin_replied_at;
    NEW.updated_at := NOW();
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_product_reviews_guard ON product_reviews;
CREATE TRIGGER trg_product_reviews_guard
  BEFORE INSERT OR UPDATE ON product_reviews
  FOR EACH ROW EXECUTE FUNCTION product_reviews_guard();

-- 4. Hitung ulang rata-rata bintang setiap ada perubahan ulasan
CREATE OR REPLACE FUNCTION refresh_product_rating(p_product_id UUID)
RETURNS VOID
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  UPDATE products p
  SET rating_avg = coalesce(s.avg_rating, 0),
      rating_count = coalesce(s.total, 0)
  FROM (
    SELECT round(avg(rating)::numeric, 2) AS avg_rating, count(*)::int AS total
    FROM product_reviews
    WHERE product_id = p_product_id AND NOT is_hidden
  ) s
  WHERE p.id = p_product_id;
$$;

CREATE OR REPLACE FUNCTION product_reviews_refresh_rating()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP IN ('UPDATE', 'DELETE') THEN
    PERFORM refresh_product_rating(OLD.product_id);
  END IF;
  IF TG_OP IN ('INSERT', 'UPDATE') AND (TG_OP = 'INSERT' OR NEW.product_id IS DISTINCT FROM OLD.product_id) THEN
    PERFORM refresh_product_rating(NEW.product_id);
  END IF;
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_product_reviews_refresh_rating ON product_reviews;
CREATE TRIGGER trg_product_reviews_refresh_rating
  AFTER INSERT OR UPDATE OF rating, is_hidden, product_id OR DELETE ON product_reviews
  FOR EACH ROW EXECUTE FUNCTION product_reviews_refresh_rating();

-- Fungsi internal: tidak perlu dipanggil langsung dari website
REVOKE EXECUTE ON FUNCTION refresh_product_rating(UUID) FROM PUBLIC, anon, authenticated;

-- 5. Row Level Security
ALTER TABLE product_reviews ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can read visible reviews" ON product_reviews;
CREATE POLICY "Public can read visible reviews" ON product_reviews
  FOR SELECT USING (
    (
      NOT is_hidden
      AND EXISTS (SELECT 1 FROM products WHERE products.id = product_reviews.product_id AND products.is_published)
    )
    OR user_id = auth.uid()
    OR is_admin()
  );

DROP POLICY IF EXISTS "Users can create own review" ON product_reviews;
CREATE POLICY "Users can create own review" ON product_reviews
  FOR INSERT TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    AND NOT is_admin()
    AND EXISTS (SELECT 1 FROM products WHERE products.id = product_reviews.product_id AND products.is_published)
  );

DROP POLICY IF EXISTS "Users can update own review" ON product_reviews;
CREATE POLICY "Users can update own review" ON product_reviews
  FOR UPDATE TO authenticated
  USING (user_id = auth.uid() OR is_admin())
  WITH CHECK (user_id = auth.uid() OR is_admin());

DROP POLICY IF EXISTS "Users can delete own review" ON product_reviews;
CREATE POLICY "Users can delete own review" ON product_reviews
  FOR DELETE TO authenticated
  USING (user_id = auth.uid() OR is_admin());

-- 6. Isi ulang ringkasan rating (kalau tabel ulasan sudah berisi data)
SELECT refresh_product_rating(id) FROM products;
