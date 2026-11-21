import type { Metadata } from 'next';
import localFont from 'next/font/local';
import './globals.css';

// Self-hosted DM Sans (latin subset, OFL - licence in src/fonts): the same
// files the public site ships, so nothing is fetched from a third party.
const sans = localFont({
  src: [
    { path: '../fonts/dm-sans-latin-400-normal.woff2', weight: '400', style: 'normal' },
    { path: '../fonts/dm-sans-latin-500-normal.woff2', weight: '500', style: 'normal' },
    { path: '../fonts/dm-sans-latin-600-normal.woff2', weight: '600', style: 'normal' },
  ],
  variable: '--font-sans',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'World Direct Link Admin',
  description: 'World Direct Link Corp - Admin Back-Office',
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={sans.variable}>
      <body>{children}</body>
    </html>
  );
}
