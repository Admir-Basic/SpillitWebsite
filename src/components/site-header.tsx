import { getTranslations } from 'next-intl/server';

import { Link } from '@/i18n/navigation';
import { LocaleSwitcher } from './locale-switcher';
import { Logo } from './logo';
import { ThemeToggle } from './theme-toggle';
import { buttonSmall } from '@/lib/ui';

export async function SiteHeader() {
  const t = await getTranslations('Nav');

  return (
    <header className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 py-5 sm:px-6">
      <Link href="/" className="group text-2xl text-text">
        <Logo size={34} />
      </Link>
      <nav aria-label={t('main')} className="flex items-center gap-2 text-sm font-medium sm:gap-4">
        <Link href="/support" className="hidden text-text-muted hover:text-text sm:inline">
          {t('support')}
        </Link>
        <ThemeToggle />
        <LocaleSwitcher />
        <Link
          href="/#download"
          className={`${buttonSmall} whitespace-nowrap`}
        >
          {t('download')}
        </Link>
      </nav>
    </header>
  );
}
