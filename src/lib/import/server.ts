import 'server-only';

import type { SupabaseClient } from '@supabase/supabase-js';
import readXlsxFile from 'read-excel-file/node';
import { generateSlug } from '@/lib/utils';
import { parseCsv } from '@/lib/import/csv';
import {
  MAX_IMAGES_PER_PRODUCT,
  MAX_IMPORT_FILE_BYTES,
  MAX_IMPORT_ROWS,
  markDuplicateNames,
  normalizeName,
  parseSheetRows,
  uniqueSlug,
  validateRow,
  type RawCell,
  type ValidatedRow,
} from '@/lib/import/products';

// ============================================
// Tipe hasil (dikirim ke browser)
// ============================================

export type RowAction = 'create' | 'update' | 'error';

export interface PlannedRow extends ValidatedRow {
  action: RowAction;
  productId?: string;
  /** Nama produk seperti tersimpan di database (untuk produk yang diperbarui) */
  existingName?: string;
  categoryId?: string;
  categoryIsNew: boolean;
  /** Gambar yang benar-benar akan ditambahkan */
  newImages: string[];
  existingImageCount: number;
  /** Produk berubah dari belum terbit → terbit karena import ini */
  willPublishNow: boolean;
}

export interface ImportPlan {
  fileErrors: string[];
  ignoredHeaders: string[];
  rows: PlannedRow[];
  summary: {
    total: number;
    create: number;
    update: number;
    error: number;
    newCategories: string[];
  };
}

export interface ImportResult {
  created: number;
  updated: number;
  failed: Array<{ rowNumber: number; name: string; error: string }>;
  skipped: number;
  categoriesCreated: string[];
  notification: 'summary' | 'single' | 'none';
}

// ============================================
// Membaca file
// ============================================

export class ImportFileError extends Error {}

export async function readImportFile(file: File): Promise<RawCell[][]> {
  if (file.size === 0) throw new ImportFileError('File kosong.');
  if (file.size > MAX_IMPORT_FILE_BYTES) throw new ImportFileError('Ukuran file maksimal 3 MB.');

  const name = file.name.toLowerCase();

  if (name.endsWith('.csv') || file.type === 'text/csv') {
    return parseCsv(await file.text());
  }

  if (name.endsWith('.xls')) {
    throw new ImportFileError(
      'Format .xls (Excel lama) tidak didukung. Buka file di Excel → File → Save As → pilih "Excel Workbook (.xlsx)".'
    );
  }

  if (!name.endsWith('.xlsx')) {
    throw new ImportFileError('Format file tidak didukung. Gunakan file Excel (.xlsx) atau CSV (.csv).');
  }

  let sheets: Awaited<ReturnType<typeof readXlsxFile>>;
  try {
    sheets = await readXlsxFile(Buffer.from(await file.arrayBuffer()));
  } catch (error) {
    console.error('readXlsxFile:', error);
    throw new ImportFileError('File Excel tidak bisa dibaca. Pastikan file tidak rusak dan berformat .xlsx.');
  }

  // Pakai sheet "Produk" kalau ada, selain itu sheet pertama yang bukan "Petunjuk"
  const sheet =
    sheets.find((s) => s.sheet.trim().toLowerCase() === 'produk') ??
    sheets.find((s) => s.sheet.trim().toLowerCase() !== 'petunjuk') ??
    sheets[0];

  return (sheet?.data ?? []) as RawCell[][];
}

// ============================================
// Menyusun rencana import (belum menyimpan apa pun)
// ============================================

interface ExistingProduct {
  id: string;
  name: string;
  slug: string;
  is_published: boolean;
}

interface ExistingCategory {
  id: string;
  name: string;
  slug: string;
}

async function fetchAll<T>(
  query: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>
): Promise<T[]> {
  const pageSize = 1000;
  const all: T[] = [];
  for (let from = 0; ; from += pageSize) {
    const { data, error } = await query(from, from + pageSize - 1);
    if (error) throw new Error(error.message);
    all.push(...(data ?? []));
    if (!data || data.length < pageSize) break;
  }
  return all;
}

function chunk<T>(items: T[], size: number): T[][] {
  const result: T[][] = [];
  for (let i = 0; i < items.length; i += size) result.push(items.slice(i, i + size));
  return result;
}

