import { NextResponse, type NextRequest } from 'next/server';
import writeXlsxFile, { type SheetData, type Cell } from 'write-excel-file/node';
import { requireAdmin, UnauthorizedError } from '@/lib/auth/session';
import { IMPORT_COLUMNS, IMAGE_COLUMN_COUNT, type ColumnKey } from '@/lib/import/products';
import { getMarketplace } from '@/config/marketplaces';

const HEADER_STYLE = {
  fontWeight: 'bold' as const,
  backgroundColor: '#059669',
  textColor: '#FFFFFF',
  alignVertical: 'center' as const,
  height: 24,
};

const REQUIRED_HEADER_STYLE = { ...HEADER_STYLE, backgroundColor: '#047857' };

function headerRow(): Cell[] {
  return IMPORT_COLUMNS.map((col) => ({
    value: col.required ? `${col.header} *` : col.header,
    ...(col.required ? REQUIRED_HEADER_STYLE : HEADER_STYLE),
  }));
}

type ProductRow = {
  name: string;
  short_description: string | null;
  is_featured: boolean;
  is_published: boolean;
  category: { name: string } | { name: string }[] | null;
  images: Array<{ url: string; sort_order: number; is_primary: boolean }> | null;
  marketplace_links: Array<{ platform: string; url: string; sort_order: number }> | null;
};

/**
 * GET /api/admin/import/template          → template kosong
 * GET /api/admin/import/template?isi=produk → berisi semua produk (untuk edit massal)
 */
export async function GET(request: NextRequest) {
  let supabase;
  try {
    ({ supabase } = await requireAdmin());
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      return NextResponse.json({ error: 'Hanya admin yang bisa mengunduh template.' }, { status: 401 });
    }
    throw error;
  }

  const withProducts = request.nextUrl.searchParams.get('isi') === 'produk';

  // ---------- Sheet "Produk" ----------
  const productSheet: SheetData = [headerRow()];

  if (withProducts) {
    const { data, error } = await supabase
      .from('products')
      .select(
        'name, short_description, is_featured, is_published, category:categories(name), images:product_images(url, sort_order, is_primary), marketplace_links:product_marketplace_links(platform, url, sort_order)'
      )
      .order('name')
      .limit(5000);

    if (error) {
      return NextResponse.json({ error: 'Gagal mengambil data produk.' }, { status: 500 });
    }

    for (const p of (data ?? []) as ProductRow[]) {
      const category = Array.isArray(p.category) ? p.category[0] : p.category;
      const links = [...(p.marketplace_links ?? [])].sort((a, b) => a.sort_order - b.sort_order);
      const images = [...(p.images ?? [])].sort(
        (a, b) => Number(b.is_primary) - Number(a.is_primary) || a.sort_order - b.sort_order
      );

      const values: Partial<Record<ColumnKey, string>> = {
        name: p.name,
        category: category?.name ?? '',
        description: p.short_description ?? '',
        featured: p.is_featured ? 'Ya' : 'Tidak',
        published: p.is_published ? 'Ya' : 'Tidak',
      };
      for (const link of links) {
        const platform = getMarketplace(link.platform).value === 'amazon' ? 'other' : getMarketplace(link.platform).value;
        const key = `link_${platform}` as ColumnKey;
        if (!values[key]) values[key] = link.url;
      }
      images.slice(0, IMAGE_COLUMN_COUNT).forEach((img, i) => {
        values[`image_${i + 1}` as ColumnKey] = img.url;
      });

      productSheet.push(IMPORT_COLUMNS.map((col) => values[col.key] ?? null));
    }
  }

  // ---------- Sheet "Petunjuk" ----------
  const { data: categories } = await supabase.from('categories').select('name').order('name');

  const guide: SheetData = [
    [{ value: 'CARA MENGISI TEMPLATE IMPORT PRODUK', fontWeight: 'bold', fontSize: 14 }],
    ['1. Isi data di sheet "Produk". Satu baris = satu produk. Jangan ubah baris judul.'],
    ['2. Kolom bertanda * wajib diisi. Kolom lain boleh dikosongkan.'],
    ['3. Kalau "Nama Produk" sama persis dengan produk yang sudah ada, produk itu DIPERBARUI (bukan dibuat dobel).'],
    ['4. Untuk produk lama: kolom yang dikosongkan TIDAK mengubah data lama. Link yang diisi MENGGANTI semua link lama.'],
    ['5. Gambar: isi dengan link gambar (https://...). Gambar hanya DITAMBAHKAN, gambar lama tidak dihapus.'],
    ['6. Simpan sebagai .xlsx (atau .csv), lalu upload di Panel Admin → Produk → Import Excel.'],
    [`7. Maksimal 500 produk per file.`],
    [''],
    [{ value: 'PENJELASAN KOLOM', fontWeight: 'bold' }],
    [
      { value: 'Kolom', fontWeight: 'bold' },
      { value: 'Keterangan', fontWeight: 'bold' },
      { value: 'Contoh', fontWeight: 'bold' },
    ],
    ...IMPORT_COLUMNS.map((col) => [col.required ? `${col.header} *` : col.header, col.help, col.example || null]),
    [''],
    [{ value: 'KATEGORI YANG SUDAH ADA', fontWeight: 'bold' }],
    ...((categories ?? []).length > 0
      ? (categories ?? []).map((c) => [c.name as string])
      : [['(belum ada kategori — akan dibuat otomatis)']]),
  ];

  const buffer = await writeXlsxFile([
    {
      sheet: 'Produk',
      data: productSheet,
      stickyRowsCount: 1,
      columns: IMPORT_COLUMNS.map((col) => ({ width: col.width })),
    },
    {
      sheet: 'Petunjuk',
      data: guide,
      columns: [{ width: 28 }, { width: 100 }, { width: 45 }],
    },
  ]).toBuffer();

  const date = new Date().toISOString().slice(0, 10);
  const filename = withProducts ? `produk-${date}.xlsx` : 'template-import-produk.xlsx';

  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Cache-Control': 'no-store',
    },
  });
}
