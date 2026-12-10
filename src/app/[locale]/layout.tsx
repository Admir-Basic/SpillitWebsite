import type { Metadata } from 'next';
import { Bricolage_Grotesque, Inter } from 'next/font/google';
import { notFound } from 'next/navigation';
import Script from 'next/script';
import { locale as rootLocale } from 'next/root-params';
import { hasLocale, NextIntlClientProvider } from 'next-intl';
import { getTranslations } from 'next-intl/server';

import { SiteFooter } from '@/components/site-footer';
import { SiteHeader } from '@/components/site-header';
import { routing } from '@/i18n/routing';
import { env } from '@/lib/env';
import { ogLocales } from '@/lib/seo';
import { themeCss, themeInitScript } from '@/theme/css';
import '../globals.css';

const display = Bricolage_Grotesque({
  variable: '--font-bricolage',
  subsets: ['latin', 'latin-ext'],
});

const body = Inter({
  variable: '--font-inter',
  subsets: ['latin', 'latin-ext'],
});

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata(): Promise<Metadata> {
  const locale = await rootLocale();
  const t = await getTranslations('Metadata');
  return {
    // Relative URLs in metadata (canonical, alternates, OG) resolve against the public site URL.
    metadataBase: new URL(env.siteUrl),
    applicationName: 'Spillit',
    title: { default: t('title'), template: t('titleTemplate', { page: '%s' }) },
    description: t('description'),
    // Defaults for pages without their own `pageMetadata()`; the image comes from opengraph-image.tsx.
    openGraph: {
      type: 'website',
      siteName: 'Spillit',
      title: t('title'),
      description: t('description'),
      locale: hasLocale(routing.locales, locale) ? ogLocales[locale] : ogLocales.en,
    },
    twitter: { card: 'summary_large_image', title: t('title'), description: t('description') },
  };
}

export default async function LocaleLayout({ children }: LayoutProps<'/[locale]'>) {
  const locale = await rootLocale();
  if (!hasLocale(routing.locales, locale)) notFound();

  const t = await getTranslations('Nav');

  return (
    <html lang={locale} suppressHydrationWarning className={`${display.variable} ${body.variable} h-full`}>
      <head>
        <style dangerouslySetInnerHTML={{ __html: themeCss }} />
        {/* Saved theme choice before first paint; `suppressHydrationWarning` covers the attribute it sets. */}
        <Script id="theme-init" strategy="beforeInteractive">
          {themeInitScript}
        </Script>
      </head>
      <body className="flex min-h-full flex-col">
        <NextIntlClientProvider>
          <a
            href="#main"
            className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-pill focus:bg-text focus:px-4 focus:py-2 focus:text-bg"
          >
            {t('skipToContent')}
          </a>
          <SiteHeader />
          <main id="main" className="flex-1">
            {children}
          </main>
          <SiteFooter />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
