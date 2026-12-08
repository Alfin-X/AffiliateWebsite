# CYB Produk - Katalog Produk Affiliate

Website katalog produk affiliate dengan tagline **"Cek, Yakin, Beli Produk"**. Menampilkan rekomendasi produk dengan tautan affiliate ke berbagai marketplace (Shopee, Tokopedia, Lazada, dll.), dibangun dengan Next.js 16, Supabase, dan Tailwind CSS v4.

## 🚀 Fitur

### Halaman Publik
- **Beranda** (`/`) - Pencarian (`?q=`), filter kategori (`?kategori=`), grid produk, pagination (`?halaman=`). Semua filter berbasis URL sehingga bisa dibagikan.
- **Detail Produk** (`/produk/[slug]`) - Galeri gambar, informasi produk, tautan marketplace, tombol bagikan, produk terkait, dan pengungkapan affiliate.
- **Masuk / Daftar** (`/masuk`, `/daftar`) - Akun pengunjung (email + kata sandi). Katalog tetap bisa dilihat tanpa login.
- **Lonceng Notifikasi** - Pengunjung yang login menerima pengumuman admin dan notifikasi otomatis saat produk baru dipublikasikan.
- **Rating & Ulasan** - Pengunjung yang login bisa memberi bintang 1–5 + teks opsional (1 ulasan per produk, bisa diedit/dihapus).
  Ringkasan bintang ala marketplace, balasan admin, rating di kartu produk, dan urutan "Rating tertinggi" di katalog.
  Butuh migrasi `supabase/migrations/006_product_reviews.sql`.

### Panel Admin (`/admin`)
- **Login** (`/admin/login`) - Email/password via Supabase Auth, hanya untuk user yang terdaftar di tabel `admin_users`
- **Dashboard** - Statistik total produk, kategori, produk unggulan, dan draft
- **Kelola Produk** - Tambah, edit, hapus, filter (kategori/status/unggulan), pencarian, pagination
- **Kelola Kategori** - Tambah, edit, hapus kategori
- **Import Excel** (`/admin/produk/import`) - Tambah/perbarui banyak produk sekaligus dari file `.xlsx`/`.csv`:
  unduh template (atau semua produk untuk edit massal) → upload → pratinjau (Baru / Perbarui / Error) → simpan.
  Nama produk yang sama = diperbarui, kategori baru dibuat otomatis, maks. 500 produk per file,
  dan pengunjung hanya menerima **1 notifikasi ringkasan**. Domain gambar yang diizinkan diatur di `src/config/image-hosts.ts`.
- **Ulasan** (`/admin/ulasan`) - Balas, sembunyikan/tampilkan, dan hapus ulasan pengunjung; saring per status, bintang, atau nama produk
- **Notifikasi** (`/admin/notifikasi`) - Kirim pengumuman ke pengunjung, lihat & hapus riwayat
- **Upload Gambar** - Validasi maks. 5MB (JPEG/PNG/WebP), urutkan, pilih gambar utama
- **Editor Tautan Marketplace** - Shopee, Tokopedia, TikTok Shop, Lazada, Blibli, Bukalapak, Amazon & lainnya; hingga 10 tautan per produk

### Teknis
- Metadata SEO, Open Graph & Twitter Card (gambar OG dibuat otomatis lewat `opengraph-image.tsx`)
- Favicon, ikon PWA, apple-icon, dan web manifest dibuat otomatis dari `src/config/brand.ts`
- Responsif mobile-first, dukungan dark mode (`prefers-color-scheme`)
- Row Level Security (RLS) Supabase untuk keamanan data

## 🛠 Stack Teknologi

| Layer | Teknologi |
|-------|-----------|
| Framework | Next.js 16 (App Router, Server Components, Server Actions, Turbopack) |
| Language | TypeScript (strict mode) |
| Styling | Tailwind CSS v4 |
| Database | Supabase (PostgreSQL, Auth, Storage, RLS) |
| Forms | react-hook-form + @hookform/resolvers + zod |
| Utilities | slugify, date-fns, lucide-react, sortablejs, clsx + tailwind-merge |
| Deployment | Vercel |

## 📦 Instalasi

### Prasyarat
- Node.js 20+
- Akun Supabase (project baru)

### Langkah-langkah

1. **Clone & install**
```bash
git clone https://github.com/Alfin-X/AffiliateWebsite.git
cd AffiliateWebsite
npm install
```

2. **Environment variables** - salin `.env.example` menjadi `.env.local` lalu isi:
```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
NEXT_PUBLIC_SITE_URL=http://localhost:3000
ADMIN_EMAIL=admin@domain-anda.com
```

