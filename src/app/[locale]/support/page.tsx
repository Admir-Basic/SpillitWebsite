import { Smartphone } from 'lucide-react';
import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';

import { ContentPage, ContentSection } from '@/components/content-page';
import { Faq, type FaqItem } from '@/components/faq';
import { SupportForm } from '@/components/forms/support-form';
import type { Locale } from '@/i18n/routing';
import { pageMetadata } from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  const locale = (await getLocale()) as Locale;
  const t = await getTranslations('Support');
  return pageMetadata({
    locale,
    path: '/support',
    title: t('title'),
    description: t('description'),
    socialTitle: `${t('title')} · Spillit`,
  });
}

/** Contact form → same support inbox as the app's tickets (dashboard), plus FAQ (PLAN.md §11). */
export default async function SupportPage() {
  const t = await getTranslations('Support');

  return (
    <ContentPage title={t('title')} intro={t('intro')}>
      <section aria-labelledby="in-app-title" className="flex gap-4 rounded-card bg-primary-soft p-5 sm:p-6">
        <Smartphone aria-hidden className="mt-1 size-6 shrink-0 text-primary-text" />
        <div className="flex flex-col gap-1">
          <h2 id="in-app-title" className="font-display text-xl font-bold">
            {t('inAppTitle')}
          </h2>
          <p className="text-text">{t('inAppBody')}</p>
        </div>
      </section>

      <ContentSection id="contact" title={t('formTitle')}>
        <SupportForm />
      </ContentSection>

      <section aria-labelledby="faq-title" className="flex flex-col gap-4">
        <h2 id="faq-title" className="font-display text-2xl font-bold">
          {t('faqTitle')}
        </h2>
        <div className="rounded-card border border-border bg-surface px-5 sm:px-6">
          <Faq items={t.raw('faq') as FaqItem[]} />
        </div>
      </section>
    </ContentPage>
  );
}
