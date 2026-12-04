# TemuPilihan - Katalog Produk Affiliate

Website katalog produk affiliate dengan tagline **"Temukan pilihan yang pas buat kamu"**. Menampilkan produk dari berbagai marketplace dengan tautan affiliate, dibangun dengan Next.js 15, Supabase, dan Tailwind CSS v4.

## 🚀 Fitur Utama

### Halaman Publik
- **Beranda** - Hero section, pencarian, filter kategori, grid produk responsif (2 kolom mobile, 3 tablet, 4-5 desktop)
- **Detail Produk** - Galeri gambar fullscreen, informasi produk, tautan marketplace berbasis platform, produk terkait, pengungkapan affiliate
- **Kategori** - Daftar produk per kategori dengan SEO-friendly URL
- **Pencarian** - Berbasis URL state untuk link yang bisa dibagikan

### Panel Admin
- **Dashboard** - Statistik produk, kategori, produk unggulan, draft
- **Kelola Produk** - CRUD lengkap dengan tabel, filter, pencarian, pagination
- **Kelola Kategori** - Hierarki kategori dengan drag-drop visual
- **Upload Gambar** - Drag & drop, validasi 5MB (JPEG/PNG/WebP), urutkan, pilih gambar utama
- **Editor Tautan Marketplace** - Platform-specific styling, hingga 10 tautan per produk

### Teknis
- **SEO Optimal** - Metadata dinamis, Open Graph, Twitter Cards, JSON-LD Product schema, sitemap.xml, robots.txt
- **Responsif Mobile-First** - Breakpoints: 640px, 768px, 1024px, 1280px, 1536px
- **Aksesibilitas** - ARIA labels, keyboard navigation, focus visible, skip links
- **Dark Mode** - Dukungan `prefers-color-scheme` dengan variabel CSS
- **PWA Ready** - Web manifest, icons, service worker ready

## 🛠 Stack Teknologi

| Layer | Teknologi |
|-------|-----------|
| Framework | Next.js 15 (App Router, Server Components, Server Actions) |
| Language | TypeScript (strict mode) |
| Styling | Tailwind CSS v4 (@tailwindcss/turbopack, @theme config) |
| Database | Supabase (PostgreSQL, Auth, Storage, RLS) |
| Forms | react-hook-form + @hookform/resolvers + zod |
| Utilities | slugify, date-fns, lucide-react, cn (clsx + tailwind-merge) |
| Deployment | Vercel |

## 📦 Instalasi

### Prasyarat
- Node.js 20+
- npm / pnpm / yarn
- Akun Supabase (project baru)

### Langkah-langkah

1. **Clone & Install**
```bash
git clone https://github.com/Alfin-X/AffiliateWebsite.git
cd cyb-produk
npm install
```

2. **Setup Environment Variables**
Buat file `.env.local`:
```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

# App
NEXT_PUBLIC_APP_URL=http://localhost:3000
NEXT_PUBLIC_APP_NAME=TemuPilihan
```

3. **Setup Database Supabase**
Jalankan migrasi SQL di Supabase SQL Editor (lihat `supabase/schema.sql`):
- Tabel: `categories`, `products`, `product_images`, `product_marketplace_links`, `profiles`, `admin_users`
- RLS policies untuk keamanan
- Bucket storage `product-images` dengan policy publik read

4. **Setup Admin User**
```sql
-- Di Supabase SQL Editor
INSERT INTO auth.users (id, email, encrypted_password, email_confirmed_at, created_at, updated_at, raw_app_meta_data, raw_user_meta_data)
VALUES (gen_random_uuid(), 'admin@domain.com', crypt('password123', gen_salt('bf')), now(), now(), now(), '{"provider":"email","providers":["email"]}', '{}');

-- Ambil ID user yang baru dibuat, lalu:
INSERT INTO admin_users (id, role) VALUES ('user-id-dari-atas', 'admin');
INSERT INTO profiles (id, email, full_name) VALUES ('user-id-dari-atas', 'admin@domain.com', 'Admin');
```

