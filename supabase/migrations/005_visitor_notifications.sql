-- ============================================
-- 005: Notifikasi untuk pengunjung yang login
-- ============================================
-- Jalankan sekali di Supabase → SQL Editor → New query → Run.
-- Aman dijalankan ulang (idempotent).

-- 1. Tabel notifikasi
CREATE TABLE IF NOT EXISTS notifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title TEXT NOT NULL CHECK (char_length(title) BETWEEN 1 AND 120),
  message TEXT CHECK (message IS NULL OR char_length(message) <= 500),
  link TEXT CHECK (link IS NULL OR char_length(link) <= 500),
  -- Terisi kalau notifikasi dibuat otomatis untuk produk baru
  product_id UUID REFERENCES products(id) ON DELETE CASCADE,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notifications_created_at ON notifications (created_at DESC);
-- Satu produk hanya diumumkan satu kali
CREATE UNIQUE INDEX IF NOT EXISTS idx_notifications_product_unique
  ON notifications (product_id) WHERE product_id IS NOT NULL;

-- 2. Kapan terakhir pengguna membuka notifikasi (untuk hitung "belum dibaca")
CREATE TABLE IF NOT EXISTS user_notification_state (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  last_read_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Row Level Security
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_notification_state ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Logged-in users can read notifications" ON notifications;
CREATE POLICY "Logged-in users can read notifications" ON notifications
  FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Admin can manage notifications" ON notifications;
CREATE POLICY "Admin can manage notifications" ON notifications
  FOR ALL TO authenticated USING (is_admin()) WITH CHECK (is_admin());

DROP POLICY IF EXISTS "Users manage own notification state" ON user_notification_state;
CREATE POLICY "Users manage own notification state" ON user_notification_state
  FOR ALL TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- 4. Notifikasi otomatis saat produk pertama kali dipublikasikan
CREATE OR REPLACE FUNCTION notify_product_published()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.is_published AND (TG_OP = 'INSERT' OR OLD.is_published IS DISTINCT FROM TRUE) THEN
    INSERT INTO notifications (title, message, link, product_id)
    VALUES (
      'Produk baru: ' || left(NEW.name, 100),
      NULLIF(left(coalesce(NEW.short_description, ''), 200), ''),
      '/produk/' || NEW.slug,
      NEW.id
    )
    ON CONFLICT (product_id) WHERE product_id IS NOT NULL DO NOTHING;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_product_published ON products;
CREATE TRIGGER trg_notify_product_published
  AFTER INSERT OR UPDATE OF is_published ON products
  FOR EACH ROW
  EXECUTE FUNCTION notify_product_published();

-- Catatan: produk yang SUDAH terbit sebelum migrasi ini tidak diumumkan,
-- agar pengunjung baru tidak langsung menerima puluhan notifikasi lama.
