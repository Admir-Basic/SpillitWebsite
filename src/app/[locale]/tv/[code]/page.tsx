import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { Suspense } from 'react';

import { StoreButtons } from '@/components/store-buttons';
import { TvScreen } from '@/components/tv/tv-screen';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('Tv');
  // Screen links belong to one game: never indexed, never in the sitemap (robots.ts disallows /tv/ too).
  return { title: t('title'), description: t('description'), robots: { index: false, follow: false } };
}

type TvPageProps = PageProps<'/[locale]/tv/[code]'>;

/**
 * TV screen of a quick game (PLAN.md §3.17): `/tv/<code>` on a TV or laptop in the room shows the lobby with a QR
 * code for guests, the current question, the results and the summary. Spectator only — nobody votes here.
 * The code is request-specific, so the part that reads it renders inside <Suspense> (Cache Components).
 */
export default async function TvPage({ params }: TvPageProps) {
  const t = await getTranslations('Tv');

  return (
    <Suspense
      fallback={
        <p role="status" className="py-24 text-center text-text-muted">
          {t('loading')}
        </p>
      }
    >
      <TvContent params={params} />
    </Suspense>
  );
}

async function TvContent({ params }: Pick<TvPageProps, 'params'>) {
  const { code } = await params;
  return (
    <TvScreen
      code={code}
      storeButtons={{
        ink: <StoreButtons align="center" />,
        inverse: <StoreButtons align="center" tone="inverse" />,
      }}
    />
  );
}
