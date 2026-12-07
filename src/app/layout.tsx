import type { Metadata, Viewport } from 'next';
import { Fraunces, Plus_Jakarta_Sans } from 'next/font/google';
import type { ReactNode } from 'react';
import './globals.css';

/** Tipografía única de la plataforma (skill frontend-design-system §1.2), autoalojada por next/font. */
const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  display: 'swap',
  variable: '--fuente-jakarta',
});
const fraunces = Fraunces({
  subsets: ['latin'],
  display: 'swap',
  variable: '--fuente-fraunces',
});

export const metadata: Metadata = {
  title: 'Siembra Futuro',
  description: 'Lo que tu hijo necesita, en el momento justo.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es" className={`${jakarta.variable} ${fraunces.variable}`}>
      <body>{children}</body>
    </html>
  );
}
