-- Create storage bucket for product images
-- Bucket policies must be configured via Supabase Dashboard (Storage → Policies) or Supabase CLI
-- NOT via SQL Editor (storage.objects is a system table)

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'product-images',
  'product-images',
  true,
  5242880, -- 5 MB
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- After running this migration, configure policies in Supabase Dashboard:
-- 1. Go to Storage → product-images → Policies
-- 2. Enable RLS on the bucket (toggle)
-- 3. Add these policies:
--
-- Policy 1: "Public read" (SELECT)
--   Target roles: anon, authenticated
--   Using expression: bucket_id = 'product-images'
--
-- Policy 2: "Admin insert" (INSERT)
--   Target roles: authenticated
--   With check expression: bucket_id = 'product-images' AND EXISTS (SELECT 1 FROM admin_users WHERE id = auth.uid())
--
-- Policy 3: "Admin update" (UPDATE)
--   Target roles: authenticated
--   Using expression: bucket_id = 'product-images' AND EXISTS (SELECT 1 FROM admin_users WHERE id = auth.uid())
--
-- Policy 4: "Admin delete" (DELETE)
--   Target roles: authenticated
--   Using expression: bucket_id = 'product-images' AND EXISTS (SELECT 1 FROM admin_users WHERE id = auth.uid())