'use client';

import { Check, EyeOff, LoaderCircle, Smartphone } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';

import type { MemberLite, Question, QuestionOption, QuestionResults } from '@/lib/quick-guest-api';
import { buttonPrimary } from '@/lib/ui';

import { Avatar, card, optionButton, Tag, WaitingDots } from './quick-ui';

/** Question types this page can render; anything else (a type added later) gets the "answer in the app" state. */
const KNOWN_TYPES = new Set([
  'PICK_ONE',
  'PICK_MANY',
  'YES_NO',
  'OPTIONS',
  'WOULD_YOU_RATHER',
  'DUEL_1V1',
  'TEAM_2V2',
  'PREDICT',
  'TEAMS',
  'ROLE',
  'CUSTOM',
]);

/** TEAMS: the two teams are the `option` entries; the people to place come in `assignees`. */
const teamsOf = (question: Question) => question.options.filter((o) => o.kind === 'option').slice(0, 2);

function canVoteHere(question: Question): boolean {
  if (!KNOWN_TYPES.has(question.type)) return false;
  if (question.type === 'TEAMS') return teamsOf(question).length === 2 && question.assignees.length > 0;
  return question.options.length > 0;
}

/** Errors of the answer request that are worth showing (the rest just trigger a refetch in the parent). */
export type AnswerErrorKey = 'INVALID_CHOICE' | 'RATE_LIMITED' | 'NETWORK' | 'GENERIC';

type VoteProps = {
  question: Question;
  submitting: boolean;
  error: AnswerErrorKey | null;
  onSubmit: (choice: string[]) => void;
};

// ───────────── Voting ─────────────

function Spinner() {
  return <LoaderCircle aria-hidden className="size-5 shrink-0 animate-spin motion-reduce:animate-none" />;
}

function VoteError({ error }: { error: AnswerErrorKey | null }) {
  const t = useTranslations('Quick.errors');
  // Always rendered so screen readers announce the message when it appears.
  return (
    <div role="alert">
      {error ? <p className="rounded-input bg-pink-soft px-4 py-3 text-sm font-medium text-pink-text">{t(error)}</p> : null}
    </div>
  );
}

/** TEAMS: every person goes into one of the two teams; answer = "<userId>=<teamKey>" for each of them. */
function TeamsVote({ question, submitting, error, onSubmit }: VoteProps) {
  const t = useTranslations('Quick.play');
  const teams = teamsOf(question);
  const [placement, setPlacement] = useState<Record<string, string>>({});
  const total = question.assignees.length;
  const placed = question.assignees.filter((m) => placement[m.userId]).length;
  const tints = ['border-sky bg-sky-soft', 'border-pink bg-pink-soft'] as const;

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-2.5">
        {teams.map((team, i) => (
          <div key={team.key} className={`flex flex-col items-center gap-1 rounded-input border-2 px-2 py-3 text-center ${tints[i]}`}>
            <span aria-hidden className="text-2xl">
              {team.emoji ?? (i === 0 ? '🅰️' : '🅱️')}
            </span>
            <span className="font-display leading-tight font-bold break-words">{team.label}</span>
            <span className="text-sm font-semibold text-text-muted tabular-nums">
              {question.assignees.filter((m) => placement[m.userId] === team.key).length}
            </span>
          </div>
        ))}
      </div>
      <p className="text-center text-sm font-semibold text-primary-text">
        {t('teamsHint')} · <span className="tabular-nums">{t('teamsPlaced', { placed, total })}</span>
      </p>
      <ul className="flex flex-col gap-2">
        {question.assignees.map((member) => (
          <li key={member.userId} className="flex items-center gap-3 rounded-input border border-border bg-surface py-2 pr-2 pl-3">
            <Avatar name={member.nickname} url={member.avatarUrl} />
            <span className="min-w-0 flex-1 truncate font-semibold">{member.nickname}</span>
            <span role="radiogroup" aria-label={member.nickname} className="flex gap-1.5">
              {teams.map((team, i) => {
                const selected = placement[member.userId] === team.key;
                return (
                  <button
                    key={team.key}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    aria-label={t('putIn', { name: member.nickname, team: team.label })}
                    disabled={submitting}
                    onClick={() => setPlacement((p) => ({ ...p, [member.userId]: team.key }))}
                    className={`grid h-11 w-14 place-items-center rounded-pill border-2 text-lg transition-colors disabled:opacity-60 ${
                      selected ? tints[i] : 'border-border bg-surface-alt hover:border-text-muted'
                    }`}
                  >
                    <span aria-hidden>{team.emoji ?? (i === 0 ? '🅰️' : '🅱️')}</span>
                  </button>
                );
              })}
            </span>
          </li>
        ))}
      </ul>
      <VoteError error={error} />
      <button
        type="button"
        disabled={placed < total || submitting}
        aria-busy={submitting}
        onClick={() => onSubmit(question.assignees.map((m) => `${m.userId}=${placement[m.userId]}`))}
        className={`${buttonPrimary} min-h-14 w-full text-lg disabled:opacity-50`}
      >
        {submitting ? <Spinner /> : null}
        {t('teamsConfirm')}
      </button>
    </div>
  );
}

