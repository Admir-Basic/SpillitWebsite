'use client';

import { CircleAlert, CircleSlash, LoaderCircle, Unlink, Users, WifiOff } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useState, type FormEvent } from 'react';

import { inputClass } from '@/components/forms/form-controls';
import { Link } from '@/i18n/navigation';
import {
  errorCode,
  forgetJoinedGame,
  getQuickGame,
  getQuickPreview,
  joinQuickGame,
  NICKNAME_MAX,
  NICKNAME_MIN,
  QuickApiError,
  readJoinedGame,
  readLastNickname,
  rememberJoinedGame,
  type QuickGuestState,
  type QuickPreview,
} from '@/lib/quick-guest-api';
import { buttonPrimary, buttonSecondary } from '@/lib/ui';

import { EndState, QuickGame, type StoreButtonSlots } from './quick-game';
import { card, StateMessage } from './quick-ui';

type View =
  | { kind: 'loading' }
  | { kind: 'invalid' }
  | { kind: 'error' }
  | { kind: 'preview'; preview: QuickPreview }
  | { kind: 'game'; game: QuickGuestState };

type JoinErrorKey =
  | 'NICKNAME_LENGTH'
  | 'NICKNAME_TAKEN'
  | 'TEXT_NOT_ALLOWED'
  | 'RATE_LIMITED'
  | 'USER_BANNED'
  | 'NETWORK'
  | 'GENERIC';

const JOIN_ERRORS: readonly string[] = ['NICKNAME_TAKEN', 'TEXT_NOT_ALLOWED', 'RATE_LIMITED', 'USER_BANNED', 'NETWORK'];

type QuickGuestProps = {
  /** Join code from the URL (`/q/<code>`). */
  code: string;
  storeButtons: StoreButtonSlots;
};

/**
 * Guest page of a quick game (PLAN.md §3.12): preview → nickname → play in the browser.
 * Everything here runs in the browser: the guest's anonymous account lives in localStorage, never in the URL.
 */
export function QuickGuest({ code, storeButtons }: QuickGuestProps) {
  const t = useTranslations('Quick');
  const locale = useLocale();
  const [view, setView] = useState<View>({ kind: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    void (async () => {
      try {
        const preview = await getQuickPreview(code, signal);
        if (signal.aborted) return;
        if (!preview) {
          setView({ kind: 'invalid' });
          return;
        }
        // Returning visitor: this browser already joined this game → straight back in.
        const joined = readJoinedGame(code);
        if (joined && joined.gameId === preview.gameId) {
          try {
            const game = await getQuickGame(locale, joined.gameId, signal);
            if (!signal.aborted) setView({ kind: 'game', game });
            return;
          } catch (error) {
            if (signal.aborted) return;
            // Not a player any more (or the account is gone): forget it and offer the join form again.
            if (!(error instanceof QuickApiError) || (error.status !== 404 && error.status !== 403)) throw error;
            forgetJoinedGame(code);
          }
        } else if (joined) {
          forgetJoinedGame(code);
        }
        setView({ kind: 'preview', preview });
      } catch {
        if (!signal.aborted) setView({ kind: 'error' });
      }
    })();
    return () => controller.abort();
  }, [code, locale, attempt]);

  const retry = () => {
    setView({ kind: 'loading' });
    setAttempt((n) => n + 1);
  };

  if (view.kind === 'game') return <QuickGame initial={view.game} storeButtons={storeButtons} />;

  if (view.kind === 'loading') {
    return (
      <p role="status" className="flex items-center justify-center gap-2 py-24 text-text-muted">
        <LoaderCircle aria-hidden className="size-5 animate-spin motion-reduce:animate-none" />
        {t('loading')}
      </p>
    );
  }

  if (view.kind === 'invalid') {
    return <EndState icon={<Unlink aria-hidden className="size-8" />} title={t('invalidTitle')} body={t('invalidBody')} storeButtons={storeButtons.ink} />;
  }

  if (view.kind === 'error') {
    return (
      <div className="py-12">
        <StateMessage icon={<WifiOff aria-hidden className="size-8" />} title={t('errorTitle')} body={t('errorBody')}>
          <button type="button" onClick={retry} className={`${buttonPrimary} mt-2 min-h-12`}>
            {t('retry')}
          </button>
        </StateMessage>
      </div>
    );
  }

  const { preview } = view;
  if (!preview.joinable) {
    const reason = preview.reason ?? 'ENDED';
    return (
      <div className="flex flex-col items-center">
        <EndState
          icon={reason === 'FULL' ? <Users aria-hidden className="size-8" /> : <CircleSlash aria-hidden className="size-8" />}
          title={t(`closed.${reason}.title`)}
          body={t(`closed.${reason}.body`, { host: preview.hostNickname })}
          storeButtons={storeButtons.ink}
        />
        {reason !== 'ENDED' ? (
          <button type="button" onClick={retry} className={`${buttonSecondary} min-h-12`}>
            {t('retry')}
          </button>
        ) : null}
      </div>
    );
  }

  return (
    <JoinForm
      code={code}
      preview={preview}
      onJoined={(game) => setView({ kind: 'game', game })}
      onClosed={(reason) => setView({ kind: 'preview', preview: { ...preview, joinable: false, reason } })}
      onInvalid={() => setView({ kind: 'invalid' })}
    />
  );
}

