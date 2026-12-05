// Logika Import Excel produk yang tidak bergantung pada database:
// definisi kolom, membaca baris, dan validasi. Dipakai oleh server action
// (src/lib/import/server.ts) dan route template.

import { MARKETPLACES, defaultLinkLabel } from '@/config/marketplaces';
import { isAllowedImageUrl } from '@/config/image-hosts';
import { isValidUrl } from '@/lib/utils';

export const MAX_IMPORT_ROWS = 500;
export const MAX_IMPORT_FILE_BYTES = 3 * 1024 * 1024; // 3 MB
export const MAX_IMAGES_PER_PRODUCT = 10;
export const IMAGE_COLUMN_COUNT = 5;

// Marketplace yang punya kolom sendiri di template (Amazon tidak, cukup "Lainnya")
const LINK_PLATFORMS = ['shopee', 'tokopedia', 'tiktok', 'lazada', 'blibli', 'bukalapak', 'other'] as const;

export type ColumnKey =
  | 'name'
  | 'category'
  | 'description'
  | `link_${(typeof LINK_PLATFORMS)[number]}`
  | `image_${number}`
  | 'featured'
  | 'published';

export interface ImportColumn {
  key: ColumnKey;
  header: string;
  required?: boolean;
  aliases?: string[];
  width: number;
  help: string;
  example: string;
}

export const IMPORT_COLUMNS: readonly ImportColumn[] = [
  {
    key: 'name',
    header: 'Nama Produk',
    required: true,
    aliases: ['nama', 'name', 'produk', 'product', 'product name'],
    width: 40,
    help: 'Wajib. Kalau nama sama persis dengan produk yang sudah ada, produk itu akan DIPERBARUI.',
    example: 'Xiaomi Redmi Note 13 8/256GB',
  },
  {
    key: 'category',
    header: 'Kategori',
    required: true,
    aliases: ['category', 'kategori produk'],
    width: 20,
    help: 'Wajib. Kalau kategori belum ada di website, akan dibuat otomatis.',
    example: 'Smartphone',
  },
  {
    key: 'description',
    header: 'Deskripsi Singkat',
    aliases: ['deskripsi', 'description', 'keterangan'],
    width: 50,
    help: 'Opsional, maksimal 500 karakter. Kosong = tidak diubah (untuk produk lama).',
    example: 'HP 5G dengan kamera 108MP dan baterai 5000mAh.',
  },
  ...LINK_PLATFORMS.map((platform) => {
    const label = MARKETPLACES.find((m) => m.value === platform)?.label ?? platform;
    return {
      key: `link_${platform}` as ColumnKey,
      header: `Link ${label}`,
      aliases: platform === 'tiktok' ? ['link tiktok', 'tiktok', 'tiktok shop'] : [label],
      width: 32,
      help:
        platform === 'other'
          ? 'Opsional. Link affiliate dari toko/marketplace lain.'
          : `Opsional. Link affiliate ${label}. Diawali https://`,
      example: platform === 'shopee' ? 'https://s.shopee.co.id/contoh' : '',
    };
  }),
  ...Array.from({ length: IMAGE_COLUMN_COUNT }, (_, i) => ({
    key: `image_${i + 1}` as ColumnKey,
    header: `Gambar ${i + 1}`,
    aliases: [`link gambar ${i + 1}`, `image ${i + 1}`, `foto ${i + 1}`, ...(i === 0 ? ['gambar', 'image', 'foto'] : [])],
    width: 32,
    help:
      i === 0
        ? 'Opsional. Link gambar (klik kanan foto produk di marketplace → "Salin alamat gambar"). Gambar 1 = gambar utama.'
        : 'Opsional. Link gambar tambahan.',
    example: i === 0 ? 'https://down-id.img.susercontent.com/file/contoh' : '',
  })),
  {
    key: 'featured',
    header: 'Pilihan (Ya/Tidak)',
    aliases: ['pilihan', 'featured', 'unggulan', 'produk pilihan'],
    width: 18,
    help: 'Opsional. "Ya" = tampil sebagai Produk Pilihan. Kosong = Tidak (produk baru) / tidak diubah (produk lama).',
    example: 'Tidak',
  },
  {
    key: 'published',
    header: 'Terbitkan (Ya/Tidak)',
    aliases: ['terbitkan', 'terbit', 'publish', 'published', 'publikasikan', 'status'],
    width: 20,
    help: 'Opsional. "Ya" = langsung tampil di website (wajib punya minimal 1 link). Kosong = Draft (produk baru) / tidak diubah (produk lama).',
    example: 'Ya',
  },
];

