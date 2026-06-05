import type { Metadata, Viewport } from 'next';
import { Inter, Source_Serif_4 } from 'next/font/google';
import './globals.css';
import { DialogProvider } from '@/components/dialog-provider';
import { ToasterProvider } from '@/components/toast-provider';

const sans = Inter({
  subsets: ['latin'],
  variable: '--font-sans',
  display: 'swap',
});

const serif = Source_Serif_4({
  subsets: ['latin'],
  variable: '--font-serif',
  display: 'swap',
});

export const metadata: Metadata = {
  title: {
    default: 'EPDEMA — Plan together. Decide once.',
    template: '%s · EPDEMA',
  },
  description:
    'EPDEMA converts group disagreement into a single agreed plan, one decision at a time. Pay once per event — no subscriptions.',
  applicationName: 'EPDEMA',
  authors: [{ name: 'Luomy' }],
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'),
};

export const viewport: Viewport = {
  themeColor: '#FAF7F2', // Convergence parchment — matches body bg
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${serif.variable}`}>
      <body className="min-h-screen antialiased">
        <ToasterProvider>
          <DialogProvider>{children}</DialogProvider>
        </ToasterProvider>
      </body>
    </html>
  );
}
