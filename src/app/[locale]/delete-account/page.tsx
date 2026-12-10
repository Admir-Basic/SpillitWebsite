import { CircleAlert } from 'lucide-react';
import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';

import { ContentList, ContentPage, ContentSection } from '@/components/content-page';
import { DeleteAccountForm } from '@/components/forms/delete-account-form';
import { Link } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { pageMetadata } from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  const locale = (await getLocale()) as Locale;
  const t = await getTranslations('DeleteAccount');
  return pageMetadata({
    locale,
    path: '/delete-account',
    title: t('title'),
    description: t('description'),
    socialTitle: `${t('title')} · Spillit`,
  });
}

/**
 * Required by Google Play (account deletion link in the store listing).
 * In-app deletion is immediate (`DELETE /v1/me`); the web form creates a DELETE_ACCOUNT support ticket (PLAN.md §11).
 */
export default async function DeleteAccountPage() {
  const t = await getTranslations('DeleteAccount');

  return (
    <ContentPage title={t('title')} intro={t('intro')}>
      <ContentSection title={t('inAppTitle')}>
        <ContentList ordered items={t.raw('inAppSteps') as string[]} />
      </ContentSection>

      <ContentSection title={t('whatTitle')}>
        <ContentList items={t.raw('whatList') as string[]} />
      </ContentSection>

      <section
        aria-labelledby="subscription-title"
        className="flex flex-col gap-2 rounded-card border border-sun/40 bg-sun-soft p-5 sm:p-6"
      >
        <h2 id="subscription-title" className="flex items-center gap-2 font-display text-xl font-bold text-sun-text">
          <CircleAlert aria-hidden className="size-5 shrink-0" />
          {t('subscriptionTitle')}
        </h2>
        <p className="text-text">{t('subscriptionBody')}</p>
      </section>

      <ContentSection title={t('keptTitle')}>
        <p>{t('keptBody')}</p>
        <Link href="/privacy" className="w-fit font-semibold text-highlight underline-offset-4 hover:underline">
          {t('privacyLink')}
        </Link>
      </ContentSection>

      <ContentSection id="request" title={t('webTitle')}>
        <p>{t('webBody')}</p>
        <div className="mt-2">
          <DeleteAccountForm />
        </div>
      </ContentSection>
    </ContentPage>
  );
}
