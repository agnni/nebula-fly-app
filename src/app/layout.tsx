import type { Metadata } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import './globals.css';
import LanguageProvider from './components/LanguageProvider';
import AnalyticsConsent from './components/AnalyticsConsent';
import { analyticsConfig } from './lib/analyticsConfig';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  title: 'Nebula Fly · Liga FPV, Spots & Telemetría',
  description:
    'Plataforma competitiva de drones FPV: Ranking IRL y Simulador, mapa táctico de spots, clima pre-vuelo y herramientas de campo.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="es"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body suppressHydrationWarning className="min-h-full flex flex-col">
        <LanguageProvider>
          {children}
          <AnalyticsConsent enabled={analyticsConfig() !== null} />
        </LanguageProvider>
      </body>
    </html>
  );
}