/** "Pilihan (Ya/Tidak)" → "pilihan", "Link TikTok Shop" → "linktiktokshop" */
export function normalizeHeader(value: string): string {
  return value
    .toLowerCase()
    .replace(/\(.*?\)/g, '')
    .replace(/\*/g, '')
    .replace(/[^a-z0-9]/g, '');
}

/** Nama untuk mencocokkan produk/kategori: abaikan besar-kecil huruf & spasi ganda */
export function normalizeName(value: string): string {
  return value.trim().replace(/\s+/g, ' ').toLowerCase();
}

export type RawCell = string | number | boolean | Date | null | undefined;

export function cellToString(value: RawCell): string {
  if (value === null || value === undefined) return '';
  if (value instanceof Date) return value.toISOString();
  if (typeof value === 'boolean') return value ? 'Ya' : 'Tidak';
  return String(value).trim();
}

export interface RawImportRow {
  /** Nomor baris di Excel (1 = baris judul) */
  rowNumber: number;
  values: Partial<Record<ColumnKey, string>>;
}

export interface ParsedSheet {
  rows: RawImportRow[];
  /** Kesalahan yang membuat file tidak bisa diproses sama sekali */
  fileErrors: string[];
  /** Kolom yang tidak dikenali (diabaikan) */
  ignoredHeaders: string[];
}

/** Ubah isi sheet (baris × kolom) menjadi daftar baris produk. */
export function parseSheetRows(data: RawCell[][]): ParsedSheet {
  const lookup = new Map<string, ColumnKey>();
  for (const col of IMPORT_COLUMNS) {
    lookup.set(normalizeHeader(col.header), col.key);
    for (const alias of col.aliases ?? []) lookup.set(normalizeHeader(alias), col.key);
  }

  // Cari baris judul di 10 baris pertama (baris yang memuat kolom "Nama Produk")
  let headerIndex = -1;
  let columnMap: Array<ColumnKey | null> = [];
  for (let i = 0; i < Math.min(10, data.length); i++) {
    const mapped = (data[i] || []).map((cell) => lookup.get(normalizeHeader(cellToString(cell))) ?? null);
    if (mapped.includes('name')) {
      headerIndex = i;
      columnMap = mapped;
      break;
    }
  }

  if (headerIndex === -1) {
    return {
      rows: [],
      fileErrors: [
        'Baris judul tidak ditemukan. Pastikan baris pertama berisi judul kolom seperti "Nama Produk" dan "Kategori" (gunakan template).',
      ],
      ignoredHeaders: [],
    };
  }

  const fileErrors: string[] = [];
  for (const col of IMPORT_COLUMNS) {
    if (col.required && !columnMap.includes(col.key)) {
      fileErrors.push(`Kolom wajib "${col.header}" tidak ditemukan.`);
    }
  }

  const ignoredHeaders = (data[headerIndex] || [])
    .map((cell, i) => (columnMap[i] ? '' : cellToString(cell)))
    .filter(Boolean);

  const rows: RawImportRow[] = [];
  for (let i = headerIndex + 1; i < data.length; i++) {
    const values: RawImportRow['values'] = {};
    let hasValue = false;
    (data[i] || []).forEach((cell, colIndex) => {
      const key = columnMap[colIndex];
      if (!key) return;
      const text = cellToString(cell);
      if (text) {
        hasValue = true;
        // Kalau ada kolom ganda, pakai yang pertama terisi
        if (!values[key]) values[key] = text;
      }
    });
    if (hasValue) rows.push({ rowNumber: i + 1, values });
  }

  return { rows, fileErrors, ignoredHeaders };
}

const YES = new Set(['ya', 'y', 'yes', 'true', '1', 'iya', 'v', '✓', 'terbit', 'published']);
const NO = new Set(['tidak', 't', 'no', 'n', 'false', '0', 'tdk', 'draft', '-']);

