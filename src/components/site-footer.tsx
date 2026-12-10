import { getTranslations } from 'next-intl/server';

import { Link } from '@/i18n/navigation';
import { Logo } from './logo';

export async function SiteFooter() {
  const t = await getTranslations('Footer');

  const links = [
    { href: '/terms', label: t('terms') },
    { href: '/privacy', label: t('privacy') },
    { href: '/delete-account', label: t('deleteAccount') },
    { href: '/support', label: t('support') },
  ] as const;

  return (
    <footer className="border-t border-border">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-4 py-8 sm:px-6 text-sm text-text-muted sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Logo size={26} className="text-lg text-text" />
          <p>{t('tagline')}</p>
        </div>
        <nav aria-label={t('legal')} className="flex flex-wrap gap-x-5 gap-y-2">
          {links.map(({ href, label }) => (
            <Link key={href} href={href} className="hover:text-text">
              {label}
            </Link>
          ))}
        </nav>
        {/* Static year: avoids a dynamic `new Date()` under Cache Components. */}
        <p>{t('copyright', { year: 2026 })}</p>
      </div>
    </footer>
  );
}
