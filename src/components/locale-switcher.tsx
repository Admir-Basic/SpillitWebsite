'use client';

import { useLocale, useTranslations } from 'next-intl';
import { Suspense } from 'react';

import { Link, usePathname } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';

export function LocaleSwitcher() {
  // usePathname() is request data under Cache Components, so the path-aware
  // version streams in; the fallback links to each locale's home page.
  return (
    <Suspense fallback={<LocalePills href="/" />}>
      <PathAwareLocalePills />
    </Suspense>
  );
}

function PathAwareLocalePills() {
  const pathname = usePathname();
  return <LocalePills href={pathname} />;
}

function LocalePills({ href }: { href: string }) {
  const t = useTranslations('Locale');
  const tNav = useTranslations('Nav');
  const current = useLocale();

  return (
    <div role="group" aria-label={tNav('language')} className="flex rounded-pill bg-surface p-1">
      {routing.locales.map((locale) => (
        <Link
          key={locale}
          href={href}
          locale={locale}
          lang={locale}
          title={t(locale)}
          aria-current={locale === current ? 'true' : undefined}
          className={
            locale === current
              ? 'rounded-pill bg-primary px-2.5 py-1 text-xs font-semibold text-on-dark uppercase'
              : 'rounded-pill px-2.5 py-1 text-xs font-semibold text-text-muted uppercase hover:text-text'
          }
        >
          {locale}
        </Link>
      ))}
    </div>
  );
}