export async function buildImportPlan(supabase: SupabaseClient, file: File): Promise<ImportPlan> {
  const emptyPlan = (fileErrors: string[], ignoredHeaders: string[] = []): ImportPlan => ({
    fileErrors,
    ignoredHeaders,
    rows: [],
    summary: { total: 0, create: 0, update: 0, error: 0, newCategories: [] },
  });

  let data: RawCell[][];
  try {
    data = await readImportFile(file);
  } catch (error) {
    if (error instanceof ImportFileError) return emptyPlan([error.message]);
    throw error;
  }

  const parsed = parseSheetRows(data);
  if (parsed.fileErrors.length > 0) return emptyPlan(parsed.fileErrors, parsed.ignoredHeaders);
  if (parsed.rows.length === 0) return emptyPlan(['Tidak ada baris produk di file ini.'], parsed.ignoredHeaders);
  if (parsed.rows.length > MAX_IMPORT_ROWS) {
    return emptyPlan(
      [`File berisi ${parsed.rows.length} produk. Maksimal ${MAX_IMPORT_ROWS} produk per file — bagi menjadi beberapa file.`],
      parsed.ignoredHeaders
    );
  }

  const validated = parsed.rows.map(validateRow);
  markDuplicateNames(validated);

  const [products, categories] = await Promise.all([
    fetchAll<ExistingProduct>((from, to) =>
      supabase.from('products').select('id, name, slug, is_published').order('created_at').range(from, to)
    ),
    fetchAll<ExistingCategory>((from, to) =>
      supabase.from('categories').select('id, name, slug').order('name').range(from, to)
    ),
  ]);

  const productByName = new Map(products.map((p) => [normalizeName(p.name), p]));
  const categoryByName = new Map(categories.map((c) => [normalizeName(c.name), c]));
  const categoryBySlug = new Map(categories.map((c) => [c.slug, c]));

  // Data tambahan untuk produk yang akan diperbarui
  const matchedIds = validated
    .map((row) => productByName.get(normalizeName(row.name))?.id)
    .filter((id): id is string => Boolean(id));

  const linkCount = new Map<string, number>();
  const imageUrls = new Map<string, string[]>();
  for (const ids of chunk([...new Set(matchedIds)], 150)) {
    const [{ data: links }, { data: images }] = await Promise.all([
      supabase.from('product_marketplace_links').select('product_id').in('product_id', ids),
      supabase.from('product_images').select('product_id, url').in('product_id', ids),
    ]);
    for (const l of links ?? []) linkCount.set(l.product_id, (linkCount.get(l.product_id) ?? 0) + 1);
    for (const img of images ?? []) imageUrls.set(img.product_id, [...(imageUrls.get(img.product_id) ?? []), img.url]);
  }

  const newCategories = new Map<string, string>(); // normalized → nama asli

  const rows: PlannedRow[] = validated.map((row) => {
    const existing = row.name ? productByName.get(normalizeName(row.name)) : undefined;
    const category = row.category
      ? categoryByName.get(normalizeName(row.category)) ?? categoryBySlug.get(generateSlug(row.category))
      : undefined;

    const errors = [...row.errors];
    const warnings = [...row.warnings];

    const finalPublished = row.published ?? existing?.is_published ?? false;
    const finalLinkCount = row.links.length > 0 ? row.links.length : existing ? linkCount.get(existing.id) ?? 0 : 0;
    if (finalPublished && finalLinkCount === 0) {
      errors.push('Produk yang diterbitkan wajib punya minimal 1 link marketplace');
    }

    const currentImages = existing ? imageUrls.get(existing.id) ?? [] : [];
    let newImages = row.images.filter((url) => !currentImages.includes(url));
    const room = MAX_IMAGES_PER_PRODUCT - currentImages.length;
    if (newImages.length > room) {
      warnings.push(`Hanya ${Math.max(room, 0)} gambar ditambahkan (maksimal ${MAX_IMAGES_PER_PRODUCT} per produk)`);
      newImages = newImages.slice(0, Math.max(room, 0));
    }

    const action: RowAction = errors.length > 0 ? 'error' : existing ? 'update' : 'create';

    if (action !== 'error' && !category && row.category) {
      const key = normalizeName(row.category);
      if (!newCategories.has(key)) newCategories.set(key, row.category);
    }

    return {
      ...row,
      errors,
      warnings,
      action,
      productId: existing?.id,
      existingName: existing?.name,
      categoryId: category?.id,
      categoryIsNew: !category,
      newImages,
      existingImageCount: currentImages.length,
      willPublishNow: action !== 'error' && finalPublished && !existing?.is_published,
    };
  });

  return {
    fileErrors: [],
    ignoredHeaders: parsed.ignoredHeaders,
    rows,
    summary: {
      total: rows.length,
      create: rows.filter((r) => r.action === 'create').length,
      update: rows.filter((r) => r.action === 'update').length,
      error: rows.filter((r) => r.action === 'error').length,
      newCategories: [...newCategories.values()],
    },
  };
}

