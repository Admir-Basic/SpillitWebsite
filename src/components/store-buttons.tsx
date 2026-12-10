import { getTranslations } from 'next-intl/server';

import { env } from '@/lib/env';

const buttonClass = 'inline-flex items-center justify-center rounded-pill px-6 py-3 text-sm font-semibold transition-colors';

/** `ink` on the paper background, `inverse` inside the dark closing band. */
const tones = {
  ink: { live: 'bg-text text-bg hover:bg-primary-deep hover:text-on-dark', soon: 'border border-border text-text-muted', badge: 'bg-surface-alt' },
  inverse: { live: 'bg-bg text-text hover:bg-accent hover:text-on-accent', soon: 'border border-text-muted/40 text-on-dark', badge: 'bg-on-dark/15' },
} as const;

/**
 * Google Play install referrer: Play passes `referrer` to the app after install (Install Referrer API),
 * so the app can open the invite automatically on first launch (deferred deep link groundwork, PLAN.md §11).
 */
function withPlayReferrer(url: string, referrer: string | undefined): string {
  if (!referrer) return url;
  try {
    const parsed = new URL(url);
    parsed.searchParams.set('referrer', referrer); // URLSearchParams encodes it (invite%3D<code>)
    return parsed.toString();
  } catch {
    return url;
  }
}

type StoreButtonsProps = {
  /** Raw install referrer for Google Play, e.g. `invite=<code>`; URL-encoded here. */
  playReferrer?: string;
  align?: 'start' | 'center';
  tone?: keyof typeof tones;
};

export async function StoreButtons({ playReferrer, align = 'start', tone = 'ink' }: StoreButtonsProps = {}) {
  const look = tones[tone];
  const t = await getTranslations('Store');

  const stores = [
    { key: 'appStore', label: t('appStore'), url: env.appStoreUrl },
    { key: 'googlePlay', label: t('googlePlay'), url: env.playStoreUrl && withPlayReferrer(env.playStoreUrl, playReferrer) },
  ] as const;

  return (
    <div className={`flex flex-wrap gap-3 ${align === 'center' ? 'justify-center' : ''}`}>
      {stores.map(({ key, label, url }) =>
        url ? (
          <a
            key={key}
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className={`${buttonClass} ${look.live}`}
          >
            {label}
            <span className="sr-only"> {t('opensInNewTab')}</span>
          </a>
        ) : (
          <span
            key={key}
            aria-disabled="true"
            className={`${buttonClass} cursor-not-allowed ${look.soon}`}
          >
            {label}
            <span className={`ml-2 rounded-pill px-2 py-0.5 text-xs ${look.badge}`}>{t('comingSoon')}</span>
          </span>
        ),
      )}
    </div>
  );
}
