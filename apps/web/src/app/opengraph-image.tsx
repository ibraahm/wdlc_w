import { ImageResponse } from 'next/og';
import { company } from '@/lib/company';

// Default social-share / SERP image, auto-applied by Next to every page's
// og:image and twitter:image. Branded text only (real company name, tagline,
// NMLS) - no invented logo art.
export const alt = `${company.legalName} - licensed money transmitter`;
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          padding: '80px',
          background: 'linear-gradient(135deg, #0b1f3a 0%, #152d50 100%)',
          color: '#ffffff',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '20px', marginBottom: '32px' }}>
          <div
            style={{
              width: '72px',
              height: '72px',
              borderRadius: '16px',
              background: '#c8960c',
              color: '#0b1f3a',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '38px',
              fontWeight: 700,
            }}
          >
            WDL
          </div>
          <div style={{ fontSize: '30px', color: '#c8960c', letterSpacing: '0.04em' }}>{`NMLS ${company.nmls}`}</div>
        </div>
        <div style={{ fontSize: '68px', fontWeight: 700, lineHeight: 1.1 }}>{company.legalName}</div>
        <div style={{ fontSize: '36px', color: 'rgba(255,255,255,0.82)', marginTop: '24px' }}>
          Send money from the USA, worldwide.
        </div>
        <div style={{ fontSize: '26px', color: 'rgba(255,255,255,0.6)', marginTop: '16px' }}>
          {`Licensed U.S. money transmitter · ${company.tagline}`}
        </div>
      </div>
    ),
    { ...size },
  );
}
