'use client';

import { CircleSlash, Maximize, Minimize, Unlink, WifiOff } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';

import { Logo } from '@/components/logo';
import { EndState, type StoreButtonSlots } from '@/components/quick/quick-game';
import { StateMessage } from '@/components/quick/quick-ui';
import { isValidJoinCode, QuickApiError } from '@/lib/quick-guest-api';
import { getQuickScreen, type QuickScreenState } from '@/lib/quick-screen-api';
import { buttonPrimary } from '@/lib/ui';

import { TvFinished, TvLobby, TvQuestion } from './tv-views';

const POLL_MS = 2000;
const MAX_BACKOFF_MS = 15_000;

const isOver = (screen: QuickScreenState | null) => screen?.status === 'FINISHED' || screen?.status === 'CANCELLED';

// Fullscreen state lives in the document, not in React.
const subscribeFullscreen = (onChange: () => void) => {
  document.addEventListener('fullscreenchange', onChange);
  return () => document.removeEventListener('fullscreenchange', onChange);
};
const subscribeNever = () => () => {};

type TvScreenProps = {
  /** Join code from the URL (`/tv/<code>`), the same one as the guest link. */
  code: string;
  storeButtons: StoreButtonSlots;
};

/**
 * Spectator screen of a quick game (PLAN.md §3.17) for the TV in the room. State comes from polling
 * `GET /v1/public/quick/:code/screen` from the browser every 2 s while the tab is visible (paused when hidden,
 * refetched at once on focus, backing off on errors) until the game is over or the code stops resolving.
 *
 * The stage covers the whole viewport (site header and footer stay underneath) and is always dark: it forces the
 * dark token set with `data-theme`, so it looks the same whichever theme the visitor uses.
 */
