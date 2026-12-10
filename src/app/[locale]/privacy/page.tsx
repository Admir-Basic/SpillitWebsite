import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';

import { LegalDocument } from '@/components/legal-document';
import type { Locale } from '@/i18n/routing';
import { pageMetadata } from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  const locale = (await getLocale()) as Locale;
  const t = await getTranslations('Privacy');
  return pageMetadata({
    locale,
    path: '/privacy',
    title: t('title'),
    description: t('description'),
    socialTitle: `${t('title')} · Spillit`,
  });
}

// GDPR policy (PLAN.md §11, §14.1). Text lives in messages/*.json (Privacy.sections); draft until legal review.
export default function PrivacyPage() {
  return <LegalDocument namespace="Privacy" />;
}
