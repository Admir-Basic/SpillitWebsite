import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';

import { Faq, type FaqItem } from '@/components/faq';
import { Logo } from '@/components/logo';
import { QuestionMarquee } from '@/components/question-marquee';
import { Reveal } from '@/components/reveal';
import { StoreButtons } from '@/components/store-buttons';
import { TryQuestion } from '@/components/try-question';
import { showcasePacks } from '@/content/packs';
import type { Locale } from '@/i18n/routing';
import { pageMetadata } from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  const locale = (await getLocale()) as Locale;
  const t = await getTranslations('Metadata');
  return pageMetadata({ locale, path: '', description: t('description'), socialTitle: t('title') });
}

const steps = ['create', 'invite', 'play'] as const;

/** Game modes (PLAN.md §5), shown as a plain list: name + one real example question. */
const modes = [
  'whoMostLikely',
  'yesNo',
  'wouldYouRather',
  'duel',
  'duo',
  'teams',
  'predict',
  'whatWouldTheyDo',
] as const;

export default async function HomePage() {
  const t = await getTranslations('Home');

  return (
    <>
      {/* Hero: one statement + a question you can actually vote on */}
      <section
        aria-labelledby="hero-title"
        className="mx-auto grid w-full max-w-6xl items-start gap-12 px-4 pt-10 pb-12 sm:px-6 md:grid-cols-[1.1fr_1fr] md:gap-16 md:pt-20 md:pb-16"
      >
        <div className="flex min-w-0 flex-col gap-6 md:pt-6">
          <h1
            id="hero-title"
            className="font-display text-[2.7rem] leading-[1.02] font-extrabold tracking-[-0.03em] text-balance sm:text-6xl lg:text-[4.5rem]"
          >
            {t('title')}
          </h1>
          <p className="max-w-lg text-lg leading-relaxed text-text-muted">{t('subtitle')}</p>
          <div id="download" className="flex scroll-mt-24 flex-col gap-3 pt-2">
            <StoreButtons />
            <p className="text-sm text-text-muted">{t('heroNote')}</p>
          </div>
        </div>
        <TryQuestion />
      </section>

      <QuestionMarquee />

      {/* How it goes: three calm boxes */}
      <section aria-labelledby="how-title" className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 md:py-20">
        <Reveal>
          <h2 id="how-title" className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
            {t('how.title')}
          </h2>
          <p className="mt-3 text-lg text-text-muted">{t('how.subtitle')}</p>
        </Reveal>
        <ol className="mt-10 grid gap-4 md:grid-cols-3">
          {steps.map((key, index) => (
            <Reveal
              key={key}
              as="li"
              delay={index * 100}
              className="flex flex-col gap-3 rounded-card border border-border bg-surface p-6 transition-transform duration-300 hover:-translate-y-1"
            >
              <span
                aria-hidden
                className="grid size-10 place-items-center rounded-full bg-primary-soft font-display text-lg font-extrabold text-primary-text tabular-nums"
              >
                {index + 1}
              </span>
              <h3 className="font-display text-xl font-bold">{t(`how.steps.${key}.title`)}</h3>
              <p className="leading-relaxed text-text-muted">{t(`how.steps.${key}.body`)}</p>
            </Reveal>
          ))}
        </ol>
      </section>

      {/* Game modes: one box, a list of real example questions */}
      <section aria-labelledby="modes-title" className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 md:py-20">
        <div className="grid gap-10 md:grid-cols-[1fr_2fr] md:gap-12">
          <Reveal className="flex flex-col gap-3 md:sticky md:top-8 md:self-start">
            <h2 id="modes-title" className="font-display text-3xl font-extrabold tracking-tight text-balance sm:text-4xl">
              {t('modes.title')}
            </h2>
            <p className="text-lg text-text-muted">{t('modes.subtitle')}</p>
          </Reveal>
          <Reveal className="rounded-card border border-border bg-surface p-2 sm:p-3">
            <dl className="divide-y divide-border">
              {modes.map((mode) => (
                <div
                  key={mode}
                  className="grid gap-1 rounded-input px-4 py-4 transition-colors hover:bg-surface-alt sm:grid-cols-[9.5rem_1fr] sm:gap-6"
                >
                  <dt className="text-sm font-semibold text-primary-text sm:pt-1">{t(`modes.items.${mode}.name`)}</dt>
                  <dd className="font-display text-lg leading-snug font-semibold text-balance sm:text-xl">
                    {t(`modes.items.${mode}.example`)}
                  </dd>
                </div>
              ))}
            </dl>
          </Reveal>
        </div>
      </section>

      {/* Packs: small cards, the emoji is the color and it wiggles on hover */}
      <section aria-labelledby="packs-title" className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 md:py-20">
        <Reveal className="flex max-w-2xl flex-col gap-3">
          <h2 id="packs-title" className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
            {t('packs.title')}
          </h2>
          <p className="text-lg text-text-muted">{t('packs.subtitle')}</p>
        </Reveal>
        <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {showcasePacks.map((pack, index) => (
            <Reveal
              key={pack.key}
              as="li"
              delay={(index % 4) * 80}
              className="group flex flex-col gap-3 rounded-card border border-border bg-surface p-5 transition-transform duration-300 hover:-translate-y-1"
            >
              <div className="flex items-start justify-between gap-2">
                <span
                  className="grid size-14 place-items-center rounded-input bg-surface-alt text-3xl leading-none group-hover:animate-wiggle"
                  role="img"
                  aria-hidden
                >
                  {pack.emoji}
                </span>
                {pack.adult ? (
                  <span className="rounded-pill border border-border px-2 py-0.5 text-xs font-semibold text-text-muted">
                    {t('packs.adult')}
                  </span>
                ) : null}
              </div>
              <h3 className="font-display text-lg font-bold">{t(`packs.items.${pack.key}.name`)}</h3>
              <p className="text-sm leading-relaxed text-text-muted">{t(`packs.items.${pack.key}.subtitle`)}</p>
            </Reveal>
          ))}
        </ul>
        <Reveal>
          <p className="mt-8 max-w-2xl text-text-muted">
            {t('packs.more')} {t('packs.adultNote')}
          </p>
        </Reveal>
      </section>

      {/* FAQ in a box */}
      <section aria-labelledby="faq-title" className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 md:py-20">
        <div className="grid gap-10 md:grid-cols-[1fr_2fr] md:gap-12">
          <Reveal>
            <h2 id="faq-title" className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
              {t('faq.title')}
            </h2>
          </Reveal>
          <Reveal className="rounded-card border border-border bg-surface px-5 sm:px-7">
            <Faq items={t.raw('faq.items') as FaqItem[]} />
          </Reveal>
        </div>
      </section>

      {/* Closing band (the one dark block, a nod to the app's night look) */}
      <section aria-labelledby="cta-title" className="mx-auto w-full max-w-6xl px-4 pt-4 pb-20 sm:px-6">
        <Reveal className="flex flex-col gap-6 rounded-card bg-band px-6 py-14 text-on-dark sm:px-12 md:flex-row md:items-end md:justify-between md:py-16">
          <div className="flex max-w-xl flex-col gap-4">
            <Logo size={56} wordmark={false} className="animate-float" />
            <h2 id="cta-title" className="font-display text-4xl font-extrabold tracking-tight text-balance sm:text-5xl">
              {t('cta.title')}
            </h2>
            <p className="text-lg opacity-80">{t('cta.body')}</p>
          </div>
          <StoreButtons tone="inverse" />
        </Reveal>
      </section>
    </>
  );
}
