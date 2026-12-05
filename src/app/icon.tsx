import { ImageResponse } from 'next/og';
import { brandConfig } from '@/config/brand';

// Menghasilkan ikon PNG: /icon/32, /icon/192, /icon/512
// (dipakai sebagai favicon PNG dan ikon PWA di manifest)
export function generateImageMetadata() {
  return [32, 192, 512].map((px) => ({
    id: String(px),
    contentType: 'image/png',
    size: { width: px, height: px },
  }));
}

export default async function Icon({ id }: { id: Promise<string | number> }) {
  const px = Number(await id) || 32;

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: brandConfig.primaryColor,
          color: 'white',
          fontSize: Math.round(px * 0.36),
          fontWeight: 800,
          borderRadius: Math.round(px * 0.2),
          fontFamily: 'sans-serif',
        }}
      >
        CYB
      </div>
    ),
    { width: px, height: px }
  );
}