// ============================================
// Menjalankan import
// ============================================

async function mapLimit<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let next = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const index = next++;
      results[index] = await fn(items[index]);
    }
  });
  await Promise.all(workers);
  return results;
}

function friendlyDbError(error: { code?: string; message: string }): string {
  if (error.code === '23505') return 'Slug produk bentrok dengan produk lain, coba lagi';
  return error.message;
}

export async function executeImportPlan(
  supabase: SupabaseClient,
  plan: ImportPlan,
  options: { userId?: string } = {}
): Promise<ImportResult> {
  // Sedikit mundur untuk mengantisipasi selisih jam server ↔ database
  const startedAt = new Date(Date.now() - 5_000).toISOString();

  const result: ImportResult = {
    created: 0,
    updated: 0,
    failed: [],
    skipped: plan.summary.error,
    categoriesCreated: [],
    notification: 'none',
  };

  const rows = plan.rows.filter((r) => r.action !== 'error');
  if (rows.length === 0) return result;

  // 1. Buat kategori baru
  const { data: existingCats } = await supabase.from('categories').select('id, name, slug');
  const categoryId = new Map((existingCats ?? []).map((c) => [normalizeName(c.name), c.id as string]));
  const takenCategorySlugs = new Set((existingCats ?? []).map((c) => c.slug as string));

  for (const name of plan.summary.newCategories) {
    const key = normalizeName(name);
    if (categoryId.has(key)) continue;
    const slug = uniqueSlug(generateSlug(name) || 'kategori', takenCategorySlugs);
    const { data, error } = await supabase.from('categories').insert({ name, slug }).select('id').single();
    if (error || !data) {
      // Baris dengan kategori ini akan gagal di bawah dengan pesan yang jelas
      console.error('Import: gagal membuat kategori', name, error?.message);
      continue;
    }
    categoryId.set(key, data.id);
    result.categoriesCreated.push(name);
  }

  // 2. Slug unik untuk produk baru (ditentukan di awal agar tidak bentrok saat paralel)
  const { data: slugRows } = await supabase.from('products').select('slug');
  const takenSlugs = new Set((slugRows ?? []).map((r) => r.slug as string));
  const slugForRow = new Map<number, string>();
  for (const row of rows) {
    if (row.action === 'create') slugForRow.set(row.rowNumber, uniqueSlug(generateSlug(row.name), takenSlugs));
  }

  const publishedNow: Array<{ id: string; name: string; rowNumber: number }> = [];

  // 3. Simpan setiap baris (6 sekaligus)
  await mapLimit(rows, 6, async (row) => {
    const catId = row.categoryId ?? categoryId.get(normalizeName(row.category));
    if (!catId) {
      result.failed.push({ rowNumber: row.rowNumber, name: row.name, error: `Kategori "${row.category}" gagal dibuat` });
      return;
    }

    try {
      let productId: string;

      if (row.action === 'create') {
        const { data, error } = await supabase
          .from('products')
          .insert({
            name: row.name,
            slug: slugForRow.get(row.rowNumber)!,
            category_id: catId,
            short_description: row.description ?? null,
            is_featured: row.featured ?? false,
            is_published: row.published ?? false,
          })
          .select('id')
          .single();
        if (error || !data) throw error ?? new Error('Gagal membuat produk');
        productId = data.id;

        try {
          await saveLinksAndImages(supabase, productId, row, 0);
        } catch (err) {
          await supabase.from('products').delete().eq('id', productId);
          throw err;
        }
        result.created++;
      } else {
        productId = row.productId!;
        const update: Record<string, unknown> = { category_id: catId };
        if (row.description !== undefined) update.short_description = row.description;
        if (row.featured !== undefined) update.is_featured = row.featured;
        if (row.published !== undefined) update.is_published = row.published;

        const { error } = await supabase.from('products').update(update).eq('id', productId);
        if (error) throw error;

        await saveLinksAndImages(supabase, productId, row, row.existingImageCount);
        result.updated++;
      }

      if (row.willPublishNow) {
        publishedNow.push({ id: productId, name: row.existingName ?? row.name, rowNumber: row.rowNumber });
      }
    } catch (error) {
      const message =
        error && typeof error === 'object' && 'message' in error
          ? friendlyDbError(error as { code?: string; message: string })
          : 'Gagal menyimpan';
      result.failed.push({ rowNumber: row.rowNumber, name: row.name, error: message });
    }
  });

  result.failed.sort((a, b) => a.rowNumber - b.rowNumber);
  publishedNow.sort((a, b) => a.rowNumber - b.rowNumber);

  // 4. Notifikasi: satu ringkasan, bukan satu per produk
  result.notification = await summarizeNotifications(supabase, publishedNow, startedAt, options.userId);

  return result;
}

