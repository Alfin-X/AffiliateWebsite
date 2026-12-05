import { ImageResponse } from 'next/og';
import { brandConfig } from '@/config/brand';

export const alt = `${brandConfig.name} — ${brandConfig.tagline}`;
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

// Gambar Open Graph default (dipakai saat link dibagikan ke WhatsApp, Facebook, X, dll.)
export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'linear-gradient(135deg, #064e3b 0%, #065f46 50%, #10b981 100%)',
          color: 'white',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ fontSize: 88, fontWeight: 800, letterSpacing: -2 }}>{brandConfig.name}</div>
        <div style={{ fontSize: 36, marginTop: 16, opacity: 0.9 }}>{brandConfig.tagline}</div>
        <div style={{ fontSize: 24, marginTop: 120, opacity: 0.7 }}>
          Katalog rekomendasi produk affiliate
        </div>
      </div>
    ),
    { ...size }
  );
}
