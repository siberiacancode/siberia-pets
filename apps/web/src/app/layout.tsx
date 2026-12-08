import type { Metadata } from 'next';
import type { ReactNode } from 'react';

import './globals.css';

export const metadata: Metadata = {
  title: 'Siberia Pets — конструктор виджета',
  icons: { icon: '/pets/assets/branding/icon-64.png', apple: '/pets/assets/branding/icon-256.png' },
  description: 'Конструктор браузерного виджета с пиксельными питомцами.'
};
const RootLayout = ({ children }: { children: ReactNode }) => (
  // Browser extensions can add attributes to <html> before React hydrates.
  <html suppressHydrationWarning lang='ru'>
    <body>{children}</body>
  </html>
);

export default RootLayout;
