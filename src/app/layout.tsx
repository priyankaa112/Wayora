import type { Metadata } from 'next';
import './globals.css';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { GlobalChatbot } from '@/components/Chat/GlobalChatbot';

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
  icons: {
    icon: '/favicon.svg',
    shortcut: '/favicon.svg',
    apple: '/favicon.svg',
  },
};

import { Suspense } from 'react';

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
        <link rel="shortcut icon" href="/favicon.svg" type="image/svg+xml" />
        <link rel="apple-touch-icon" href="/favicon.svg" />
      </head>
      <body>
        <Suspense fallback={<div style={{ height: '64px' }} />}>
          <Navbar />
        </Suspense>
        <Suspense fallback={<div style={{ padding: '4rem', textAlign: 'center' }}>Loading...</div>}>
          <main style={{ minHeight: 'calc(100vh - 350px)' }}>{children}</main>
        </Suspense>
        <Footer />
        <GlobalChatbot />
      </body>
    </html>
  );
}
