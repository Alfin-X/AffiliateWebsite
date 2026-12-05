'use server';

import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/auth/session';
import { runAction, type ActionResult } from '@/lib/actions/result';
import { buildImportPlan, executeImportPlan, type ImportPlan, type ImportResult } from '@/lib/import/server';

function getFile(formData: FormData): File {
  const file = formData.get('file');
  if (!(file instanceof File)) throw new Error('Pilih file Excel atau CSV terlebih dahulu.');
  return file;
}

/** Langkah 1: baca file & tampilkan pratinjau. Belum ada data yang disimpan. */
export async function previewProductImport(formData: FormData): Promise<ActionResult<ImportPlan>> {
  return runAction(async () => {
    const { supabase } = await requireAdmin();
    return buildImportPlan(supabase, getFile(formData));
  });
}

/**
 * Langkah 2: simpan. File dibaca & divalidasi ulang di server (tidak memercayai
 * hasil pratinjau dari browser), lalu baris yang valid disimpan.
 */
export async function runProductImport(formData: FormData): Promise<ActionResult<ImportResult>> {
  return runAction(async () => {
    const { supabase, user } = await requireAdmin();
    const plan = await buildImportPlan(supabase, getFile(formData));
    if (plan.fileErrors.length > 0) throw new Error(plan.fileErrors.join(' '));

    const result = await executeImportPlan(supabase, plan, { userId: user.id });

    revalidatePath('/', 'layout');
    revalidatePath('/admin');
    revalidatePath('/admin/produk');
    revalidatePath('/admin/kategori');
    return result;
  });
}
