import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { Suspense } from 'react';

import { QuickGuest } from '@/components/quick/quick-guest';
import { StoreButtons } from '@/components/store-buttons';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('Quick');
  // Game links are private and short-lived: never indexed, never in the sitemap (robots.ts disallows /q/ too).
  return { title: t('title'), description: t('description'), robots: { index: false, follow: false } };
}

type QuickPageProps = PageProps<'/[locale]/q/[code]'>;

/**
 * Guests in a quick game (PLAN.md §3.12): the host shares `/q/<code>` and people at the party play in the browser,
 * no app needed. Unlike `/j/*` this is NOT an app link — the page itself is the game (see `QuickGuest`).
 * The code is request-specific, so the part that reads it renders inside <Suspense> (Cache Components).
 */
export default async function QuickPage({ params }: QuickPageProps) {
  const t = await getTranslations('Quick');

  return (
    <div className="mx-auto flex w-full max-w-md flex-col px-4 py-6 sm:py-10">
      <Suspense
        fallback={
          <p role="status" className="py-24 text-center text-text-muted">
            {t('loading')}
          </p>
        }
      >
        <QuickContent params={params} />
      </Suspense>
    </div>
  );
}

async function QuickContent({ params }: Pick<QuickPageProps, 'params'>) {
  const { code } = await params;
  return (
    <QuickGuest
      code={code}
      storeButtons={{
        ink: <StoreButtons align="center" />,
        inverse: <StoreButtons align="center" tone="inverse" />,
      }}
    />
  );
}
