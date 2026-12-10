'use client';

import { CircleSlash, Flame, UserX, WifiOff } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useRef, useState, type ReactNode } from 'react';

import {
  answerQuickQuestion,
  errorCode,
  getQuickGame,
  QuickApiError,
  safeHttpUrl,
  type MemberLite,
  type QuickGuestState,
  type QuickSummary,
} from '@/lib/quick-guest-api';
import { QuickQuestion, type AnswerErrorKey } from './quick-question';
import { Avatar, card, StateMessage, Tag, WaitingDots } from './quick-ui';

const POLL_MS = 2000;
const MAX_BACKOFF_MS = 15_000;

/** Answer errors that mean "my picture of the game is stale": refetch instead of showing a message. */
const STALE_CODES = new Set(['QUESTION_CLOSED', 'ALREADY_ANSWERED', 'QUESTION_NOT_OPEN', 'NOT_A_MEMBER', 'NOT_FOUND']);

const answerErrorKey = (code: string): AnswerErrorKey =>
  code === 'INVALID_CHOICE' || code === 'RATE_LIMITED' || code === 'NETWORK' ? code : 'GENERIC';

const isOver = (game: QuickGuestState) => game.removed || game.status === 'FINISHED' || game.status === 'CANCELLED';

/** Server-rendered store buttons (they read the store URLs and their own translations): on paper / on the dark band. */
export type StoreButtonSlots = { ink: ReactNode; inverse: ReactNode };

type QuickGameProps = {
  initial: QuickGuestState;
  storeButtons: StoreButtonSlots;
};

/**
 * The game as a guest sees it. State comes from polling `GET /v1/quick-guest/games/:id` every 2 s while the tab is
 * visible (paused when hidden, refetched at once on focus, backing off on errors) until the game is over.
 */
