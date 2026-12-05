import { SiteHeader } from '@/components/site/SiteHeader';

// Halaman publik: katalog tetap bisa dilihat siapa saja tanpa login.
// Header menampilkan tombol Masuk/Daftar atau lonceng notifikasi + menu akun.
export default function PublicLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <>
      <SiteHeader />
      <div className="flex-1">{children}</div>
    </>
  );
}
