import { getTranslations } from 'next-intl/server';

/**
 * A slow, endless strip of real questions (two copies of the list → seamless loop). Pauses on hover;
 * with reduced motion it simply sits still.
 */
export async function QuestionMarquee() {
  const t = await getTranslations('Home');
  const questions = t.raw('marquee') as string[];

  return (
    <section aria-label={t('marqueeLabel')} className="overflow-hidden py-6">
      <div className="group flex w-max animate-marquee gap-3 hover:[animation-play-state:paused]">
        {[...questions, ...questions].map((q, i) => (
          <p
            key={i}
            aria-hidden={i >= questions.length || undefined}
            className="shrink-0 rounded-pill border border-border bg-surface px-5 py-2.5 font-display text-base font-semibold whitespace-nowrap"
          >
            {q}
          </p>
        ))}
      </div>
    </section>
  );
}
