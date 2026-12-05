'use client';

import { useState } from 'react';
import Image from 'next/image';
import { cn } from '@/lib/utils';
import { ChevronLeft, ChevronRight, Expand } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { ProductImage } from '@/types/database';

interface ProductGalleryProps {
  images: ProductImage[];
  productName: string;
}

export function ProductGallery({ images, productName }: ProductGalleryProps) {
  const sortedImages = [...images].sort((a, b) => a.sort_order - b.sort_order);
  const primaryIndex = sortedImages.findIndex(img => img.is_primary);
  // Mulai dari gambar utama (sebelumnya selalu gambar pertama)
  const [selectedIndex, setSelectedIndex] = useState(primaryIndex >= 0 ? primaryIndex : 0);
  const [isFullscreen, setIsFullscreen] = useState(false);

  if (sortedImages.length === 0) {
    return (
      <div className="aspect-square rounded-xl bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center">
        <svg className="h-16 w-16 text-zinc-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
        </svg>
      </div>
    );
  }

  const currentImage = sortedImages[selectedIndex];

  const goToPrevious = () => {
    setSelectedIndex(prev => (prev === 0 ? sortedImages.length - 1 : prev - 1));
  };

  const goToNext = () => {
    setSelectedIndex(prev => (prev === sortedImages.length - 1 ? 0 : prev + 1));
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowLeft') goToPrevious();
    if (e.key === 'ArrowRight') goToNext();
    if (e.key === 'Escape') setIsFullscreen(false);
  };

  return (
    <div className="space-y-3" onKeyDown={handleKeyDown} tabIndex={0}>
      <div className="relative aspect-square rounded-xl overflow-hidden bg-zinc-100 dark:bg-zinc-800">
        <Image
          src={currentImage.url}
          alt={currentImage.alt_text || productName}
          fill
          priority
          sizes="(max-width: 1024px) 100vw, 50vw"
          className="object-cover transition-opacity duration-300"
          placeholder="blur"
          blurDataURL="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="
        />
        {sortedImages.length > 1 && (
          <>
            <Button
              variant="ghost"
              size="icon"
              className="absolute left-2 top-1/2 -translate-y-1/2 bg-white/80 dark:bg-zinc-900/80 hover:bg-white dark:hover:bg-zinc-900"
              onClick={goToPrevious}
              aria-label="Gambar sebelumnya"
            >
              <ChevronLeft className="h-5 w-5 text-zinc-700 dark:text-zinc-300" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="absolute right-2 top-1/2 -translate-y-1/2 bg-white/80 dark:bg-zinc-900/80 hover:bg-white dark:hover:bg-zinc-900"
              onClick={goToNext}
              aria-label="Gambar selanjutnya"
            >
              <ChevronRight className="h-5 w-5 text-zinc-700 dark:text-zinc-300" />
            </Button>
          </>
        )}
        {sortedImages.length > 1 && (
          <Button
            variant="ghost"
            size="icon"
            className="absolute top-2 right-2 bg-white/80 dark:bg-zinc-900/80 hover:bg-white dark:hover:bg-zinc-900"
            onClick={() => setIsFullscreen(true)}
            aria-label="Buka galeri penuh"
          >
            <Expand className="h-5 w-5 text-zinc-700 dark:text-zinc-300" />
          </Button>
        )}
      </div>

      {sortedImages.length > 1 && (
        <div
          className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide"
          role="list"
          aria-label="Thumbnail gambar produk"
        >
          {sortedImages.map((image, index) => (
            <button
              key={image.id}
              type="button"
              role="listitem"
              onClick={() => setSelectedIndex(index)}
              className={cn(
                'relative flex-shrink-0 w-20 h-20 rounded-lg overflow-hidden border-2 transition-all',
                'focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2',
                index === selectedIndex
                  ? 'border-primary'
                  : 'border-transparent hover:border-zinc-300 dark:hover:border-zinc-600'
              )}
              aria-label={`Gambar ${index + 1} ${index === selectedIndex ? '(dipilih)' : ''}`}
              aria-current={index === selectedIndex ? 'true' : 'false'}
            >
              <Image
                src={image.url}
                alt=""
                fill
                className="object-cover"
                sizes="80px"
              />
              {image.is_primary && (
                <span className="absolute bottom-1 left-1 bg-primary text-white text-xs px-1.5 py-0.5 rounded">
                  Utama
                </span>
              )}
            </button>
          ))}
        </div>
      )}

      {isFullscreen && (
        <div
          className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Galeri penuh: ${productName}`}
        >
          <Button
            variant="ghost"
            size="icon"
            className="absolute left-4 top-1/2 -translate-y-1/2 text-white hover:text-primary"
            onClick={goToPrevious}
            aria-label="Gambar sebelumnya"
          >
            <ChevronLeft className="h-8 w-8" />
          </Button>

          <div className="relative max-w-5xl max-h-[90vh] w-full">
            <Image
              src={currentImage.url}
              alt={currentImage.alt_text || productName}
              width={1200}
              height={1200}
              className="object-contain max-h-[90vh]"
              priority
            />
          </div>

          <Button
            variant="ghost"
            size="icon"
            className="absolute right-4 top-1/2 -translate-y-1/2 text-white hover:text-primary"
            onClick={goToNext}
            aria-label="Gambar selanjutnya"
          >
            <ChevronRight className="h-8 w-8" />
          </Button>

          <Button
            variant="ghost"
            size="icon"
            className="absolute top-4 right-4 text-white hover:text-primary"
            onClick={() => setIsFullscreen(false)}
            aria-label="Tutup galeri penuh"
          >
            <svg className="h-8 w-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </Button>

          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2" role="tablist" aria-label="Navigasi thumbnail">
            {sortedImages.map((image, index) => (
              <button
                key={image.id}
                type="button"
                role="tab"
                onClick={() => setSelectedIndex(index)}
                className={cn(
                  'w-3 h-3 rounded-full transition-all',
                  index === selectedIndex
                    ? 'bg-white'
                    : 'bg-white/50 hover:bg-white/75'
                )}
                aria-label={`Ke gambar ${index + 1}`}
                aria-selected={index === selectedIndex}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}