import { ImageResponse } from 'next/og';

// Home-screen icon for iOS: the favicon's monogram at the size Apple asks for.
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
          background: '#0b1f3a',
          color: '#c8960c',
          fontSize: '96px',
          fontWeight: 700,
          fontFamily: 'sans-serif',
        }}
      >
        W
      </div>
    ),
    { ...size },
  );
}
