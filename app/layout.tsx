import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { LayoutClient } from './layout-client'
import { KimaEventListener } from '../src/components/KimaEventListener'

export const metadata: Metadata = {
  title: 'Kima Financeiro — Faturação para PME',
  description: 'Sistema moderno de faturação para pequenas empresas angolanas — KIMA SaaS',
  generator: 'v0.app',
  icons: {
    icon: [
      {
        url: '/icon-light-32x32.png',
        media: '(prefers-color-scheme: light)',
      },
      {
        url: '/icon-dark-32x32.png',
        media: '(prefers-color-scheme: dark)',
      },
      {
        url: '/icon.svg',
        type: 'image/svg+xml',
      },
    ],
    apple: '/apple-icon.png',
  },
}

export const viewport: Viewport = {
  colorScheme: 'light dark',
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#F7F8FA' },
    { media: '(prefers-color-scheme: dark)', color: '#08111E' },
  ],
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="pt-AO" suppressHydrationWarning>
      <head>
        {/* Tema aplicado antes do primeiro paint (evita flash) */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('kima-theme');var d=t?t==='dark':window.matchMedia('(prefers-color-scheme: dark)').matches;document.documentElement.classList.toggle('dark',d);}catch(e){}})();`,
          }}
        />
        {/* KIMA Design System — Archivo (display) + Inter (texto) */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Archivo:wght@500;600;700;800&family=Inter:wght@300;400;500;600;700&display=swap"
        />
      </head>
      <body
        className="antialiased"
        style={{ fontFamily: "'Inter', 'Segoe UI', system-ui, sans-serif" }}
        suppressHydrationWarning
      >
        <LayoutClient>
          <KimaEventListener />
          {children}
        </LayoutClient>
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