5. **Jalankan Development**
```bash
npm run dev
```
Buka http://localhost:3000

## 📁 Struktur Proyek

```
src/
├── app/
│   ├── (public)/
│   │   ├── page.tsx                    # Beranda
│   │   ├── produk/[slug]/page.tsx      # Detail produk
│   │   ├── kategori/[slug]/page.tsx    # Produk per kategori
│   │   └── cari/page.tsx               # Hasil pencarian
│   ├── admin/
│   │   ├── login/page.tsx              # Login admin
│   │   ├── layout.tsx                  # Layout admin dengan sidebar
│   │   ├── page.tsx                    # Dashboard
│   │   ├── produk/page.tsx             # Daftar produk
│   │   ├── produk/tambah/page.tsx      # Tambah produk
│   │   ├── produk/[id]/edit/page.tsx   # Edit produk
│   │   └── kategori/page.tsx           # Kelola kategori
│   ├── api/
│   │   └── admin/produk/[id]/route.ts  # API hapus produk
│   ├── layout.tsx                      # Root layout + metadata
│   ├── globals.css                     # Tailwind v4 @theme config
│   └── not-found.tsx                   # 404 page
├── components/
│   ├── products/                       # Komponen halaman publik
│   ├── admin/                          # Komponen panel admin
│   └── ui/                             # Komponen UI reusable
├── lib/
│   ├── actions/                        # Server Actions
│   │   ├── admin.ts                    # Admin CRUD
│   │   ├── auth.ts                     # Login/logout
│   │   ├── products.ts                 # Public product queries
│   │   └── upload.ts                   # Upload gambar
│   ├── supabase/                       # Supabase clients
│   └── utils.ts                        # cn, formatDate, generateSlug
├── config/
│   └── brand.ts                        # Konfigurasi brand
└── types/
    └── database.ts                     # TypeScript types
```

## 🎨 Kustomisasi Brand

Edit `src/config/brand.ts`:
```typescript
export const brandConfig = {
  name: 'TemuPilihan',
  tagline: 'Temukan pilihan yang pas buat kamu',
  url: 'https://temupilihan.com',
  description: 'Katalog produk affiliate terpercaya...',
  ogImage: '/og-default.png',
  themeColor: '#10b981', // Emerald
};
```

Warna di `src/app/globals.css` (@theme):
```css
@theme {
  --color-primary-500: #10b981;  /* Emerald utama */
  --color-primary-600: #059669;
  --color-primary-700: #047857;
}
```

## 🗄 Skema Database (Ringkas)

```sql
-- Kategori (hierarki)
categories: id, name, slug, description, parent_id, is_active, sort_order

-- Produk
products: id, name, slug, category_id, short_description, is_featured, is_published

-- Gambar Produk
product_images: id, product_id, url, alt_text, sort_order, is_primary

-- Tautan Marketplace
product_marketplace_links: id, product_id, platform, label, url, sort_order

-- Admin
admin_users: id (FK auth.users), role (admin/editor)
profiles: id, email, full_name, avatar_url
```

## 🔐 Keamanan (RLS Policies)

- **Public read** pada produk terbit, kategori aktif, gambar, tautan marketplace
- **Admin only** write pada semua tabel konten
- **Storage** bucket `product-images` publik read, admin write
- **Auth** email/password dengan session management via cookies

## 📝 Scripts

```bash
npm run dev       # Development server (Turbopack)
npm run build     # Production build
npm run start     # Production server
npm run lint      # ESLint
npm run typecheck # TypeScript check
```

## 🚀 Deploy ke Vercel

1. Push ke GitHub/GitLab/Bitbucket
2. Import project di Vercel
3. Set environment variables:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `NEXT_PUBLIC_APP_URL` (URL Vercel production)
4. Deploy

## 📄 Lisensi

MIT License - bebas digunakan untuk keperluan pribadi maupun komersial.

---

**Dibangun dengan ❤️ menggunakan Next.js, Supabase, dan Tailwind CSS** 
