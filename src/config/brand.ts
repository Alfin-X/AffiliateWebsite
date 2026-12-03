export const brandConfig = {
  name: 'TemuPilihan',
  tagline: 'Temukan pilihan yang pas buat kamu.',
  description: 'Katalog rekomendasi produk affiliate dari berbagai kategori. Cek, yakin, beli produknya.',
  primaryColor: '#10b981', // emerald-500
  primaryColorDark: '#059669', // emerald-600
  primaryColorLight: '#d1fae5', // emerald-100
  url: process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000',
  affiliateDisclosure: 'Sebagian tautan di website ini adalah tautan affiliate. Saya dapat menerima komisi dari pembelian melalui tautan tersebut tanpa biaya tambahan untuk kamu.',
} as const;

export type BrandConfig = typeof brandConfig;