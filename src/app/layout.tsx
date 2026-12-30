import type { Metadata, Viewport } from 'next';
import { Suspense } from 'react';
import './globals.css';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { GlobalChatbot } from '@/components/Chat/GlobalChatbot';
import { LanguageProvider } from '@/lib/i18n/LanguageContext';
import { PwaRegister } from '@/components/PwaRegister';

export const viewport: Viewport = {
  themeColor: '#123653',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
};

export const metadata: Metadata = {
  title: 'Wayora | Smart AI Travel Planner & Budget Optimizer',
  description:
    'Complete travel planner website with hybrid AI recommendation engine, rule-based budget optimizer, day-by-day itineraries, interactive Leaflet route maps, official flight and hotel provider integrations, and persistent copilot chatbot.',
  keywords: [
    'Wayora',
    'AI travel planner',
    'itinerary generator',
    'budget optimizer',
    'flight tracker',
    'travel route maps',
    'smart tourism',
  ],
  authors: [{ name: 'Wayora Team' }],
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'Wayora',
  },
  icons: {
    icon: [
      { url: '/favicon.svg', type: 'image/svg+xml' },
      { url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    shortcut: '/favicon.svg',
    apple: '/icons/apple-touch-icon.png',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
        <link rel="apple-touch-icon" href="/icons/apple-touch-icon.png" />
        <link rel="manifest" href="/manifest.json" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,500;0,700;1,500&family=Poppins:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <LanguageProvider>
          <PwaRegister />
          <Suspense fallback={<div style={{ height: '64px' }} />}>
            <Navbar />
          </Suspense>
          <Suspense fallback={<div style={{ padding: '4rem', textAlign: 'center' }}>Loading...</div>}>
            <main style={{ minHeight: 'calc(100vh - 350px)' }}>{children}</main>
          </Suspense>
          <Footer />
          <GlobalChatbot />
        </LanguageProvider>
      </body>
    </html>
  );
}