3. **Setup database Supabase** - jalankan file migrasi di folder `supabase/migrations/` secara berurutan (lihat [SUPABASE_SETUP.md](./SUPABASE_SETUP.md) untuk panduan lengkap):
   - `001_initial_schema.sql` - tabel & index
   - `002_rls_policies.sql` - RLS policies
   - `003_storage_policies.sql` - bucket `product-images`
   - `004_seed_data.sql` - (opsional) data demo

4. **Buat admin pertama**
```bash
node scripts/create-admin.js "password-yang-kuat"
```
Script ini membuat user di Supabase Auth (email dari `ADMIN_EMAIL`) dan menambahkannya ke tabel `admin_users`.

5. **Jalankan development server**
```bash
npm run dev
```
Buka http://localhost:3000 (admin: http://localhost:3000/admin/login)

## 📁 Struktur Proyek

```
src/
├── app/
│   ├── page.tsx                        # Beranda (katalog + pencarian + filter)
│   ├── produk/[slug]/page.tsx          # Detail produk
│   ├── admin/
│   │   ├── login/page.tsx              # Login admin (tidak dilindungi)
│   │   └── (dashboard)/                # Route group halaman admin yang dilindungi
│   │       ├── layout.tsx              # Cek sesi admin + header navigasi
│   │       ├── page.tsx                # Dashboard
│   │       ├── produk/page.tsx         # Daftar produk
│   │       ├── produk/tambah/page.tsx  # Tambah produk
│   │       ├── produk/[id]/edit/page.tsx # Edit produk
│   │       └── kategori/page.tsx       # Kelola kategori
│   ├── api/admin/produk/[id]/route.ts  # API hapus produk
│   ├── layout.tsx                      # Root layout + metadata
│   ├── opengraph-image.tsx             # Gambar OG otomatis
│   ├── icon.tsx / apple-icon.tsx       # Ikon otomatis
│   ├── manifest.ts                     # Web manifest (PWA)
│   └── globals.css                     # Tailwind v4 @theme config
├── components/
│   ├── products/                       # Komponen halaman publik
│   ├── admin/                          # Komponen panel admin
│   └── ui/                             # Komponen UI reusable
├── lib/
│   ├── actions/                        # Server Actions
│   │   ├── admin.ts                    # CRUD admin
│   │   ├── auth.ts                     # Login/logout/sesi
│   │   ├── products.ts                 # Query produk publik
│   │   └── upload.ts                   # Upload gambar
│   ├── supabase/                       # Supabase clients (browser & server)
│   └── utils.ts                        # Helper (cn, formatDate, dll.)
├── config/brand.ts                     # Konfigurasi brand
├── types/database.ts                   # TypeScript types
└── proxy.ts                            # Refresh sesi Supabase untuk /admin (pengganti middleware di Next.js 16)
```

## 🎨 Kustomisasi Brand

Edit `src/config/brand.ts`:
```typescript
export const brandConfig = {
  name: 'CYB Produk',
  tagline: 'Cek, Yakin, Beli Produk',
  description: 'Katalog rekomendasi produk affiliate ...',
  primaryColor: '#10b981',
  url: process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000',
  affiliateDisclosure: '...',
};
```
Nama, tagline, dan warna di sini otomatis dipakai untuk metadata, gambar OG, ikon, dan manifest.

## 🗄 Skema Database (Ringkas)

```sql
categories:                id, name, slug, created_at, updated_at
products:                  id, name, slug, category_id, short_description, is_featured, is_published, created_at, updated_at
product_images:            id, product_id, url, alt_text, sort_order, is_primary, created_at
product_marketplace_links: id, product_id, platform, label, url, sort_order, created_at
admin_users:               id (FK auth.users), email, created_at
```

## 🔐 Keamanan (RLS Policies)

- **Public read** untuk kategori, produk yang sudah terbit, serta gambar & tautan dari produk terbit
- **Admin only** (user di tabel `admin_users`) untuk menulis semua tabel konten
- **Storage** bucket `product-images`: publik read, admin write
- **Auth** email/password dengan sesi berbasis cookie

## 📝 Scripts

```bash
npm run dev       # Development server (Turbopack)
npm run build     # Production build
npm run start     # Production server
npm run lint      # ESLint
npm run typecheck # Cek TypeScript
```

## 🚀 Deploy ke Vercel

1. Push ke GitHub
2. Import project di Vercel
3. Set environment variables:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `NEXT_PUBLIC_SITE_URL` (URL production)
4. Update Supabase Auth: Site URL & Redirect URLs ke URL production
5. Deploy

## 📄 Lisensi

MIT License - bebas digunakan untuk keperluan pribadi maupun komersial.
