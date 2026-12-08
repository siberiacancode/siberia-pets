import type { Metadata } from 'next';
import type { ReactNode } from 'react';

import process from 'node:process';

import './globals.css';

const siteUrl = process.env.SITE_URL || 'https://siberiacancode.dev';
const previewImage = new URL('/pets/branding/opengraph-image.png', siteUrl).toString();

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: 'Siberia Pets — конструктор виджета',
  icons: { icon: '/pets/assets/branding/icon-64.png', apple: '/pets/assets/branding/icon-256.png' },
  description: 'Конструктор браузерного виджета с пиксельными питомцами.',
  openGraph: {
    type: 'website',
    siteName: 'Siberia Pets',
    title: 'Siberia Pets — Pixel pets for your stream',
    description: 'Build a scene and add it to OBS as a Browser Source.',
    images: [{ url: previewImage, width: 1200, height: 630, alt: 'Pixel pets for your stream' }]
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Siberia Pets — Pixel pets for your stream',
    description: 'Build a scene and add it to OBS as a Browser Source.',
    images: [previewImage]
  }
};
const RootLayout = ({ children }: { children: ReactNode }) => (
  // Browser extensions can add attributes to <html> before React hydrates.
  <html suppressHydrationWarning lang='ru'>
    <body>{children}</body>
  </html>
);

export default RootLayout;