function OptionContent({ option, layout }: { option: QuestionOption; layout: 'member' | 'team' | 'choice' }) {
  if (layout === 'member') {
    return (
      <span className="flex flex-col items-center gap-2 px-1.5 py-3.5 text-center">
        <Avatar name={option.label} url={option.avatarUrl} size="lg" />
        <span className="w-full truncate text-sm">{option.label}</span>
      </span>
    );
  }
  if (layout === 'team') {
    return (
      <span className="flex flex-col items-center gap-2.5 px-4 py-5 text-center">
        <span className="flex -space-x-3">
          {option.members.map((m) => (
            <span key={m.userId} className="rounded-full ring-2 ring-surface">
              <Avatar name={m.nickname} url={m.avatarUrl} size="lg" />
            </span>
          ))}
        </span>
        <span className="font-display text-lg leading-tight font-bold break-words">{option.label}</span>
      </span>
    );
  }
  return (
    <span className="flex min-h-16 items-center gap-3.5 px-4 py-3">
      {option.emoji ? (
        <span aria-hidden className="grid size-11 shrink-0 place-items-center rounded-input bg-surface-alt text-2xl">
          {option.emoji}
        </span>
      ) : null}
      <span className="min-w-0 flex-1 font-display text-lg leading-snug font-bold break-words">{option.label}</span>
    </span>
  );
}

/** Single choice votes on tap (like the app); multi-select toggles and then confirms. */
function VoteView(props: VoteProps) {
  const { question, submitting, error, onSubmit } = props;
  const t = useTranslations('Quick.play');
  const [selected, setSelected] = useState<string[]>([]);

  if (question.type === 'TEAMS') return <TeamsVote {...props} />;

  const multi = question.multiSelect;
  const layout = question.options.every((o) => o.kind === 'team') ? 'team' : question.options.every((o) => o.kind === 'member') ? 'member' : 'choice';
  const showVs = layout === 'team' && question.options.length === 2;

  const press = (key: string) => {
    if (multi) {
      setSelected((s) => (s.includes(key) ? s.filter((k) => k !== key) : [...s, key]));
      return;
    }
    setSelected([key]);
    onSubmit([key]);
  };

  return (
    <div className="flex flex-col gap-4">
      <p className="text-center text-sm font-semibold text-primary-text">
        {multi ? t('pickMany') : layout === 'team' ? t('pickDuo') : t('pickOne')}
      </p>
      <ul className={layout === 'member' ? 'grid grid-cols-3 gap-2' : 'flex flex-col gap-2.5'}>
        {question.options.map((option, i) => {
          const isSelected = selected.includes(option.key);
          const busy = submitting && !multi && isSelected;
          return (
            <li key={option.key} className="min-w-0">
              {showVs && i === 1 ? (
                <p aria-hidden className="mb-2.5 flex items-center gap-3 text-xs font-bold text-pink-text">
                  <span className="h-px flex-1 bg-border" />
                  {t('vs')}
                  <span className="h-px flex-1 bg-border" />
                </p>
              ) : null}
              <button
                type="button"
                aria-pressed={multi ? isSelected : undefined}
                aria-busy={busy}
                disabled={submitting}
                onClick={() => press(option.key)}
                className={optionButton(isSelected)}
              >
                <OptionContent option={option} layout={layout} />
                {busy ? (
                  <span className="absolute top-2 right-2 text-primary-text">
                    <Spinner />
                  </span>
                ) : multi && isSelected ? (
                  <span className="absolute top-2 right-2 grid size-6 place-items-center rounded-full bg-primary text-on-dark">
                    <Check aria-hidden className="size-4" />
                  </span>
                ) : null}
              </button>
            </li>
          );
        })}
      </ul>
      <VoteError error={error} />
      {multi ? (
        <button
          type="button"
          disabled={selected.length === 0 || submitting}
          aria-busy={submitting}
          onClick={() => onSubmit(selected)}
          className={`${buttonPrimary} min-h-14 w-full text-lg disabled:opacity-50`}
        >
          {submitting ? <Spinner /> : null}
          {t('confirm', { count: selected.length })}
        </button>
      ) : null}
    </div>
  );
}

