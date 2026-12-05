export const PRODUCT_IMAGES_BUCKET = 'product-images';

/**
 * Ambil path file di Supabase Storage dari public URL-nya.
 *
 * Contoh:
 *   https://xxx.supabase.co/storage/v1/object/public/product-images/abc/123.webp
 *   → "abc/123.webp"
 *
 * Mengembalikan null kalau URL bukan file dari bucket tersebut
 * (misalnya gambar contoh dari situs lain).
 */
export function getStoragePathFromPublicUrl(
  url: string,
  bucket: string = PRODUCT_IMAGES_BUCKET
): string | null {
  let pathname: string;
  try {
    pathname = new URL(url).pathname;
  } catch {
    return null;
  }

  const marker = `/storage/v1/object/public/${bucket}/`;
  const index = pathname.indexOf(marker);
  if (index === -1) return null;

  const path = pathname.slice(index + marker.length);
  if (!path) return null;

  try {
    return decodeURIComponent(path);
  } catch {
    return path;
  }
}
