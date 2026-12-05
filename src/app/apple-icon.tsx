import { ImageResponse } from 'next/og';
import { brandConfig } from '@/config/brand';

export const size = { width: 180, height: 180 };
export const contentType = 'image/png';

export default function AppleIcon() {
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
          fontSize: 64,
          fontWeight: 800,
          fontFamily: 'sans-serif',
        }}
      >
        CYB
      </div>
    ),
    { ...size }
  );
}