// ───────────── Results ─────────────

/** Bars start at 0 and grow on the next frame (no growth under reduced motion — the transition is off). */
export function useGrown() {
  const [grown, setGrown] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => setGrown(true));
    return () => cancelAnimationFrame(id);
  }, []);
  return grown;
}

function TeamsResults({ question, results }: { question: Question; results: QuestionResults }) {
  const t = useTranslations('Quick.results');
  const tints = ['border-sky bg-sky-soft', 'border-pink bg-pink-soft'] as const;
  return (
    <div className="flex flex-col gap-3">
      <p className="text-center text-sm text-text-muted">{t('votes', { count: results.totalVotes })}</p>
      <div className="grid grid-cols-2 gap-2.5">
        {teamsOf(question).map((team, i) => {
          const members = results.teamSplit.filter((s) => s.teamKey === team.key).sort((a, b) => b.percent - a.percent);
          return (
            <section key={team.key} className={`flex min-w-0 flex-col gap-3 rounded-input border-2 p-3 ${tints[i]}`}>
              <h3 className="flex flex-col items-center gap-0.5 text-center font-display leading-tight font-bold break-words">
                <span aria-hidden className="text-2xl">
                  {team.emoji ?? (i === 0 ? '🅰️' : '🅱️')}
                </span>
                {team.label}
              </h3>
              {members.length === 0 ? (
                <p className="text-center text-sm text-text-muted">{t('teamsEmpty')}</p>
              ) : (
                <ul className="flex flex-col gap-2">
                  {members.map((m) => (
                    <li key={m.userId} className="flex min-w-0 items-center gap-2">
                      <Avatar name={m.nickname} url={m.avatarUrl} size="sm" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold">{m.nickname}</span>
                        <span className="block text-xs text-text-muted">{t('teamsAgree', { percent: m.percent })}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}

function ResultsView({ question, results }: { question: Question; results: QuestionResults }) {
  const t = useTranslations('Quick.results');
  const tHot = useTranslations('Quick.hotSeat');
  const grown = useGrown();
  const byKey = new Map(question.options.map((o) => [o.key, o]));
  const mine = new Set(question.myAnswer ?? []);
  const hotSeat = question.hotSeat ?? null;
  const targetKeys = new Set(hotSeat?.answer ?? []);

  if (question.type === 'TEAMS') return <TeamsResults question={question} results={results} />;

  if (results.hidden) {
    return (
      <p className="flex flex-col items-center gap-3 rounded-input bg-sun-soft px-4 py-6 text-center font-semibold text-sun-text">
        <EyeOff aria-hidden className="size-6" />
        {t('hidden', { count: results.minVotesToShow })}
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {hotSeat ? (
        <p className="rounded-input bg-pink-soft px-4 py-3 text-sm font-semibold text-pink-text">
          {hotSeat.answer && hotSeat.answer.length > 0
            ? tHot('said', {
                name: hotSeat.member.nickname,
                answer: hotSeat.answer.map((k) => byKey.get(k)?.label ?? k).join(', '),
              })
            : tHot('noAnswer', { name: hotSeat.member.nickname })}
          {hotSeat.answer && hotSeat.answer.length > 0 && mine.size > 0 ? (
            <span className="mt-0.5 block font-normal">{hotSeat.answer.some((k) => mine.has(k)) ? tHot('match') : tHot('miss')}</span>
          ) : null}
        </p>
      ) : null}
      {results.totalVotes === 0 ? <p className="text-center text-text-muted">{t('noVotes')}</p> : null}
      <ul className="flex flex-col gap-3.5">
        {results.options.map((row) => {
          const option = byKey.get(row.key);
          const winner = results.winnerKeys.includes(row.key);
          return (
            <li key={row.key} className="flex flex-col gap-1.5">
              <div className="flex items-center gap-2.5">
                {option?.kind === 'member' ? (
                  <Avatar name={option.label} url={option.avatarUrl} size="sm" />
                ) : option?.emoji ? (
                  <span aria-hidden className="text-xl">
                    {option.emoji}
                  </span>
                ) : null}
                <span className={`min-w-0 flex-1 break-words ${winner ? 'font-bold' : 'font-medium'}`}>
                  {option?.label ?? row.key}
                  {winner ? <span className="sr-only"> ({t('winner')})</span> : null}
                </span>
                <span className="shrink-0 text-right tabular-nums">
                  <span className={winner ? 'font-bold text-primary-text' : 'font-semibold'}>{row.percent}%</span>
                  <span className="text-sm text-text-muted"> · {t('votes', { count: row.votes })}</span>
                </span>
              </div>
              <div className="h-3 overflow-hidden rounded-pill bg-surface-alt">
                <div
                  className={`h-full rounded-pill transition-[width] duration-700 ease-out motion-reduce:transition-none ${winner ? 'bg-primary' : 'bg-primary/40'}`}
                  style={{ width: grown ? `${row.percent}%` : '0%' }}
                />
              </div>
              {mine.has(row.key) || targetKeys.has(row.key) || row.voters.length > 0 ? (
                <div className="flex flex-wrap items-center gap-1.5 text-sm text-text-muted">
                  {mine.has(row.key) ? <Tag tone="primary">{t('yours')}</Tag> : null}
                  {hotSeat && targetKeys.has(row.key) ? <Tag tone="pink">{tHot('answer', { name: hotSeat.member.nickname })}</Tag> : null}
                  {/* The API sends no voters for anonymous questions; the check is a second guard. */}
                  {!question.isAnonymous && row.voters.length > 0 ? <span className="min-w-0 break-words">{row.voters.map((v) => v.nickname).join(', ')}</span> : null}
                </div>
              ) : null}
            </li>
          );
        })}
      </ul>
      {question.isAnonymous ? <p className="text-center text-sm text-text-muted">{t('anonymousNote')}</p> : null}
    </div>
  );
}

// ───────────── The question card ─────────────

type QuickQuestionProps = VoteProps & { host: MemberLite };

/**
 * One question of the round: vote → "waiting for the others" → results once it is CLOSED (everyone voted or the
 * host revealed). Mounted with `key={question.id}`, so local picks reset per question and never between polls.
 */
export function QuickQuestion({ question, host, submitting, error, onSubmit }: QuickQuestionProps) {
  const t = useTranslations('Quick.play');
  const tResults = useTranslations('Quick.results');
  const closed = question.status === 'CLOSED';
  const voted = question.myAnswer !== null;
  const byKey = new Map(question.options.map((o) => [o.key, o]));
  const myLabels = question.type === 'TEAMS' ? [] : (question.myAnswer ?? []).map((k) => byKey.get(k)?.label).filter((l): l is string => !!l);

  let body;
  if (closed) {
    body = (
      <>
        {question.results ? <ResultsView question={question} results={question.results} /> : null}
        {!voted ? <p className="text-center text-sm text-text-muted">{tResults('didntVote')}</p> : null}
        <p className="flex items-center justify-center gap-2.5 border-t border-border pt-4 text-sm font-medium text-text-muted">
          <WaitingDots />
          {t('nextSoon', { host: host.nickname })}
        </p>
      </>
    );
  } else if (voted) {
    body = (
      <div className="flex flex-col items-center gap-3 rounded-input bg-surface-alt px-4 py-7 text-center">
        <span className="grid size-11 place-items-center rounded-full bg-primary text-on-dark">
          <Check aria-hidden className="size-6" />
        </span>
        <p className="font-display text-xl font-bold">{t('votedTitle')}</p>
        {myLabels.length > 0 ? <p className="text-sm break-words text-text-muted">{t('yourPick', { answer: myLabels.join(', ') })}</p> : null}
        <p className="flex items-center gap-2.5 font-medium text-text-muted">
          <WaitingDots />
          {t('waitingOthers')}
        </p>
        <p className="text-sm font-semibold text-primary-text tabular-nums">
          {t('answered', { answered: question.answersCount, total: question.eligibleCount })}
        </p>
      </div>
    );
  } else if (question.status !== 'OPEN') {
    body = <p className="py-6 text-center text-text-muted">{t('loadingQuestion')}</p>;
  } else if (!canVoteHere(question)) {
    body = (
      <div className="flex flex-col items-center gap-3 rounded-input bg-sun-soft px-4 py-6 text-center text-sun-text">
        <Smartphone aria-hidden className="size-6" />
        <p className="font-semibold">{t('unsupportedTitle')}</p>
        <p className="text-sm">{t('unsupportedBody')}</p>
      </div>
    );
  } else {
    body = <VoteView question={question} submitting={submitting} error={error} onSubmit={onSubmit} />;
  }

  return (
    <section className={`${card} flex flex-col gap-5 p-5 sm:p-6`}>
      <div className="flex flex-col gap-2.5">
        {question.isAnonymous ? (
          <p>
            <Tag tone="sky">{t('anonymous')}</Tag>
          </p>
        ) : null}
        <h2 className="font-display text-2xl leading-tight font-bold text-balance break-words">{question.text}</h2>
      </div>
      {body}
    </section>
  );
}
