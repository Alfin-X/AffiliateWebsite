'use server';

import { createClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_SIZE = 5 * 1024 * 1024; // 5 MB

export async function uploadProductImage(
  productId: string,
  formData: FormData
): Promise<{ success: boolean; url?: string; error?: string }> {
  const supabase = await createClient();

  // Check admin
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return { success: false, error: 'Unauthorized' };
  }

  const { data: admin } = await supabase
    .from('admin_users')
    .select('id')
    .eq('id', user.id)
    .single();

  if (!admin) {
    return { success: false, error: 'Unauthorized' };
  }

  const file = formData.get('image') as File;
  if (!file) {
    return { success: false, error: 'Tidak ada file yang diupload' };
  }

  // Validate file type
  if (!ALLOWED_TYPES.includes(file.type)) {
    return { success: false, error: 'Tipe file tidak didukung. Gunakan JPEG, PNG, atau WebP.' };
  }

  // Validate file size
  if (file.size > MAX_SIZE) {
    return { success: false, error: 'Ukuran file maksimal 5 MB' };
  }

  // Generate unique filename
  const ext = file.type.split('/')[1];
  const filename = `${crypto.randomUUID()}.${ext}`;
  const path = `${productId}/${filename}`;

  // Upload to Supabase Storage
  const { data: uploadData, error: uploadError } = await supabase.storage
    .from('product-images')
    .upload(path, file, {
      cacheControl: '3600',
      upsert: false,
    });

  if (uploadError) {
    console.error('Upload error:', uploadError);
    return { success: false, error: 'Gagal mengupload gambar' };
  }

  // Get public URL
  const { data: urlData } = supabase.storage
    .from('product-images')
    .getPublicUrl(uploadData.path);

  // Check if this is the first image (make it primary)
  const { count } = await supabase
    .from('product_images')
    .select('*', { count: 'exact', head: true })
    .eq('product_id', productId);

  const isPrimary = (count || 0) === 0;
  const sortOrder = count || 0;

  // Save to database
  const { error: dbError } = await supabase.from('product_images').insert({
    product_id: productId,
    url: urlData.publicUrl,
    alt_text: file.name,
    sort_order: sortOrder,
    is_primary: isPrimary,
  });

  if (dbError) {
    console.error('DB error:', dbError);
    // Try to cleanup uploaded file
    await supabase.storage.from('product-images').remove([uploadData.path]);
    return { success: false, error: 'Gagal menyimpan data gambar' };
  }

  revalidatePath(`/admin/produk/${productId}/edit`);
  return { success: true, url: urlData.publicUrl };
}

export async function deleteProductImage(
  imageId: string,
  productId: string,
  imageUrl: string
): Promise<{ success: boolean; error?: string }> {
  const supabase = await createClient();

  // Check admin
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return { success: false, error: 'Unauthorized' };
  }

  const { data: admin } = await supabase
    .from('admin_users')
    .select('id')
    .eq('id', user.id)
    .single();

  if (!admin) {
    return { success: false, error: 'Unauthorized' };
  }

  // Get image info
  const { data: image, error: fetchError } = await supabase
    .from('product_images')
    .select('*')
    .eq('id', imageId)
    .single();

  if (fetchError || !image) {
    return { success: false, error: 'Gambar tidak ditemukan' };
  }

  // Check if this is the primary image
  const wasPrimary = image.is_primary;

  // Delete from database
  const { error: dbError } = await supabase
    .from('product_images')
    .delete()
    .eq('id', imageId);

  if (dbError) {
    return { success: false, error: 'Gagal menghapus data gambar' };
  }

  // Delete from storage
  try {
    const url = new URL(imageUrl);
    const pathParts = url.pathname.split('/');
    const filename = pathParts[pathParts.length - 1];
    const path = `${productId}/${filename}`;

    await supabase.storage.from('product-images').remove([path]);
  } catch {
    // Ignore storage cleanup errors
  }

  // If deleted was primary, make another image primary
  if (wasPrimary) {
    const { data: remainingImages } = await supabase
      .from('product_images')
      .select('id')
      .eq('product_id', productId)
      .order('sort_order')
      .limit(1);

    if (remainingImages && remainingImages.length > 0) {
      await supabase
        .from('product_images')
        .update({ is_primary: true })
        .eq('id', remainingImages[0].id);
    }
  }

  revalidatePath(`/admin/produk/${productId}/edit`);
  return { success: true };
}

export async function setPrimaryImage(
  imageId: string,
  productId: string
): Promise<{ success: boolean; error?: string }> {
  const supabase = await createClient();

  // Check admin
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return { success: false, error: 'Unauthorized' };
  }

  const { data: admin } = await supabase
    .from('admin_users')
    .select('id')
    .eq('id', user.id)
    .single();

  if (!admin) {
    return { success: false, error: 'Unauthorized' };
  }

  // Remove primary from all images of this product
  await supabase
    .from('product_images')
    .update({ is_primary: false })
    .eq('product_id', productId);

  // Set new primary
  const { error } = await supabase
    .from('product_images')
    .update({ is_primary: true })
    .eq('id', imageId);

  if (error) {
    return { success: false, error: 'Gagal mengatur gambar utama' };
  }

  revalidatePath(`/admin/produk/${productId}/edit`);
  return { success: true };
}

export async function reorderImages(
  productId: string,
  imageIds: string[]
): Promise<{ success: boolean; error?: string }> {
  const supabase = await createClient();

  // Check admin
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return { success: false, error: 'Unauthorized' };
  }

  const { data: admin } = await supabase
    .from('admin_users')
    .select('id')
    .eq('id', user.id)
    .single();

  if (!admin) {
    return { success: false, error: 'Unauthorized' };
  }

  // Update sort_order for each image
  const updates = imageIds.map((id, index) =>
    supabase
      .from('product_images')
      .update({ sort_order: index })
      .eq('id', id)
      .eq('product_id', productId)
  );

  const results = await Promise.all(updates);
  const hasError = results.some(r => r.error);

  if (hasError) {
    return { success: false, error: 'Gagal mengurutkan gambar' };
  }

  revalidatePath(`/admin/produk/${productId}/edit`);
  return { success: true };
}