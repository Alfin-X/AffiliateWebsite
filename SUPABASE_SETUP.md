# Panduan Setup Supabase

## 1. Buat Project Supabase Baru

1. Buka [supabase.com](https://supabase.com) dan login/daftar
2. Klik "New Project"
3. Pilih organization, isi nama project (misal: `temu-pilihan`)
4. Buat password database yang kuat
5. Pilih region terdekat (Singapore untuk Asia)
6. Klik "Create new project" dan tunggu selesai (~2 menit)

## 2. Dapatkan Kredensial API

1. Di dashboard Supabase, buka **Settings** → **API**
2. Salin nilai berikut ke `.env.local`:
   - `Project URL` → `NEXT_PUBLIC_SUPABASE_URL`
   - `anon public` → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `service_role secret` → `SUPABASE_SERVICE_ROLE_KEY` (⚠️ rahasia, jangan commit!)

## 3. Jalankan Migrasi Database

### Opsi A: Via Supabase Dashboard (SQL Editor)
1. Buka **SQL Editor** di dashboard Supabase
2. Klik "New query"
3. Copy-paste isi file `supabase/migrations/001_initial_schema.sql` → Run
4. Ulangi untuk `002_rls_policies.sql`, `003_storage_policies.sql`, `005_visitor_notifications.sql`
   (005 = login pengunjung & notifikasi; aman dijalankan ulang)
5. (Opsional) Jalankan `004_seed_data.sql` untuk data demo development

### Opsi B: Via Supabase CLI (Direkomendasikan)
```bash
# Install Supabase CLI
npm install -g supabase

# Login
supabase login

# Link project (dapatkan project ref dari URL dashboard)
supabase link --project-ref YOUR_PROJECT_REF

# Push migrasi
supabase db push
```

## 4. Buat Admin Pertama (Secure)

**PENTING**: Gunakan Service Role Key, BUKAN anon key. Hanya jalankan sekali.

### Via SQL Editor (Dashboard)
```sql
-- Ganti email dan password di bawah
SELECT auth.admin_create_user(
  'admin@domain-anda.com',
  'password-yang-kuat-dan-unik',
  '{"email_confirm": true}'::jsonb
);

-- Masukkan ke tabel admin_users
INSERT INTO admin_users (id, email)
SELECT id, email FROM auth.users WHERE email = 'admin@domain-anda.com';
```

### Via Script Node.js (Lebih Aman)
Buat file `scripts/create-admin.js`:
```javascript
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function createAdmin() {
  const email = process.env.ADMIN_EMAIL || 'admin@example.com';
  const password = process.argv[2]; // Pass password as argument

  if (!password) {
    console.error('Usage: node scripts/create-admin.js "your-password"');
    process.exit(1);
  }

  const { data, error } = await supabase.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });

  if (error) {
    console.error('Error creating user:', error);
    process.exit(1);
  }

  const { error: insertError } = await supabase
    .from('admin_users')
    .insert({ id: data.user.id, email });

  if (insertError) {
    console.error('Error inserting admin_users:', insertError);
    process.exit(1);
  }

  console.log('Admin created successfully:', email);
}

createAdmin();
```

Jalankan:
```bash
node scripts/create-admin.js "password-yang-kuat-dan-unik"
```

## 5. Konfigurasi Storage

Bucket `product-images` sudah dibuat via migrasi `003_storage_policies.sql`.

Verifikasi di dashboard: **Storage** → **Buckets** → `product-images`
- Public bucket: ✓
- File size limit: 5 MB
- Allowed MIME types: image/jpeg, image/png, image/webp

### Setup Storage Policies (WAJIB - tidak bisa via SQL Editor)

**Storage policies tidak bisa dibuat via SQL Editor** karena `storage.objects` adalah tabel sistem Supabase. Konfigurasikan via Dashboard:

1. Buka **Storage** → **product-images** → tab **Policies**
2. Aktifkan **Enable RLS** (toggle di kanan atas)
3. Klik **New Policy** → **Create from scratch** untuk masing-masing:

**Policy 1: Public Read**
- Policy name: `Public can read product images`
- Allowed operation: `SELECT`
- Target roles: `anon, authenticated`
- Using expression: `bucket_id = 'product-images'`

**Policy 2: Admin Insert**
- Policy name: `Admin can upload product images`
- Allowed operation: `INSERT`
- Target roles: `authenticated`
- With check expression:
  ```sql
  bucket_id = 'product-images' AND EXISTS (SELECT 1 FROM admin_users WHERE id = auth.uid())
  ```

**Policy 3: Admin Update**
- Policy name: `Admin can update product images`
- Allowed operation: `UPDATE`
- Target roles: `authenticated`
- Using expression:
  ```sql
  bucket_id = 'product-images' AND EXISTS (SELECT 1 FROM admin_users WHERE id = auth.uid())
  ```

**Policy 4: Admin Delete**
- Policy name: `Admin can delete product images`
- Allowed operation: `DELETE`
- Target roles: `authenticated`
- Using expression:
  ```sql
  bucket_id = 'product-images' AND EXISTS (SELECT 1 FROM admin_users WHERE id = auth.uid())
  ```

Alternatif via Supabase CLI:
```bash
supabase storage policies create product-images --public-read
supabase storage policies create product-images --insert "bucket_id = 'product-images' AND EXISTS (SELECT 1 FROM admin_users WHERE id = auth.uid())"
supabase storage policies create product-images --update "bucket_id = 'product-images' AND EXISTS (SELECT 1 FROM admin_users WHERE id = auth.uid())"
supabase storage policies create product-images --delete "bucket_id = 'product-images' AND EXISTS (SELECT 1 FROM admin_users WHERE id = auth.uid())"
```

## 6. Konfigurasi Authentication

Pengunjung bisa mendaftar/masuk di `/daftar` dan `/masuk` (email + kata sandi).
Admin juga bisa masuk di `/masuk`; tombol **Panel Admin** muncul di header.

Di dashboard Supabase: **Authentication** → **URL Configuration**

### Site URL
- Production: `https://affiliatewebsite-tau.vercel.app` (atau domain Anda)
- Development lokal: `http://localhost:3000`

### Redirect URLs
Tambahkan (tautan di email konfirmasi akan diarahkan ke sini):
- `https://affiliatewebsite-tau.vercel.app/auth/callback`
- `https://*-mohammad-alfin-safaats-projects.vercel.app/**` (preview Vercel)
- `http://localhost:3000/auth/callback` (development)

### Konfirmasi Email (Authentication → Sign In / Providers → Email)
- **Confirm email = ON** (default): pengunjung harus klik tautan di email sebelum bisa masuk.
  Email bawaan Supabase dibatasi ±2 email/jam di paket gratis — untuk banyak pendaftar,
  pasang SMTP sendiri (Authentication → Emails → SMTP Settings, mis. Resend/Brevo).
- **Confirm email = OFF**: pendaftar langsung masuk tanpa email konfirmasi (lebih mudah,
  tetapi alamat email tidak diverifikasi).

## 7. Environment Variables Lokal

Buat file `.env.local` di root project:
```env
NEXT_PUBLIC_SUPABASE_URL=your-project-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
NEXT_PUBLIC_SITE_URL=http://localhost:3000
ADMIN_EMAIL=admin@domain-anda.com
```

## 8. Verifikasi Setup

Jalankan development server:
```bash
npm run dev
```

Test:
1. Buka `http://localhost:3000` → Halaman katalog harus tampil
2. Buka `http://localhost:3000/admin/login` → Login dengan kredensial admin
3. Coba tambah produk di `/admin/produk/tambah`

## 9. Deployment ke Vercel

1. Push ke GitHub
2. Import project di Vercel
3. Tambahkan Environment Variables di Vercel:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `NEXT_PUBLIC_SITE_URL` = URL production Vercel
   - `ADMIN_EMAIL`
4. Update Supabase Auth Settings:
   - Site URL = URL production Vercel
   - Redirect URLs = URL production + `/auth/callback`
5. Deploy

## Keterbatasan Paket Gratis Supabase

- **Database**: 500 MB
- **Bandwidth**: 2 GB/bulan
- **Storage**: 1 GB
- **Auth**: 50.000 MAU (Monthly Active Users)
- **Realtime**: 200 concurrent connections
- **Edge Functions**: 500.000 invocations/bulan

Untuk katalog affiliate dengan traffic sedang, paket gratis biasanya cukup. Monitor usage di dashboard Supabase.

## Troubleshooting

### "Invalid API key" error
- Pastikan `NEXT_PUBLIC_SUPABASE_ANON_KEY` benar
- Restart dev server setelah ubah `.env.local`

### Login admin tidak काम
- Pastikan user ada di tabel `admin_users` (bukan hanya auth.users)
- Cek RLS policies sudah jalan
- Pastikan middleware.ts ada dan berfungsi

### Gambar tidak upload
- Cek bucket `product-images` sudah public
- Cek policy storage: admin bisa INSERT/UPDATE/DELETE
- Cek ukuran file < 5 MB dan tipe JPEG/PNG/WebP

### Build error di Vercel
- Pastikan semua env variables diset di Vercel
- Cek `NEXT_PUBLIC_SITE_URL` pakai URL production (https://...)