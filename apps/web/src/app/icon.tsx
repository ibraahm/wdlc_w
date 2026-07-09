import { ImageResponse } from 'next/og';

// Browser-tab / SERP favicon: a simple brand monogram (no invented logo art).
export const size = { width: 64, height: 64 };
export const contentType = 'image/png';

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#0b1f3a',
          color: '#c8960c',
          fontSize: '34px',
          fontWeight: 700,
          fontFamily: 'sans-serif',
          borderRadius: '12px',
        }}
      >
        W
      </div>
    ),
    { ...size },
  );
}
