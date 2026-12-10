import { LinkIcon, Unlink, Users, WifiOff } from 'lucide-react';
import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { Suspense, type ReactNode } from 'react';

import { CopyButton } from '@/components/copy-button';
import { StoreButtons } from '@/components/store-buttons';
import { Link } from '@/i18n/navigation';
import { env } from '@/lib/env';
import { isValidReferralCode, lookupInvite } from '@/lib/invite-api';
import { buttonPrimary } from '@/lib/ui';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('Invite');
  // Invite links are private: never indexed, never in the sitemap (robots.ts disallows /j/ too).
  return { title: t('title'), description: t('description'), robots: { index: false, follow: false } };
}

type InvitePageProps = PageProps<'/[locale]/j/[code]'>;

/**
 * Invite landing (PLAN.md §11). With the app installed, Universal/App Links open `/j/*` in the app directly
 * (see public/.well-known); this page is the fallback for everyone else. The invite code and `?r=` referral
 * are request-specific, so everything that uses them renders inside <Suspense> (Cache Components).
 */
export default async function InvitePage({ params, searchParams }: InvitePageProps) {
  const t = await getTranslations('Invite');

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col items-center gap-6 px-4 py-12 text-center sm:px-6 sm:py-16">
      <Suspense
        fallback={
          <p role="status" className="py-24 text-text-muted">
            {t('loading')}
          </p>
        }
      >
        <InviteContent params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function InviteContent({ params, searchParams }: Pick<InvitePageProps, 'params' | 'searchParams'>) {
  const [{ code }, query] = await Promise.all([params, searchParams]);
  const t = await getTranslations('Invite');
  const tNotFound = await getTranslations('NotFound');

  const rawRef = typeof query.r === 'string' ? query.r : undefined;
  const ref = rawRef && isValidReferralCode(rawRef) ? rawRef : undefined;
  const refQuery = ref ? `?r=${encodeURIComponent(ref)}` : '';

  // The app's `j/[code]` route reads `r` (referral of the member who shared the link).
  const appLink = `spillit://j/${encodeURIComponent(code)}${refQuery}`;
  // Pasting this link into the app's "Join a group" screen opens the same invite (parseJoinInput).
  const shareLink = `${env.siteUrl}/j/${encodeURIComponent(code)}${refQuery}`;
  // Deferred deep link groundwork: Google Play hands `referrer` to the app after install (Install Referrer API).
  const playReferrer = `invite=${code}`;

  const lookup = await lookupInvite(code);

  if (lookup.status === 'notFound') {
    return (
      <>
        <StateMessage icon={<Unlink aria-hidden className="size-8" />} title={t('invalidTitle')} body={t('invalidBody')} />
        <NoAppSection playReferrer={undefined} />
        <Link href="/" className="font-semibold text-highlight underline-offset-4 hover:underline">
          {tNotFound('back')}
        </Link>
      </>
    );
  }

  const actions = (
    <div className="flex w-full flex-col items-center gap-3">
      <a
        href={appLink}
        className={`${buttonPrimary} w-full px-8 py-3.5 text-lg sm:w-auto`}
      >
        <LinkIcon aria-hidden className="size-5" />
        {t('openInApp')}
      </a>
      <CopyButton value={shareLink} label={t('copy')} copiedLabel={t('copied')} failedLabel={t('copyFailed')} />
      <p className="w-full max-w-sm truncate rounded-input bg-surface px-4 py-2 font-mono text-xs text-text-muted" title={shareLink}>
        <span className="sr-only">{t('linkLabel')}: </span>
        {shareLink}
      </p>
    </div>
  );

  if (lookup.status === 'error') {
    return (
      <>
        <StateMessage icon={<WifiOff aria-hidden className="size-8" />} title={t('errorTitle')} body={t('errorBody')} />
        {actions}
        <NoAppSection playReferrer={playReferrer} />
      </>
    );
  }

  const { name, memberCount, maxMembers } = lookup.invite;
  const isFull = memberCount >= maxMembers;

  return (
    <>
      <div className="flex w-full flex-col items-center gap-4 rounded-card border border-border bg-surface px-6 py-10">
        <h1 className="flex flex-col gap-2 font-display">
          <span className="text-lg font-semibold text-text-muted">{t('invitedTo')}</span>
          <span className="text-4xl font-extrabold tracking-tight break-words text-balance sm:text-5xl">{name}</span>
        </h1>
        <p className="inline-flex items-center gap-2 rounded-pill bg-surface-alt px-4 py-1.5 text-sm font-semibold">
          <Users aria-hidden className="size-4" />
          {t('members', { count: memberCount, max: maxMembers })}
        </p>
        {isFull ? <p className="rounded-input bg-sun-soft px-4 py-2 text-sm font-medium text-sun-text">{t('full')}</p> : null}
      </div>
      <p className="text-lg text-text-muted">{t('subtitle')}</p>
      {actions}
      <NoAppSection playReferrer={playReferrer} />
      <p className="text-xs text-text-muted">{t('privacy')}</p>
    </>
  );
}

function StateMessage({ icon, title, body }: { icon: ReactNode; title: string; body: string }) {
  return (
    <div className="flex flex-col items-center gap-3">
      <span className="text-pink-text">{icon}</span>
      <h1 className="font-display text-3xl font-extrabold tracking-tight text-balance sm:text-4xl">{title}</h1>
      <p className="text-lg text-text-muted">{body}</p>
    </div>
  );
}

async function NoAppSection({ playReferrer }: { playReferrer: string | undefined }) {
  const t = await getTranslations('Invite');
  return (
    <section aria-labelledby="no-app-title" className="flex w-full flex-col items-center gap-3 border-t border-border pt-8">
      <h2 id="no-app-title" className="font-display text-xl font-bold">
        {t('noApp')}
      </h2>
      <p className="text-sm text-text-muted">{t('noAppSteps')}</p>
      <StoreButtons playReferrer={playReferrer} align="center" />
    </section>
  );
}
