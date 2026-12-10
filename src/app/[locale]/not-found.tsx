import { getTranslations } from 'next-intl/server';

import { Link } from '@/i18n/navigation';
import { buttonPrimary } from '@/lib/ui';

export default async function NotFound() {
  const t = await getTranslations('NotFound');

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col items-center gap-4 px-6 py-24 text-center">
      <p aria-hidden className="text-6xl">
        🫗
      </p>
      <h1 className="font-display text-4xl font-extrabold tracking-tight">{t('title')}</h1>
      <p className="text-text-muted">{t('body')}</p>
      <Link href="/" className={buttonPrimary}>
        {t('back')}
      </Link>
    </div>
  );
}
