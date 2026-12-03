'use client';

import { useState, useCallback } from 'react';
import { uploadProductImage, deleteProductImage, setPrimaryImage } from '@/lib/actions/upload';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Alert } from '@/components/ui/Alert';
import { Plus, Trash2, Image as ImageIcon, Check, Loader2, X } from 'lucide-react';

interface ImageUploadProps {
  images: Array<{ id: string; url: string; alt_text: string; sort_order: number; is_primary: boolean }>;
  onImagesChange: (images: Array<{ id: string; url: string; alt_text: string; sort_order: number; is_primary: boolean }>) => void;
  disabled?: boolean;
  productId?: string;
}

export function ImageUpload({ images, onImagesChange, disabled, productId }: ImageUploadProps) {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);

  const handleUpload = async (files: FileList) => {
    if (!productId) {
      setUploadError('Produk harus disimpan terlebih dahulu sebelum mengunggah gambar');
      return;
    }
    setIsUploading(true);
    setUploadError(null);

    for (const file of Array.from(files)) {
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
        setUploadError(`${file.name}: Format tidak didukung. Gunakan JPEG, PNG, atau WebP.`);
        continue;
      }
      if (file.size > 5 * 1024 * 1024) {
        setUploadError(`${file.name}: Ukuran file melebihi 5MB.`);
        continue;
      }

      const formData = new FormData();
      formData.append('image', file);
      const uploadResult = await uploadProductImage(productId, formData);
      if (uploadResult.error) {
        setUploadError(uploadResult.error);
      } else if (uploadResult.success && uploadResult.url) {
        // The server returns the image with its ID
        const newImages = [
          ...images,
          {
            id: crypto.randomUUID(),
            url: uploadResult.url,
            alt_text: '',
            sort_order: images.length,
            is_primary: images.length === 0,
          },
        ];
        onImagesChange(newImages);
      }
    }
    setIsUploading(false);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files.length > 0) {
      handleUpload(e.dataTransfer.files);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      handleUpload(e.target.files);
    }
  };

  const handleDelete = async (imageId: string) => {
    const imageToDelete = images.find(img => img.id === imageId);
    if (imageToDelete && !imageToDelete.id.startsWith('temp-') && productId) {
      const result = await deleteProductImage(imageId, productId, imageToDelete.url);
      if (result.error) {
        alert(result.error);
        return;
      }
    }

    const filtered = images.filter(img => img.id !== imageId);
    const updated = filtered.map((img, index) => ({
      ...img,
      sort_order: index,
      is_primary: index === 0,
    }));
    onImagesChange(updated);
  };

  const handleSetPrimary = (imageId: string) => {
    const updated = images.map(img => ({
      ...img,
      is_primary: img.id === imageId,
    }));
    onImagesChange(updated);
  };

  const handleAltTextChange = (imageId: string, altText: string) => {
    const updated = images.map(img =>
      img.id === imageId ? { ...img, alt_text: altText } : img
    );
    onImagesChange(updated);
  };

  const handleReorder = (fromIndex: number, toIndex: number) => {
    const updated = [...images];
    const [removed] = updated.splice(fromIndex, 1);
    updated.splice(toIndex, 0, removed);
    const reordered = updated.map((img, index) => ({
      ...img,
      sort_order: index,
    }));
    onImagesChange(reordered);
  };

  return (
    <div className="space-y-4">
      {uploadError && (
        <Alert variant="error" onClose={() => setUploadError(null)}>
          {uploadError}
        </Alert>
      )}

      <div
        className={cn(
          'border-2 border-dashed rounded-xl p-8 text-center transition-colors',
          dragActive
            ? 'border-primary bg-primary/5'
            : 'border-zinc-300 dark:border-zinc-600 hover:border-primary/50',
          disabled && 'opacity-50 cursor-not-allowed'
        )}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => e.key === 'Enter' && document.getElementById('image-upload-input')?.click()}
        aria-label="Area upload gambar. Seret dan lepas file di sini atau klik untuk memilih."
      >
        <input
          id="image-upload-input"
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp"
          onChange={handleFileSelect}
          className="sr-only"
          disabled={disabled || isUploading}
          aria-label="Pilih file gambar"
        />
        <div className="flex flex-col items-center gap-3">
          <div className={cn(
            'p-3 rounded-full bg-zinc-100 dark:bg-zinc-800',
            dragActive && 'bg-primary/10 text-primary'
          )}>
            <ImageIcon className="h-8 w-8 text-zinc-500 dark:text-zinc-400" />
          </div>
          <div>
            <p className="text-zinc-900 dark:text-white font-medium">
              {dragActive ? 'Lepas untuk mengunggah' : 'Seret & lepas gambar di sini, atau klik untuk memilih'}
            </p>
            <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
              JPEG, PNG, WebP • Maksimal 5MB per file • Maksimal 10 gambar
            </p>
          </div>
          {isUploading && (
            <div className="flex items-center gap-2 text-primary">
              <Loader2 className="h-5 w-5 animate-spin" />
              <span>Mengunggah...</span>
            </div>
          )}
        </div>
      </div>

      {images.length > 0 && (
        <div className="space-y-4">
          <h3 className="text-sm font-medium text-zinc-900 dark:text-white">
            Gambar ({images.length}/10)
          </h3>
          <div className="grid gap-4" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))' }}>
            {images.map((image, index) => (
              <div
                key={image.id}
                className={cn(
                  'relative group rounded-xl overflow-hidden border-2 transition-colors',
                  image.is_primary
                    ? 'border-primary bg-primary/5'
                    : 'border-zinc-200 dark:border-zinc-700 hover:border-primary/50'
                )}
              >
                <div className="aspect-square relative overflow-hidden">
                  <img
                    src={image.url}
                    alt={image.alt_text || `Gambar ${index + 1}`}
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                  {image.is_primary && (
                    <div className="absolute top-2 left-2">
                      <span className="bg-primary text-white text-xs px-2 py-1 rounded-full flex items-center gap-1">
                        <Check className="h-3 w-3" />
                        Utama
                      </span>
                    </div>
                  )}
                </div>

                <div className="p-3 space-y-2">
                  <input
                    type="text"
                    value={image.alt_text}
                    onChange={(e) => handleAltTextChange(image.id, e.target.value)}
                    placeholder="Teks alternatif (aksesibilitas)"
                    className="w-full text-xs px-2 py-1 rounded border border-zinc-300 dark:border-zinc-600 bg-white dark:bg-zinc-800 focus:outline-none focus:ring-2 focus:ring-primary"
                    maxLength={125}
                  />

                  <div className="flex items-center gap-2">
                    {!image.is_primary && (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="flex-1 text-xs"
                        onClick={() => handleSetPrimary(image.id)}
                        disabled={disabled}
                        aria-label={`Jadikan gambar utama: ${image.alt_text || `Gambar ${index + 1}`}`}
                      >
                        <Check className="h-3 w-3 mr-1" />
                        Utama
                      </Button>
                    )}

                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 p-2"
                      onClick={() => handleDelete(image.id)}
                      disabled={disabled}
                      aria-label={`Hapus gambar: ${image.alt_text || `Gambar ${index + 1}`}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>

                <div className="absolute bottom-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="bg-white/80 dark:bg-zinc-800/80 h-7 w-7 p-0"
                    onClick={() => index > 0 && handleReorder(index, index - 1)}
                    disabled={disabled || index === 0}
                    aria-label="Geser ke kiri"
                  >
                    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                    </svg>
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="bg-white/80 dark:bg-zinc-800/80 h-7 w-7 p-0"
                    onClick={() => index < images.length - 1 && handleReorder(index, index + 1)}
                    disabled={disabled || index === images.length - 1}
                    aria-label="Geser ke kanan"
                  >
                    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}