export function TvScreen({ code, storeButtons }: TvScreenProps) {
  const t = useTranslations('Tv');
  const tQuick = useTranslations('Quick');
  const [screen, setScreen] = useState<QuickScreenState | null>(null);
  /** 404: unknown code, guest link off, or the feature is off. */
  const [notFound, setNotFound] = useState(() => !isValidJoinCode(code));
  const [offline, setOffline] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const stage = useRef<HTMLDivElement>(null);

  const stopped = notFound || isOver(screen);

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
      try {
        const next = await getQuickScreen(code, controller.signal);
        if (cancelled) return;
        failures = 0;
        setOffline(false);
        if (!next) {
          setNotFound(true);
          return;
        }
        // Same data → same object: nothing below re-renders between polls.
        setScreen((prev) => (prev && JSON.stringify(prev) === JSON.stringify(next) ? prev : next));
        if (!isOver(next)) schedule(POLL_MS);
      } catch (error) {
        if (cancelled) return;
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
    void tick();
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      controller?.abort();
      document.removeEventListener('visibilitychange', wake);
      window.removeEventListener('focus', wake);
      window.removeEventListener('online', wake);
    };
  }, [code, attempt, stopped]);

  // Keep the display awake while the game runs (the lock is dropped by the browser whenever the tab is hidden).
  useEffect(() => {
    if (stopped || !('wakeLock' in navigator)) return;
    let released = false;
    let lock: WakeLockSentinel | null = null;

    async function acquire() {
      if (released || document.hidden || (lock && !lock.released)) return;
      try {
        const next = await navigator.wakeLock.request('screen');
        if (released) void next.release().catch(() => {});
        else lock = next;
      } catch {
        // Battery saver, no permission…: the screen just follows the device's own timeout.
      }
    }

    const onVisible = () => void acquire();
    document.addEventListener('visibilitychange', onVisible);
    void acquire();
    return () => {
      released = true;
      document.removeEventListener('visibilitychange', onVisible);
      void lock?.release().catch(() => {});
    };
  }, [stopped]);

  // The stage is a fixed overlay with its own scroll: the page underneath must not add a second scrollbar.
  useEffect(() => {
    const root = document.documentElement;
    const previous = root.style.overflow;
    root.style.overflow = 'hidden';
    return () => {
      root.style.overflow = previous;
    };
  }, []);

  const canFullscreen = useSyncExternalStore(
    subscribeNever,
    () => document.fullscreenEnabled === true,
    () => false,
  );
  const isFullscreen = useSyncExternalStore(
    subscribeFullscreen,
    () => document.fullscreenElement !== null,
    () => false,
  );

  const toggleFullscreen = () => {
    const request = document.fullscreenElement ? document.exitFullscreen() : stage.current?.requestFullscreen();
    // Refused (no user activation, embedded frame): nothing to do, the page works without it.
    void request?.catch(() => {});
  };

  const retry = () => {
    setNotFound(false);
    setOffline(false);
    setAttempt((n) => n + 1);
  };

  const retryButton = (
    <button type="button" onClick={retry} className={`${buttonPrimary} mt-2 min-h-12 2xl:px-8 2xl:py-4 2xl:text-xl`}>
      {t('retry')}
    </button>
  );

  const current = screen?.current ?? null;

  // One sentence per phase for screen readers; it changes only when the phase does.
  let announcement = '';
  if (notFound) announcement = t('notFound.title');
  else if (!screen) announcement = offline ? t('error.title') : t('loading');
  else if (screen.status === 'CANCELLED') announcement = t('cancelled.title');
  else if (screen.status === 'FINISHED') announcement = tQuick('summary.title');
  else if (screen.status === 'LOBBY') announcement = t('announce.lobby');
  else if (current) {
    const position = tQuick('play.progressLabel', { current: screen.currentIndex + 1, total: screen.questionCount });
    announcement = current.status === 'CLOSED' ? `${position}. ${tQuick('announce.results')}` : `${position}. ${current.text}`;
  }

  let content;
  if (notFound) {
    content = (
      <StateMessage icon={<Unlink aria-hidden className="size-8 2xl:size-12" />} title={t('notFound.title')} body={t('notFound.body')}>
        {retryButton}
      </StateMessage>
    );
  } else if (!screen) {
    content = offline ? (
      <StateMessage icon={<WifiOff aria-hidden className="size-8 2xl:size-12" />} title={t('error.title')} body={t('error.body')}>
        {retryButton}
      </StateMessage>
    ) : (
      <p className="text-center text-lg text-text-muted 2xl:text-3xl">{t('loading')}</p>
    );
  } else if (screen.status === 'CANCELLED') {
    content = (
      <div className="mx-auto w-full max-w-xl">
        <EndState
          icon={<CircleSlash aria-hidden className="size-8" />}
          title={t('cancelled.title')}
          body={t('cancelled.body')}
          storeButtons={storeButtons.ink}
        />
      </div>
    );
  } else if (screen.status === 'FINISHED') {
    content = <TvFinished screen={screen} storeButtons={storeButtons.inverse} />;
  } else if (screen.status === 'LOBBY') {
    content = <TvLobby screen={screen} />;
  } else if (current) {
    // Keyed by question + phase: bars grow once when the results arrive, never again between polls.
    content = <TvQuestion key={`${current.id}:${current.status}`} screen={screen} question={current} />;
  } else {
    content = <p className="text-center text-lg text-text-muted 2xl:text-3xl">{tQuick('play.loadingQuestion')}</p>;
  }

  const showContext = screen && screen.status !== 'LOBBY' && !notFound;

  return (
    <div ref={stage} data-theme="dark" className="fixed inset-0 z-40 flex flex-col overflow-x-hidden overflow-y-auto bg-bg text-text">
      <p role="status" className="sr-only">
        {announcement}
      </p>
      <div className="flex min-h-14 shrink-0 items-center gap-3 px-4 py-3 sm:px-8 2xl:min-h-24 2xl:gap-6 2xl:px-14">
        <Logo className="text-lg 2xl:text-3xl" />
        <p className="min-w-0 flex-1 truncate text-sm text-text-muted 2xl:text-2xl">
          {showContext ? (
            <>
              {screen.pack.emoji ? <span aria-hidden>{screen.pack.emoji} </span> : null}
              {screen.pack.name} · {screen.groupName}
            </>
          ) : null}
        </p>
        <div aria-live="polite">
          {offline && screen && !stopped ? (
            <p className="flex items-center gap-2 text-sm font-medium text-sun-text 2xl:text-xl">
              <WifiOff aria-hidden className="size-4 shrink-0 2xl:size-6" />
              <span className="max-sm:sr-only">{tQuick('offline')}</span>
            </p>
          ) : null}
        </div>
        {canFullscreen ? (
          <button
            type="button"
            onClick={toggleFullscreen}
            className="inline-flex min-h-10 shrink-0 items-center gap-2 rounded-pill border border-border px-3 text-sm font-semibold text-text-muted transition-colors hover:border-text hover:text-text motion-reduce:transition-none 2xl:min-h-12 2xl:px-5 2xl:text-lg"
          >
            {isFullscreen ? <Minimize aria-hidden className="size-4 2xl:size-5" /> : <Maximize aria-hidden className="size-4 2xl:size-5" />}
            <span className="max-sm:sr-only">{isFullscreen ? t('fullscreen.exit') : t('fullscreen.enter')}</span>
          </button>
        ) : null}
      </div>
      <div className="mx-auto flex w-full max-w-[112rem] flex-1 flex-col justify-center px-4 pt-2 pb-8 sm:px-8 2xl:px-14 2xl:pb-14">{content}</div>
    </div>
  );
}