export function QuickGame({ initial, storeButtons }: QuickGameProps) {
  const t = useTranslations('Quick');
  const locale = useLocale();
  const [game, setGame] = useState(initial);
  /** 404/403 while polling: the game is gone or this browser's account is no longer a player. */
  const [gone, setGone] = useState(false);
  const [offline, setOffline] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [answerError, setAnswerError] = useState<{ questionId: string; key: AnswerErrorKey } | null>(null);
  /** Bumped when my own answer lands: a poll that started before it must not overwrite the newer state. */
  const epoch = useRef(0);

  const gameId = game.id;
  const stopped = gone || isOver(game);

  useEffect(() => {
    if (stopped) return;
    let cancelled = false;
    let inFlight = false;
    let failures = 0;
    let timer: number | undefined;
    let controller: AbortController | null = null;

    function schedule(ms: number) {
      window.clearTimeout(timer);
      if (!cancelled && !document.hidden) timer = window.setTimeout(() => void tick(), ms);
    }

    async function tick() {
      if (cancelled || inFlight || document.hidden) return;
      inFlight = true;
      controller = new AbortController();
      const startedAt = epoch.current;
      try {
        const next = await getQuickGame(locale, gameId, controller.signal);
        if (cancelled) return;
        failures = 0;
        setOffline(false);
        if (startedAt === epoch.current) {
          // Same data → same object: nothing below re-renders between polls.
          setGame((prev) => (JSON.stringify(prev) === JSON.stringify(next) ? prev : next));
        }
        schedule(POLL_MS);
      } catch (error) {
        if (cancelled) return;
        if (error instanceof QuickApiError && (error.status === 404 || error.status === 403)) {
          setGone(true);
          return;
        }
        failures += 1;
        if (failures >= 2) setOffline(true);
        const rateLimited = error instanceof QuickApiError && error.status === 429;
        schedule(Math.min(MAX_BACKOFF_MS, rateLimited ? MAX_BACKOFF_MS : POLL_MS * 2 ** failures));
      } finally {
        inFlight = false;
      }
    }

    // Back on the tab (or back online): fetch right away instead of waiting for the timer.
    function wake() {
      window.clearTimeout(timer);
      if (!document.hidden) void tick();
    }

    document.addEventListener('visibilitychange', wake);
    window.addEventListener('focus', wake);
    window.addEventListener('online', wake);
    schedule(POLL_MS);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      controller?.abort();
      document.removeEventListener('visibilitychange', wake);
      window.removeEventListener('focus', wake);
      window.removeEventListener('online', wake);
    };
  }, [gameId, locale, stopped]);

  const current = game.current;

  const submit = async (choice: string[]) => {
    if (!current || submitting) return;
    const questionId = current.id;
    setSubmitting(true);
    setAnswerError(null);
    try {
      const next = await answerQuickQuestion(locale, gameId, questionId, choice);
      epoch.current += 1;
      setGame(next);
    } catch (error) {
      const code = errorCode(error);
      if (STALE_CODES.has(code)) {
        try {
          const next = await getQuickGame(locale, gameId);
          epoch.current += 1;
          setGame(next);
        } catch {
          // The poll catches up.
        }
      } else {
        setAnswerError({ questionId, key: answerErrorKey(code) });
      }
    } finally {
      setSubmitting(false);
    }
  };

  // One sentence per phase for screen readers; it changes only when the phase does.
  let announcement = '';
  if (gone) announcement = t('ended.goneTitle');
  else if (game.removed) announcement = t('ended.removedTitle');
  else if (game.status === 'CANCELLED') announcement = t('ended.cancelledTitle');
  else if (game.status === 'FINISHED') announcement = t('summary.title');
  else if (game.status === 'LOBBY') announcement = t('lobby.title', { host: game.host.nickname });
  else if (current) {
    const position = t('play.progressLabel', { current: game.currentIndex + 1, total: game.questionCount });
    announcement =
      current.status === 'CLOSED'
        ? `${position}. ${t('announce.results')}`
        : current.myAnswer
          ? `${position}. ${t('play.waitingOthers')}`
          : `${position}. ${current.text ?? ''}`;
  }

  let content;
  if (gone) {
    content = (
      <EndState icon={<CircleSlash aria-hidden className="size-8" />} title={t('ended.goneTitle')} body={t('ended.goneBody')} storeButtons={storeButtons.ink} />
    );
  } else if (game.removed) {
    content = (
      <EndState icon={<UserX aria-hidden className="size-8" />} title={t('ended.removedTitle')} body={t('ended.removedBody')} storeButtons={storeButtons.ink} />
    );
  } else if (game.status === 'CANCELLED') {
    content = (
      <EndState
        icon={<CircleSlash aria-hidden className="size-8" />}
        title={t('ended.cancelledTitle')}
        body={t('ended.cancelledBody', { host: game.host.nickname })}
        storeButtons={storeButtons.ink}
      />
    );
  } else if (game.status === 'FINISHED') {
    content = <Finished game={game} storeButtons={storeButtons} />;
  } else if (game.status === 'LOBBY') {
    content = <Lobby game={game} />;
  } else {
    content = (
      <>
        <Progress game={game} />
        {game.mode === 'HOT_SEAT' && game.target ? <HotSeatBanner target={game.target} compact /> : null}
        {current ? (
          <QuickQuestion
            key={current.id}
            question={current}
            host={game.host}
            submitting={submitting}
            error={answerError?.questionId === current.id ? answerError.key : null}
            onSubmit={(choice) => void submit(choice)}
          />
        ) : (
          <p className={`${card} px-5 py-10 text-center text-text-muted`}>{t('play.loadingQuestion')}</p>
        )}
      </>
    );
  }

  return (
    <div className="flex w-full flex-col gap-4">
      <p role="status" className="sr-only">
        {announcement}
      </p>
      {/* Reserved height: the banner appearing never pushes the question around. */}
      {!stopped ? (
        <div className="min-h-6" aria-live="polite">
          {offline ? (
            <p className="flex items-center justify-center gap-2 text-sm font-medium text-sun-text">
              <WifiOff aria-hidden className="size-4" />
              {t('offline')}
            </p>
          ) : (
            <p className="truncate text-center text-sm text-text-muted">
              {game.pack.emoji ? <span aria-hidden>{game.pack.emoji} </span> : null}
              {game.pack.name} · {t('playingAs', { name: game.me.nickname })}
            </p>
          )}
        </div>
      ) : null}
      {content}
    </div>
  );
}

function HotSeatBanner({ target, compact = false }: { target: MemberLite; compact?: boolean }) {
  const t = useTranslations('Quick.hotSeat');
  return (
    <p className={`flex items-center gap-3 rounded-input bg-pink-soft text-pink-text ${compact ? 'px-3.5 py-2 text-sm' : 'px-4 py-3'}`}>
      <Flame aria-hidden className="size-5 shrink-0" />
      <span className="min-w-0 break-words">
        <span className="font-bold">{t('label')}</span> · {t('about', { name: target.nickname })}
      </span>
    </p>
  );
}

