// Domain gambar yang boleh ditampilkan lewat next/image.
// Dipakai di next.config.ts (remotePatterns) DAN untuk memvalidasi link gambar
// saat Import Excel, supaya gambar dari domain lain tidak membuat halaman error.

export const ALLOWED_IMAGE_HOSTS: readonly string[] = [
  // Penyimpanan gambar website ini
  '*.supabase.co',
  // Shopee
  '*.susercontent.com',
  // Tokopedia
  'images.tokopedia.net',
  '*.tokopedia.net',
  // TikTok Shop
  '*.ibyteimg.com',
  '*.tiktokcdn.com',
  '*.tiktokcdn-us.com',
  // Lazada
  '*.slatic.net',
  '*.lazcdn.com',
  // Blibli
  'www.static-src.com',
  // Bukalapak
  '*.bukalapak.com',
  '*.bukalapak.id',
  // Data contoh lama
  'via.placeholder.com',
];

/**
 * Cocokkan hostname dengan pola. "*.contoh.com" cocok untuk "a.contoh.com" dan
 * "a.b.contoh.com" (sama seperti `**.` di next/image), tetapi tidak "contoh.com".
 */
export function hostMatches(hostname: string, pattern: string): boolean {
  const host = hostname.toLowerCase();
  const p = pattern.toLowerCase();
  if (p.startsWith('*.')) {
    const suffix = p.slice(1); // ".contoh.com"
    return host.endsWith(suffix) && host.length > suffix.length;
  }
  return host === p;
}

export function isAllowedImageUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:') return false;
    return ALLOWED_IMAGE_HOSTS.some((pattern) => hostMatches(parsed.hostname, pattern));
  } catch {
    return false;
  }
}

/** Format untuk next.config.ts → images.remotePatterns */
export function toRemotePatterns() {
  return ALLOWED_IMAGE_HOSTS.map((pattern) => ({
    protocol: 'https' as const,
    // next/image: "*" = satu subdomain, "**" = berapa pun subdomain
    hostname: pattern.startsWith('*.') ? `**${pattern.slice(1)}` : pattern,
  }));
}