async function saveLinksAndImages(
  supabase: SupabaseClient,
  productId: string,
  row: PlannedRow,
  existingImageCount: number
) {
  // Link: kalau ada link di Excel, ganti semua link lama dengan yang baru
  if (row.links.length > 0) {
    if (row.action === 'update') {
      const { error } = await supabase.from('product_marketplace_links').delete().eq('product_id', productId);
      if (error) throw error;
    }
    const { error } = await supabase.from('product_marketplace_links').insert(
      row.links.map((link, index) => ({
        product_id: productId,
        platform: link.platform,
        label: link.label,
        url: link.url,
        sort_order: index,
      }))
    );
    if (error) throw error;
  }

  // Gambar: hanya menambahkan gambar baru (gambar lama tidak dihapus)
  if (row.newImages.length > 0) {
    const { error } = await supabase.from('product_images').insert(
      row.newImages.map((url, index) => ({
        product_id: productId,
        url,
        alt_text: row.name.slice(0, 125),
        sort_order: existingImageCount + index,
        is_primary: existingImageCount === 0 && index === 0,
      }))
    );
    if (error) throw error;
  }
}

async function summarizeNotifications(
  supabase: SupabaseClient,
  published: Array<{ id: string; name: string }>,
  startedAt: string,
  userId?: string
): Promise<ImportResult['notification']> {
  if (published.length === 0) return 'none';
  // Satu produk: biarkan notifikasi otomatis "Produk baru: ..." apa adanya
  if (published.length === 1) return 'single';

  try {
    // Hapus notifikasi otomatis per produk yang dibuat trigger database selama
    // import ini (notifikasi lama milik produk yang sama tidak disentuh)...
    for (const ids of chunk(published.map((p) => p.id), 150)) {
      const { error } = await supabase
        .from('notifications')
        .delete()
        .in('product_id', ids)
        .gte('created_at', startedAt);
      if (error) throw error;
    }

    // ...lalu ganti dengan satu ringkasan
    const names = published.slice(0, 3).map((p) => p.name);
    const others = published.length - names.length;
    const message = `${names.join(', ')}${others > 0 ? `, dan ${others} produk lainnya` : ''}.`;

    const { error } = await supabase.from('notifications').insert({
      title: `${published.length} produk baru ditambahkan`,
      message: message.slice(0, 500),
      link: '/',
      created_by: userId ?? null,
    });
    if (error) throw error;
    return 'summary';
  } catch (error) {
    // Tabel notifikasi belum ada (migrasi 005 belum dijalankan) → abaikan
    const code = (error as { code?: string })?.code;
    if (code !== '42P01' && code !== 'PGRST205') console.error('Import: gagal membuat ringkasan notifikasi', error);
    return 'none';
  }
}
