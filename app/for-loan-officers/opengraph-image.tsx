import { ImageResponse } from 'next/og';

export const runtime = 'edge';
export const alt = 'For loan officers on Dett.io. A co-branded page of free mortgage calculators.';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          background: 'linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%)',
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          padding: '60px 80px',
          fontFamily: 'system-ui, sans-serif',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center' }}>
          <svg width="48" height="48" viewBox="0 0 64 64" fill="none">
            <rect width="64" height="64" rx="12" fill="#2563eb" />
            <path d="M20 12h8c13.255 0 24 10.745 24 24S41.255 60 28 60h-8V12z" fill="#1d4ed8" />
            <path d="M24 20v24l20-12L24 20z" fill="white" />
          </svg>
          <div style={{ fontSize: 36, fontWeight: 800, color: '#1e293b', marginLeft: 16 }}>dett.io</div>
        </div>
        <div style={{ fontSize: 56, fontWeight: 700, color: '#0f172a', lineHeight: 1.15, marginTop: 28 }}>
          For loan officers
        </div>
        <div style={{ fontSize: 28, color: '#475569', lineHeight: 1.4, marginTop: 16 }}>
          A co-branded page of free, affordability-first mortgage calculators.
        </div>
        <div style={{ fontSize: 20, color: '#64748b', marginTop: 48 }}>dett.io/for-loan-officers</div>
      </div>
    ),
    { ...size },
  );
}
