import type { Metadata, Viewport } from 'next';
import { Amiri, IBM_Plex_Sans_Arabic } from 'next/font/google';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { ShortlistProvider } from '@/components/shortlist-context';
import { countShortlist, getStats } from '@/lib/queries';
import { readSessionId } from '@/lib/session';
import { num } from '@/lib/format';
import './globals.css';

const display = Amiri({ subsets: ['arabic'], weight: ['400', '700'], variable: '--font-display', display: 'swap' });
const body = IBM_Plex_Sans_Arabic({ subsets: ['arabic'], weight: ['300', '400', '600'], variable: '--font-body', display: 'swap' });

export const metadata: Metadata = {
  title: { default: 'مدن مصر — دليل محافظات مصر الـ٢٧', template: '%s | مدن مصر' },
  description:
    'دليل لمحافظات مصر الـ٢٧: السكان والمساحة والعاصمة والحكاية وأهم المواقع، مبني على Next.js وقاعدة بيانات Postgres.',
  metadataBase: new URL(process.env.SITE_URL ?? 'http://localhost:3000'),
  openGraph: { type: 'website', locale: 'ar_EG' },
};

export const viewport: Viewport = { themeColor: '#12100c', width: 'device-width', initialScale: 1 };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  let shortlistCount = 0;
  let totals = { population: 0, area: 0 };

  try {
    const [sessionId, stats] = await Promise.all([readSessionId(), getStats()]);
    if (sessionId) shortlistCount = await countShortlist(sessionId);
    totals = { population: stats.population, area: stats.area_km2 };
  } catch {
    // Database unreachable; pages render their own error state.
  }

  return (
    <html lang="ar" dir="rtl" className={`${display.variable} ${body.variable}`}>
      <head>
        {/* Reveal animations only hide content when JavaScript is actually running. */}
        <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js')" }} />
      </head>
      <body>
        <ShortlistProvider>
          <SiteHeader shortlistCount={shortlistCount} />
          <main>{children}</main>
          <SiteFooter population={num(totals.population)} area={num(totals.area)} />
        </ShortlistProvider>
      </body>
    </html>
  );
}
