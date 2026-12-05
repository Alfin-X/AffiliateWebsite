'use server';

import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/auth/session';
import { runAction, type ActionResult } from '@/lib/actions/result';
import { getStoragePathFromPublicUrl, PRODUCT_IMAGES_BUCKET } from '@/lib/storage';

const ALLOWED_TYPES: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};
const MAX_SIZE = 5 * 1024 * 1024; // 5 MB
const MAX_IMAGES = 10;

export interface UploadedImage {
  id: string;
  url: string;
  alt_text: string | null;
  sort_order: number;
  is_primary: boolean;
}

export async function uploadProductImage(
  productId: string,
  formData: FormData
): Promise<ActionResult<UploadedImage>> {
  return runAction(async () => {
    const { supabase } = await requireAdmin();

    const file = formData.get('image');
    if (!(file instanceof File) || file.size === 0) {
      throw new Error('Tidak ada file yang diupload');
    }

    const ext = ALLOWED_TYPES[file.type];
    if (!ext) throw new Error('Tipe file tidak didukung. Gunakan JPEG, PNG, atau WebP.');
    if (file.size > MAX_SIZE) throw new Error('Ukuran file maksimal 5 MB');

    const { count } = await supabase
      .from('product_images')
      .select('id', { count: 'exact', head: true })
      .eq('product_id', productId);

    const existing = count || 0;
    if (existing >= MAX_IMAGES) throw new Error(`Maksimal ${MAX_IMAGES} gambar per produk`);

    const path = `${productId}/${crypto.randomUUID()}.${ext}`;

    const { error: uploadError } = await supabase.storage
      .from(PRODUCT_IMAGES_BUCKET)
      .upload(path, file, {
        // Nama file selalu unik, jadi aman di-cache lama oleh browser/CDN
        cacheControl: '31536000',
        contentType: file.type,
        upsert: false,
      });

    if (uploadError) {
      console.error('Upload error:', uploadError);
      throw new Error('Gagal mengupload gambar ke Storage');
    }

    const { data: urlData } = supabase.storage.from(PRODUCT_IMAGES_BUCKET).getPublicUrl(path);

    const { data: image, error: dbError } = await supabase
      .from('product_images')
      .insert({
        product_id: productId,
        url: urlData.publicUrl,
        alt_text: file.name.replace(/\.[^.]+$/, '').slice(0, 125) || null,
        sort_order: existing,
        is_primary: existing === 0,
      })
      .select('id, url, alt_text, sort_order, is_primary')
      .single();

    if (dbError || !image) {
      // Bersihkan file yang sudah terlanjur terupload
      await supabase.storage.from(PRODUCT_IMAGES_BUCKET).remove([path]);
      throw new Error('Gagal menyimpan data gambar');
    }

    revalidatePath(`/admin/produk/${productId}/edit`);
    return image as UploadedImage;
  });
}

export async function deleteProductImage(
  imageId: string,
  productId: string
): Promise<ActionResult<{ newPrimaryId: string | null }>> {
  return runAction(async () => {
    const { supabase } = await requireAdmin();

    const { data: image, error: fetchError } = await supabase
      .from('product_images')
      .select('id, url, is_primary')
      .eq('id', imageId)
      .eq('product_id', productId)
      .maybeSingle();

    if (fetchError || !image) throw new Error('Gambar tidak ditemukan');

    const { error: dbError } = await supabase.from('product_images').delete().eq('id', imageId);
    if (dbError) throw new Error('Gagal menghapus data gambar');

    const path = getStoragePathFromPublicUrl(image.url);
    if (path) {
      const { error } = await supabase.storage.from(PRODUCT_IMAGES_BUCKET).remove([path]);
      if (error) console.error('Gagal menghapus file dari Storage:', error.message);
    }

    // Kalau yang dihapus gambar utama, jadikan gambar berikutnya sebagai utama
    let newPrimaryId: string | null = null;
    if (image.is_primary) {
      const { data: next } = await supabase
        .from('product_images')
        .select('id')
        .eq('product_id', productId)
        .order('sort_order')
        .limit(1)
        .maybeSingle();

      if (next) {
        await supabase.from('product_images').update({ is_primary: true }).eq('id', next.id);
        newPrimaryId = next.id;
      }
    }

    revalidatePath(`/admin/produk/${productId}/edit`);
    return { newPrimaryId };
  });
}