type JoinFormProps = {
  code: string;
  preview: QuickPreview;
  onJoined: (game: QuickGuestState) => void;
  onClosed: (reason: 'ENDED' | 'GUESTS_OFF' | 'FULL') => void;
  onInvalid: () => void;
};

function JoinForm({ code, preview, onJoined, onClosed, onInvalid }: JoinFormProps) {
  const t = useTranslations('Quick');
  const locale = useLocale();
  // Mounted in the browser only (after the preview loaded), so reading localStorage here is safe.
  const [nickname, setNickname] = useState(() => readLastNickname().slice(0, NICKNAME_MAX));
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<JoinErrorKey | null>(null);

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;
    const name = nickname.trim();
    if (name.length < NICKNAME_MIN || name.length > NICKNAME_MAX) {
      setError('NICKNAME_LENGTH');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const game = await joinQuickGame(locale, code, name);
      rememberJoinedGame(code, { gameId: game.id, nickname: game.me.nickname });
      onJoined(game);
    } catch (err) {
      const errCode = errorCode(err);
      if (errCode === 'QUICK_GAME_FULL') onClosed('FULL');
      else if (errCode === 'QUICK_GUESTS_OFF') onClosed('GUESTS_OFF');
      else if (errCode === 'INVALID_STATE') onClosed('ENDED');
      else if (errCode === 'NOT_FOUND') onInvalid();
      else if (err instanceof QuickApiError && err.status === 400) setError('NICKNAME_LENGTH');
      else setError(JOIN_ERRORS.includes(errCode) ? (errCode as JoinErrorKey) : 'GENERIC');
      setSubmitting(false);
    }
  };

  return (
    <div className="flex w-full flex-col gap-5">
      <section className={`${card} flex flex-col items-center gap-4 px-5 py-8 text-center`}>
        <h1 className="font-display text-3xl leading-tight font-extrabold tracking-tight text-balance break-words">
          {t('invite', { host: preview.hostNickname })}
        </h1>
        <p className="font-semibold break-words">{preview.packName}</p>
        <p className="inline-flex items-center gap-2 rounded-pill bg-surface-alt px-4 py-1.5 text-sm font-semibold">
          <Users aria-hidden className="size-4" />
          {t('players', { count: preview.playersCount })}
        </p>
        {preview.status === 'PLAYING' ? <p className="text-sm text-text-muted">{t('alreadyPlaying')}</p> : null}
      </section>

      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-3">
        <label htmlFor="quick-nickname" className="font-semibold">
          {t('nickname')}
        </label>
        <input
          id="quick-nickname"
          name="nickname"
          type="text"
          value={nickname}
          onChange={(e) => {
            setNickname(e.target.value);
            setError(null);
          }}
          maxLength={NICKNAME_MAX}
          autoComplete="nickname"
          autoCapitalize="words"
          enterKeyHint="go"
          disabled={submitting}
          aria-invalid={error !== null}
          aria-describedby="quick-nickname-hint quick-nickname-error"
          className={`${inputClass} min-h-14 text-lg`}
        />
        <p id="quick-nickname-hint" className="text-sm text-text-muted">
          {t('nicknameHint', { min: NICKNAME_MIN, max: NICKNAME_MAX })}
        </p>
        {/* Always rendered so screen readers announce the message when it appears. */}
        <div id="quick-nickname-error" role="alert">
          {error ? (
            <p className="flex items-start gap-2 rounded-input bg-pink-soft px-4 py-3 text-sm font-medium text-pink-text">
              <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
              {t(`errors.${error}`, { min: NICKNAME_MIN, max: NICKNAME_MAX })}
            </p>
          ) : null}
        </div>
        <button type="submit" disabled={submitting} aria-busy={submitting} className={`${buttonPrimary} min-h-14 w-full text-lg`}>
          {submitting ? <LoaderCircle aria-hidden className="size-5 animate-spin motion-reduce:animate-none" /> : null}
          {submitting ? t('joining') : t('join')}
        </button>
      </form>

      <p className="text-center text-sm text-text-muted">{t('noApp')}</p>
      <p className="text-center text-xs text-text-muted">
        {t.rich('legal', {
          terms: (chunks) => (
            <Link href="/terms" className="underline underline-offset-2 hover:text-text">
              {chunks}
            </Link>
          ),
          privacy: (chunks) => (
            <Link href="/privacy" className="underline underline-offset-2 hover:text-text">
              {chunks}
            </Link>
          ),
        })}
      </p>
    </div>
  );
}
