import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';

import { LegalDocument } from '@/components/legal-document';
import type { Locale } from '@/i18n/routing';
import { pageMetadata } from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  const locale = (await getLocale()) as Locale;
  const t = await getTranslations('Terms');
  return pageMetadata({
    locale,
    path: '/terms',
    title: t('title'),
    description: t('description'),
    socialTitle: `${t('title')} · Spillit`,
  });
}

// Text lives in messages/*.json (Terms.sections). Draft until reviewed by a lawyer (Legal.draft).
export default function TermsPage() {
  return <LegalDocument namespace="Terms" />;
}