function Lobby({ game }: { game: QuickGuestState }) {
  const t = useTranslations('Quick');
  const guests = new Set(game.guestIds);
  return (
    <>
      <section className={`${card} flex flex-col items-center gap-3 px-5 py-8 text-center`}>
        <WaitingDots />
        <h1 className="font-display text-2xl leading-tight font-extrabold text-balance break-words sm:text-3xl">
          {t('lobby.title', { host: game.host.nickname })}
        </h1>
        <p className="text-text-muted">{t('lobby.body')}</p>
      </section>
      {game.mode === 'HOT_SEAT' && game.target ? <HotSeatBanner target={game.target} /> : null}
      <section className={`${card} flex flex-col gap-3 p-5`} aria-labelledby="quick-players">
        <h2 id="quick-players" className="font-display text-lg font-bold">
          {t('lobby.players', { count: game.players.length })}
        </h2>
        <ul className="flex flex-col gap-2.5">
          {game.players.map((player) => (
            <li key={player.userId} className="flex min-w-0 items-center gap-3">
              <Avatar name={player.nickname} url={player.avatarUrl} />
              <span className="min-w-0 flex-1 truncate font-semibold">{player.nickname}</span>
              {player.userId === game.me.userId ? <Tag tone="primary">{t('you')}</Tag> : null}
              {player.userId === game.host.userId ? <Tag>{t('host')}</Tag> : null}
              {guests.has(player.userId) && player.userId !== game.me.userId ? <Tag>{t('guest')}</Tag> : null}
              {game.target?.userId === player.userId ? <Tag tone="pink">{t('hotSeat.label')}</Tag> : null}
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

function Progress({ game }: { game: QuickGuestState }) {
  const t = useTranslations('Quick.play');
  const position = Math.min(game.currentIndex + 1, game.questionCount);
  const current = game.current;
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between gap-3 text-sm font-semibold">
        <span className="tabular-nums" aria-label={t('progressLabel', { current: position, total: game.questionCount })}>
          {t('progress', { current: position, total: game.questionCount })}
        </span>
        {/* Always rendered (maybe empty) so the row keeps its height. */}
        <span className="text-text-muted tabular-nums">
          {current && current.status === 'OPEN' ? t('answered', { answered: current.answersCount, total: current.eligibleCount }) : ''}
        </span>
      </div>
      <div aria-hidden className="h-1.5 overflow-hidden rounded-pill bg-surface-alt">
        <div
          className="h-full rounded-pill bg-primary transition-[width] duration-500 motion-reduce:transition-none"
          style={{ width: `${game.questionCount > 0 ? (position / game.questionCount) * 100 : 0}%` }}
        />
      </div>
    </div>
  );
}

function Finished({ game, storeButtons }: { game: QuickGuestState; storeButtons: StoreButtonSlots }) {
  const t = useTranslations('Quick');
  const inviteUrl = safeHttpUrl(game.inviteUrl);
  return (
    <>
      <header className="flex flex-col items-center gap-1 pt-2 text-center">
        <h1 className="font-display text-3xl font-extrabold tracking-tight text-balance">{t('summary.title')}</h1>
        <p className="text-text-muted">
          {game.pack.emoji ? <span aria-hidden>{game.pack.emoji} </span> : null}
          {game.pack.name}
        </p>
      </header>
      {game.summary ? <Summary summary={game.summary} target={game.target} /> : null}
      <section className="flex flex-col items-center gap-4 rounded-card bg-band px-5 py-8 text-center text-on-dark" aria-labelledby="quick-cta">
        <h2 id="quick-cta" className="font-display text-2xl leading-tight font-extrabold text-balance">
          {t('cta.title')}
        </h2>
        <p className="text-on-dark/80">{t('cta.body')}</p>
        {storeButtons.inverse}
        {inviteUrl ? (
          <>
            <a
              href={inviteUrl}
              className="inline-flex min-h-12 items-center justify-center rounded-pill bg-accent px-6 py-3 font-semibold text-on-accent transition-opacity hover:opacity-90"
            >
              {t('cta.joinGroup')}
            </a>
            <p className="text-sm text-on-dark/80">{t('cta.joinGroupHint', { host: game.host.nickname })}</p>
          </>
        ) : null}
      </section>
    </>
  );
}

function Summary({ summary, target }: { summary: QuickSummary; target: MemberLite | null }) {
  const t = useTranslations('Quick.summary');
  const tPlay = useTranslations('Quick.play');
  const knowsBest = (summary.knowsBest ?? []).slice(0, 5);
  return (
    <>
      {!target && (summary.mostPicked || summary.mostInSync) ? (
        <div className="grid grid-cols-2 gap-2.5">
          {summary.mostPicked ? (
            <Highlight
              tone="border-pink bg-pink-soft text-pink-text"
              title={t('mostPicked')}
              member={summary.mostPicked.member}
              detail={t('votes', { count: summary.mostPicked.count })}
            />
          ) : null}
          {summary.mostInSync ? (
            <Highlight
              tone="border-sky bg-sky-soft text-sky-text"
              title={t('mostInSync')}
              member={summary.mostInSync.member}
              detail={t('matches', { count: summary.mostInSync.matches })}
            />
          ) : null}
        </div>
      ) : null}

      {target && knowsBest.length > 0 ? (
        <section className={`${card} flex flex-col gap-3 p-5`}>
          <h2 className="font-display text-lg font-bold break-words">{t('knowsBest', { name: target.nickname })}</h2>
          <ol className="flex flex-col gap-2.5">
            {knowsBest.map((row, i) => (
              <li key={row.member.userId} className="flex min-w-0 items-center gap-3">
                <span className="w-4 text-sm font-bold text-text-muted tabular-nums">{i + 1}</span>
                <Avatar name={row.member.nickname} url={row.member.avatarUrl} size="sm" />
                <span className="min-w-0 flex-1 truncate font-semibold">{row.member.nickname}</span>
                <span className="text-sm font-semibold text-primary-text tabular-nums">{t('knowsScore', { matches: row.matches, total: row.total })}</span>
              </li>
            ))}
          </ol>
        </section>
      ) : null}

      {summary.questions.length > 0 ? (
        <section className={`${card} flex flex-col gap-3 p-5`}>
          <h2 className="font-display text-lg font-bold">{t('questions')}</h2>
          <ol className="flex flex-col gap-3.5">
            {summary.questions.map((q) => (
              <li key={q.questionId} className="flex gap-3">
                <span aria-hidden className="grid size-7 shrink-0 place-items-center rounded-full bg-primary text-xs font-bold text-on-dark tabular-nums">
                  {q.index + 1}
                </span>
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <p className="font-medium break-words">{q.text}</p>
                  <p className="text-sm font-semibold break-words text-highlight">
                    {q.totalVotes === 0 ? (
                      <span className="font-normal text-text-muted">{t('noVotes')}</span>
                    ) : q.winnerLabels.length > 0 ? (
                      q.winnerLabels.join(', ')
                    ) : q.isAnonymous ? (
                      <span className="font-normal text-text-muted">{tPlay('anonymous')}</span>
                    ) : (
                      <span className="font-normal text-text-muted">{t('tie')}</span>
                    )}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </section>
      ) : null}
    </>
  );
}

function Highlight({ tone, title, member, detail }: { tone: string; title: string; member: MemberLite; detail: string }) {
  return (
    <div className={`flex min-w-0 flex-col items-center gap-1.5 rounded-input border-2 px-2 py-4 text-center ${tone}`}>
      <p className="text-xs font-bold">{title}</p>
      <Avatar name={member.nickname} url={member.avatarUrl} size="lg" />
      <p className="w-full truncate font-display text-lg font-bold text-text">{member.nickname}</p>
      <p className="text-sm text-text-muted">{detail}</p>
    </div>
  );
}

export function EndState({ icon, title, body, storeButtons }: { icon: ReactNode; title: string; body: string; storeButtons: ReactNode }) {
  const t = useTranslations('Quick');
  return (
    <div className="flex flex-col items-center gap-8 py-8">
      <StateMessage icon={icon} title={title} body={body} />
      <section className="flex w-full flex-col items-center gap-3 border-t border-border pt-8 text-center" aria-labelledby="quick-get-app">
        <h2 id="quick-get-app" className="font-display text-xl font-bold">
          {t('cta.title')}
        </h2>
        <p className="text-sm text-text-muted">{t('cta.body')}</p>
        {storeButtons}
      </section>
    </div>
  );
}