/** "Ya" → true, "Tidak" → false, kosong → undefined, lainnya → null (tidak valid) */
export function parseYesNo(value: string | undefined): boolean | undefined | null {
  if (!value) return undefined;
  const v = value.trim().toLowerCase();
  if (YES.has(v)) return true;
  if (NO.has(v)) return false;
  return null;
}

export interface ImportLink {
  platform: string;
  label: string;
  url: string;
}

export interface ValidatedRow {
  rowNumber: number;
  name: string;
  category: string;
  /** undefined = kolom kosong (tidak diubah untuk produk lama) */
  description?: string;
  links: ImportLink[];
  images: string[];
  featured?: boolean;
  published?: boolean;
  errors: string[];
  warnings: string[];
}

/** Validasi satu baris tanpa melihat database. */
export function validateRow(raw: RawImportRow): ValidatedRow {
  const v = raw.values;
  const errors: string[] = [];
  const warnings: string[] = [];

  const name = (v.name ?? '').trim().replace(/\s+/g, ' ');
  const category = (v.category ?? '').trim().replace(/\s+/g, ' ');

  if (!name) errors.push('Nama produk kosong');
  else if (name.length < 2) errors.push('Nama produk minimal 2 karakter');
  else if (name.length > 200) errors.push('Nama produk maksimal 200 karakter');

  if (!category) errors.push('Kategori kosong');
  else if (category.length > 100) errors.push('Nama kategori maksimal 100 karakter');

  let description: string | undefined;
  if (v.description) {
    description = v.description.trim();
    if (description.length > 500) errors.push(`Deskripsi terlalu panjang (${description.length}/500 karakter)`);
  }

  const links: ImportLink[] = [];
  for (const platform of LINK_PLATFORMS) {
    const url = v[`link_${platform}`]?.trim();
    if (!url) continue;
    const label = MARKETPLACES.find((m) => m.value === platform)?.label ?? platform;
    if (!isValidUrl(url)) {
      errors.push(`Link ${label} tidak valid (harus diawali https://)`);
    } else {
      links.push({ platform, label: defaultLinkLabel(platform), url });
    }
  }

  const images: string[] = [];
  for (let i = 1; i <= IMAGE_COLUMN_COUNT; i++) {
    const url = v[`image_${i}`]?.trim();
    if (!url) continue;
    if (!isValidUrl(url)) {
      warnings.push(`Gambar ${i} dilewati: bukan link yang valid`);
    } else if (!isAllowedImageUrl(url)) {
      let host = url;
      try {
        host = new URL(url).hostname;
      } catch {}
      warnings.push(`Gambar ${i} dilewati: domain ${host} belum didukung`);
    } else if (!images.includes(url)) {
      images.push(url);
    }
  }

  const featured = parseYesNo(v.featured);
  if (featured === null) errors.push(`Kolom Pilihan berisi "${v.featured}" (isi Ya atau Tidak)`);

  const published = parseYesNo(v.published);
  if (published === null) errors.push(`Kolom Terbitkan berisi "${v.published}" (isi Ya atau Tidak)`);

  return {
    rowNumber: raw.rowNumber,
    name,
    category,
    description,
    links,
    images,
    featured: featured ?? undefined,
    published: published ?? undefined,
    errors,
    warnings,
  };
}

/** Tandai nama produk yang muncul lebih dari sekali di file yang sama. */
export function markDuplicateNames(rows: ValidatedRow[]): void {
  const firstRowByName = new Map<string, number>();
  for (const row of rows) {
    if (!row.name) continue;
    const key = normalizeName(row.name);
    const first = firstRowByName.get(key);
    if (first !== undefined) {
      row.errors.push(`Nama produk sama dengan baris ${first}`);
    } else {
      firstRowByName.set(key, row.rowNumber);
    }
  }
}

/** Buat slug unik: "nama-produk", lalu "nama-produk-2", "-3", dst. */
export function uniqueSlug(base: string, taken: Set<string>): string {
  const root = base || 'produk';
  let slug = root;
  let n = 2;
  while (taken.has(slug)) {
    slug = `${root}-${n}`;
    n++;
  }
  taken.add(slug);
  return slug;
}
