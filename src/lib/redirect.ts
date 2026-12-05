/**
 * Pastikan tujuan redirect adalah path internal (mis. "/produk/abc").
 * Mencegah "open redirect" ke situs lain seperti "//evil.com" atau "https://evil.com".
 */
export function safeRedirectPath(value: string | null | undefined, fallback = '/'): string {
  if (!value) return fallback;
  if (!value.startsWith('/') || value.startsWith('//') || value.startsWith('/\\')) return fallback;
  // Tolak karakter kontrol / baris baru
  if (/[\u0000-\u001f]/.test(value)) return fallback;
  return value;
}
