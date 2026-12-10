'use client';

import { RotateCcw } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useState, type CSSProperties } from 'react';

/** Votes the "rest of the group" already cast, per name (same order as `Home.demo.names`). */
const OTHERS = [3, 5, 1, 2];

/** Confetti pieces: direction, rotation and result-bar color (deterministic → no hydration surprises). */
const CONFETTI = Array.from({ length: 16 }, (_, i) => {
  const angle = (i / 16) * Math.PI * 2;
  const dist = 70 + (i % 4) * 22;
  return {
    dx: `${Math.round(Math.cos(angle) * dist)}px`,
    dy: `${Math.round(Math.sin(angle) * dist - 30)}px`,
    rot: `${(i % 2 ? 1 : -1) * (180 + i * 25)}deg`,
    color: `var(--sp-bar-${(i % 5) + 1})`,
  };
});

function Confetti() {
  // Removed after the burst so no piece can linger (e.g. when the tab was in the background).
  const [done, setDone] = useState(false);
  useEffect(() => {
    const id = setTimeout(() => setDone(true), 1400);
    return () => clearTimeout(id);
  }, []);
  if (done) return null;
  return (
    <div aria-hidden className="pointer-events-none absolute top-1/3 left-1/2 z-10">
      {CONFETTI.map((c, i) => (
        <span
          key={i}
          className="absolute size-2 rounded-[2px]"
          style={
            {
              background: c.color,
              '--dx': c.dx,
              '--dy': c.dy,
              '--rot': c.rot,
              animation: `confetti 0.9s ease-out ${i * 12}ms both`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}

/**
 * Hero demo: a real question of the day the visitor can vote on, then the results appear —
 * exactly the loop of the app (vote first, results after), instead of a static screenshot.
 */
export function TryQuestion() {
  const t = useTranslations('Home');
  const names = t.raw('demo.names') as string[];
  const [vote, setVote] = useState<number | null>(null);
  // Bars start at 0 and grow on the next frame after a vote (like the app's results).
  const [grown, setGrown] = useState(false);
  useEffect(() => {
    if (vote === null) return;
    const id = requestAnimationFrame(() => setGrown(true));
    return () => {
      cancelAnimationFrame(id);
      setGrown(false);
    };
  }, [vote]);

  const counts = OTHERS.map((n, i) => n + (vote === i ? 1 : 0));
  const total = counts.reduce((a, b) => a + b, 0);
  const top = Math.max(...counts);
  const agrees = vote !== null && counts[vote] === top;

  return (
    <div className="relative w-full animate-float rounded-card border border-border bg-surface p-5 shadow-[0_24px_60px_-30px] shadow-primary/40 sm:p-7">
      {vote !== null ? <Confetti key={vote} /> : null}
      <p className="text-sm font-semibold text-primary-text">{t('demo.label')}</p>
      <p className="mt-3 font-display text-2xl leading-tight font-bold text-balance sm:text-[1.7rem]">{t('demo.question')}</p>

      {vote === null ? (
        <div className="mt-6">
          <p className="mb-3 text-sm text-text-muted">{t('demo.prompt')}</p>
          <ul className="grid grid-cols-2 gap-2.5">
            {names.map((name, i) => (
              <li key={name}>
                <button
                  type="button"
                  onClick={() => setVote(i)}
                  className="flex w-full items-center gap-3 rounded-input border border-border bg-bg px-3.5 py-3 text-left font-semibold transition-[transform,border-color] hover:-translate-y-0.5 hover:border-primary active:scale-95"
                >
                  <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full bg-surface-alt text-sm font-bold">
                    {name[0]}
                  </span>
                  {name}
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <div className="mt-6" aria-live="polite">
          <ul className="flex flex-col gap-2.5">
            {names
              .map((name, i) => ({ name, i, count: counts[i]! }))
              .sort((a, b) => b.count - a.count)
              .map(({ name, i, count }) => {
                const pct = Math.round((count / total) * 100);
                const winner = count === top;
                return (
                  <li key={name} className="relative h-11 animate-pop-in overflow-hidden rounded-input bg-surface-alt">
                    <div
                      className={`absolute inset-y-0 left-0 rounded-input transition-[width] duration-700 ease-out motion-reduce:transition-none ${winner ? 'bg-primary' : 'bg-primary-soft'}`}
                      style={{ width: grown ? `${pct}%` : '0%' }}
                    />
                    <div className="relative flex h-full items-center justify-between px-3.5 text-sm font-semibold">
                      <span className={winner ? 'text-on-dark' : 'text-text'}>
                        {name}
                        {vote === i ? <span className="ml-2 font-normal opacity-80">✓</span> : null}
                      </span>
                      <span className="tabular-nums text-text">
                        {pct}% <span className="font-normal text-text-muted">· {t('demo.votes', { count })}</span>
                      </span>
                    </div>
                  </li>
                );
              })}
          </ul>
          <p className="mt-4 font-semibold">{agrees ? t('demo.agree') : t('demo.disagree')}</p>
          <button
            type="button"
            onClick={() => setVote(null)}
            className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-text-muted hover:text-text"
          >
            <RotateCcw aria-hidden className="size-4" />
            {t('demo.again')}
          </button>
        </div>
      )}
      <p className="mt-6 border-t border-border pt-4 text-sm text-text-muted">{t('demo.note')}</p>
    </div>
  );
}
