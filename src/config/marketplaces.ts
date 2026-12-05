// Daftar marketplace yang didukung. Dipakai oleh form produk, halaman produk,
// dan fitur Import Excel agar semuanya selalu konsisten.

export interface MarketplaceInfo {
  value: string;
  label: string;
  /** Warna ikon kecil di editor admin */
  color: string;
  /** Warna tombol "Beli di ..." di halaman produk */
  buttonClass: string;
}

export const MARKETPLACES: readonly MarketplaceInfo[] = [
  { value: 'shopee', label: 'Shopee', color: 'bg-orange-600', buttonClass: 'bg-orange-600 hover:bg-orange-700 text-white' },
  { value: 'tokopedia', label: 'Tokopedia', color: 'bg-green-600', buttonClass: 'bg-green-600 hover:bg-green-700 text-white' },
  { value: 'tiktok', label: 'TikTok Shop', color: 'bg-zinc-900', buttonClass: 'bg-zinc-900 hover:bg-black text-white dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-white' },
  { value: 'lazada', label: 'Lazada', color: 'bg-blue-700', buttonClass: 'bg-blue-700 hover:bg-blue-800 text-white' },
  { value: 'blibli', label: 'Blibli', color: 'bg-sky-600', buttonClass: 'bg-sky-600 hover:bg-sky-700 text-white' },
  { value: 'bukalapak', label: 'Bukalapak', color: 'bg-rose-700', buttonClass: 'bg-rose-700 hover:bg-rose-800 text-white' },
  { value: 'amazon', label: 'Amazon', color: 'bg-yellow-600', buttonClass: 'bg-yellow-600 hover:bg-yellow-700 text-white' },
  { value: 'other', label: 'Lainnya', color: 'bg-zinc-600', buttonClass: 'bg-zinc-600 hover:bg-zinc-700 text-white' },
];

const OTHER = MARKETPLACES[MARKETPLACES.length - 1];

export function getMarketplace(platform: string | null | undefined): MarketplaceInfo {
  const key = (platform || '').toLowerCase();
  return MARKETPLACES.find((m) => m.value === key) ?? OTHER;
}

/** Label tombol default, mis. "Beli di Shopee" */
export function defaultLinkLabel(platform: string): string {
  const info = getMarketplace(platform);
  return info.value === 'other' ? 'Beli Sekarang' : `Beli di ${info.label}`;
}
