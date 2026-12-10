'use client';

import { EyeOff, Flame, Trophy } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';

import { useGrown } from '@/components/quick/quick-question';
import { Avatar, card, WaitingDots } from '@/components/quick/quick-ui';
import { safeHttpUrl, type MemberLite, type QuestionOption } from '@/lib/quick-guest-api';
import type { QuickScreenState, ScreenQuestion, ScreenResults, ScreenSummary } from '@/lib/quick-screen-api';

import { TvQr } from './tv-qr';

/** Sizes are tuned for a 1080p screen read from across the room (`2xl:`), and fall back to phone sizes below. */
const heading = 'font-display font-bold text-xl 2xl:text-4xl';
const muted = 'text-text-muted 2xl:text-2xl';

function Pill({ children, tone = 'muted' }: { children: ReactNode; tone?: 'muted' | 'pink' | 'sky' }) {
  const tones = {
    muted: 'bg-surface-alt text-text-muted',
    pink: 'bg-pink-soft text-pink-text',
    sky: 'bg-sky-soft text-sky-text',
  } as const;
  return (
    <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-pill px-2.5 py-0.5 text-xs font-semibold 2xl:gap-2.5 2xl:px-5 2xl:py-1.5 2xl:text-xl ${tones[tone]}`}>
      {children}
    </span>
  );
}

function HotSeatPill({ target }: { target: MemberLite }) {
  const t = useTranslations('Quick.hotSeat');
  return (
    <Pill tone="pink">
      <Flame aria-hidden className="size-3.5 shrink-0 2xl:size-6" />
      <span className="min-w-0 break-words">
        {t('label')} · {t('about', { name: target.nickname })}
      </span>
    </Pill>
  );
}

function Waiting({ children }: { children: ReactNode }) {
  return (
    <p className={`flex items-center gap-3 font-medium ${muted}`}>
      <WaitingDots />
      {children}
    </p>
  );
}

// ───────────── Lobby ─────────────

export function TvLobby({ screen }: { screen: QuickScreenState }) {
  const t = useTranslations('Tv.lobby');
  const tQuick = useTranslations('Quick');
  const joinUrl = safeHttpUrl(screen.joinUrl);
  // What people can type if the camera will not scan: the link without its scheme.
  const shortLink = joinUrl?.replace(/^https?:\/\//i, '').replace(/\/$/, '');

  return (
    <div className="grid items-center gap-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:gap-12 2xl:gap-20">
      <div className="flex min-w-0 flex-col gap-6 2xl:gap-10">
        <div className="flex flex-col gap-1 2xl:gap-3">
          <p className="truncate text-lg font-semibold text-text-muted 2xl:text-4xl">{screen.groupName}</p>
          <h1 className="font-display text-4xl leading-none font-extrabold tracking-tight text-balance break-words sm:text-6xl 2xl:text-8xl">
            {screen.pack.emoji ? <span aria-hidden>{screen.pack.emoji} </span> : null}
            {screen.pack.name}
          </h1>
        </div>
        {screen.mode === 'HOT_SEAT' && screen.target ? (
          <p>
            <HotSeatPill target={screen.target} />
          </p>
        ) : null}
        <section className="flex flex-col gap-3 2xl:gap-5" aria-labelledby="tv-players">
          <h2 id="tv-players" className={heading}>
            {t('players', { count: screen.players.length })}
          </h2>
          {screen.players.length === 0 ? (
            <p className={muted}>{t('empty')}</p>
          ) : (
            <ul className="flex flex-wrap gap-2 2xl:gap-4">
              {screen.players.map((player) => (
                <li
                  key={player.userId}
                  className="flex max-w-full min-w-0 animate-pop-in items-center gap-2.5 rounded-pill border border-border bg-surface py-1.5 pr-4 pl-1.5 motion-reduce:animate-none 2xl:gap-4 2xl:py-2.5 2xl:pr-7 2xl:pl-2.5"
                >
                  <Avatar name={player.nickname} url={player.avatarUrl} size="tv" />
                  <span className="min-w-0 truncate font-semibold 2xl:text-3xl">{player.nickname}</span>
                  {player.isGuest ? <Pill>{tQuick('guest')}</Pill> : null}
                </li>
              ))}
            </ul>
          )}
        </section>
        <Waiting>{t('waiting')}</Waiting>
      </div>

      {joinUrl ? (
        <section className={`${card} mx-auto flex w-full max-w-sm flex-col items-center gap-4 p-5 text-center lg:max-w-none 2xl:gap-6 2xl:p-10`} aria-labelledby="tv-join">
          <TvQr value={joinUrl} label={t('qrLabel', { url: shortLink ?? joinUrl })} className="w-full max-w-64 lg:w-72 lg:max-w-none 2xl:w-[30rem]" />
          <div className="flex flex-col gap-1 2xl:gap-2">
            <h2 id="tv-join" className="font-display text-2xl font-extrabold 2xl:text-5xl">
              {t('scan')}
            </h2>
            <p className={muted}>{t('noApp')}</p>
          </div>
          <p className="max-w-full text-lg font-semibold break-all text-highlight lg:max-w-72 2xl:max-w-[30rem] 2xl:text-3xl">{shortLink}</p>
        </section>
      ) : null}
    </div>
  );
}

// ───────────── Question ─────────────

function Progress({ screen, question }: { screen: QuickScreenState; question: ScreenQuestion }) {
  const t = useTranslations('Quick.play');
  const position = Math.min(screen.currentIndex + 1, screen.questionCount);
  return (
    <div className="flex flex-col gap-2 2xl:gap-4">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 2xl:gap-x-6">
        <span
          className="font-display text-2xl font-extrabold tabular-nums 2xl:text-5xl"
          aria-label={t('progressLabel', { current: position, total: screen.questionCount })}
        >
          {t('progress', { current: position, total: screen.questionCount })}
        </span>
        {question.isAnonymous ? <Pill tone="sky">{t('anonymous')}</Pill> : null}
        {screen.mode === 'HOT_SEAT' && screen.target ? <HotSeatPill target={screen.target} /> : null}
      </div>
      <div aria-hidden className="h-1.5 overflow-hidden rounded-pill bg-surface-alt 2xl:h-2.5">
        <div
          className="h-full rounded-pill bg-primary transition-[width] duration-500 motion-reduce:transition-none"
          style={{ width: `${screen.questionCount > 0 ? (position / screen.questionCount) * 100 : 0}%` }}
        />
      </div>
    </div>
  );
}

/** Avatar for a person, emoji for a text option, stacked avatars for a duo. Nothing when the option has neither. */
function OptionMark({ option, size }: { option: QuestionOption | undefined; size: 'tv' | 'tvSm' }) {
  if (!option) return null;
  if (option.kind === 'member') return <Avatar name={option.label} url={option.avatarUrl} size={size} />;
  if (option.kind === 'team' && option.members.length > 0) {
    return (
      <span className="flex shrink-0 -space-x-2 2xl:-space-x-3">
        {option.members.map((m) => (
          <Avatar key={m.userId} name={m.nickname} url={m.avatarUrl} size={size} />
        ))}
      </span>
    );
  }
  if (option.emoji) {
    return (
      <span aria-hidden className="shrink-0 text-2xl 2xl:text-5xl">
        {option.emoji}
      </span>
    );
  }
  return null;
}

const optionGrid = (count: number) =>
  count <= 4 ? 'sm:grid-cols-2' : count <= 9 ? 'sm:grid-cols-2 lg:grid-cols-3' : 'sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5';

function OpenQuestion({ screen, question }: { screen: QuickScreenState; question: ScreenQuestion }) {
  const t = useTranslations('Tv.question');
  const tPlay = useTranslations('Quick.play');
  return (
    <>
      <ul className={`grid gap-2.5 2xl:gap-5 ${optionGrid(question.options.length)}`}>
        {question.options.map((option) => (
          <li key={option.key} className={`${card} flex min-w-0 items-center gap-3 px-4 py-3 2xl:gap-5 2xl:px-7 2xl:py-6`}>
            <OptionMark option={option} size="tv" />
            <span className="min-w-0 text-lg leading-tight font-semibold break-words 2xl:text-4xl">{option.label}</span>
          </li>
        ))}
      </ul>

      {question.assignees.length > 0 ? (
        <section className="flex flex-col gap-2 2xl:gap-4">
          <h2 className={muted}>{t('placing')}</h2>
          <ul className="flex flex-wrap gap-2 2xl:gap-4">
            {question.assignees.map((member) => (
              <li key={member.userId} className="flex min-w-0 items-center gap-2 rounded-pill bg-surface-alt py-1 pr-3 pl-1 2xl:gap-3 2xl:py-2 2xl:pr-6 2xl:pl-2">
                <Avatar name={member.nickname} url={member.avatarUrl} size="tvSm" />
                <span className="min-w-0 truncate text-sm font-semibold 2xl:text-2xl">{member.nickname}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className={`${card} flex flex-wrap items-center gap-x-6 gap-y-3 px-4 py-4 2xl:gap-x-10 2xl:px-8 2xl:py-7`}>
        <div className="flex flex-col">
          <p className="font-display text-xl font-extrabold tabular-nums 2xl:text-4xl">
            {tPlay('answered', { answered: question.answeredCount, total: question.expectedCount })}
          </p>
          <p className={`text-sm ${muted}`}>{t('voting')}</p>
        </div>
        <ul className="flex min-w-0 flex-1 flex-wrap gap-2.5 2xl:gap-4">
          {screen.players.map((player) => (
            <li
              key={player.userId}
              title={player.nickname}
              className={`rounded-full transition-opacity duration-300 motion-reduce:transition-none ${
                player.answered ? 'ring-2 ring-accent ring-offset-2 ring-offset-surface 2xl:ring-4 2xl:ring-offset-4' : 'opacity-35'
              }`}
            >
              <Avatar name={player.nickname} url={player.avatarUrl} size="tv" />
              <span className="sr-only">{player.answered ? t('answeredBy', { name: player.nickname }) : t('waitingFor', { name: player.nickname })}</span>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

// ───────────── Results ─────────────

function VoterChips({ voters }: { voters: MemberLite[] }) {
  return (
    <ul className="flex flex-wrap gap-x-3 gap-y-1.5 2xl:gap-x-5 2xl:gap-y-3">
      {voters.map((voter) => (
        <li key={voter.userId} className="flex min-w-0 items-center gap-1.5 2xl:gap-3">
          <Avatar name={voter.nickname} url={voter.avatarUrl} size="tvSm" />
          <span className="min-w-0 truncate text-sm text-text-muted 2xl:text-xl">{voter.nickname}</span>
        </li>
      ))}
    </ul>
  );
}

function TeamsResults({ question, results }: { question: ScreenQuestion; results: ScreenResults }) {
  const t = useTranslations('Quick.results');
  const teams = question.options.filter((o) => o.kind === 'option').slice(0, 2);
  const tints = ['border-sky bg-sky-soft', 'border-pink bg-pink-soft'] as const;
  return (
    <div className="grid gap-3 sm:grid-cols-2 2xl:gap-6">
      {teams.map((team, i) => {
        const members = results.teamSplit.filter((s) => s.teamKey === team.key).sort((a, b) => b.percent - a.percent);
        return (
          <section key={team.key} className={`flex min-w-0 flex-col gap-3 rounded-input border-2 p-4 2xl:gap-6 2xl:p-8 ${tints[i]}`}>
            <h2 className="flex items-center gap-3 font-display text-xl leading-tight font-bold break-words 2xl:text-4xl">
              {team.emoji ? <span aria-hidden>{team.emoji}</span> : null}
              {team.label}
            </h2>
            {members.length === 0 ? (
              <p className={muted}>{t('teamsEmpty')}</p>
            ) : (
              <ul className="grid gap-2.5 lg:grid-cols-2 2xl:gap-5">
                {members.map((m) => (
                  <li key={m.userId} className="flex min-w-0 items-center gap-2.5 2xl:gap-4">
                    <Avatar name={m.nickname} url={m.avatarUrl} size="tv" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold 2xl:text-2xl">{m.nickname}</span>
                      <span className="block text-sm text-text-muted 2xl:text-xl">{t('teamsAgree', { percent: m.percent })}</span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        );
      })}
    </div>
  );
}

function ClosedQuestion({ screen, question, results }: { screen: QuickScreenState; question: ScreenQuestion; results: ScreenResults }) {
  const t = useTranslations('Quick.results');
  const tHot = useTranslations('Quick.hotSeat');
  const tTv = useTranslations('Tv.results');
  const grown = useGrown();
  const byKey = new Map(question.options.map((o) => [o.key, o]));
  const target = screen.mode === 'HOT_SEAT' ? screen.target : null;
  const targetKeys = new Set(question.hotSeatAnswer ?? []);

  let body;
  if (question.type === 'TEAMS') {
    body = <TeamsResults question={question} results={results} />;
  } else if (results.hidden) {
    body = (
      <p className="flex flex-col items-center gap-3 rounded-input bg-sun-soft px-4 py-8 text-center text-lg font-semibold text-sun-text 2xl:gap-6 2xl:py-16 2xl:text-4xl">
        <EyeOff aria-hidden className="size-7 2xl:size-14" />
        {t('hidden', { count: results.minVotesToShow })}
      </p>
    );
  } else {
    body = (
      <>
        {target ? (
          <p className="rounded-input bg-pink-soft px-4 py-3 font-semibold text-pink-text 2xl:px-8 2xl:py-5 2xl:text-3xl">
            {targetKeys.size > 0
              ? tHot('said', { name: target.nickname, answer: [...targetKeys].map((k) => byKey.get(k)?.label ?? k).join(', ') })
              : tHot('noAnswer', { name: target.nickname })}
          </p>
        ) : null}
        {results.totalVotes === 0 ? <p className={`text-center ${muted}`}>{t('noVotes')}</p> : null}
        <ul className={`grid gap-2.5 2xl:gap-5 ${results.options.length > 4 ? 'lg:grid-cols-2' : ''}`}>
          {results.options.map((row) => {
            const option = byKey.get(row.key);
            const winner = results.winnerKeys.includes(row.key);
            return (
              <li
                key={row.key}
                className={`flex min-w-0 flex-col gap-2 rounded-input border-2 px-4 py-3 2xl:gap-4 2xl:px-7 2xl:py-5 ${
                  winner ? 'border-primary bg-primary-soft' : 'border-border bg-surface'
                }`}
              >
                <div className="flex items-center gap-3 2xl:gap-5">
                  <OptionMark option={option} size="tv" />
                  <span className={`min-w-0 flex-1 text-lg leading-tight break-words 2xl:text-4xl ${winner ? 'font-bold' : 'font-medium'}`}>
                    {option?.label ?? row.key}
                    {winner ? <span className="sr-only"> ({t('winner')})</span> : null}
                  </span>
                  {winner ? <Trophy aria-hidden className="size-5 shrink-0 text-highlight 2xl:size-10" /> : null}
                  <span className="shrink-0 text-right tabular-nums">
                    <span className={`font-display text-2xl font-extrabold 2xl:text-5xl ${winner ? 'text-highlight' : ''}`}>{row.percent}%</span>
                    <span className="block text-xs text-text-muted 2xl:text-xl">{t('votes', { count: row.votes })}</span>
                  </span>
                </div>
                <div className="h-3 overflow-hidden rounded-pill bg-surface-alt 2xl:h-5">
                  <div
                    className={`h-full rounded-pill transition-[width] duration-700 ease-out motion-reduce:transition-none ${winner ? 'bg-primary' : 'bg-primary/40'}`}
                    style={{ width: grown ? `${row.percent}%` : '0%' }}
                  />
                </div>
                {target && targetKeys.has(row.key) ? (
                  <p>
                    <Pill tone="pink">{tHot('answer', { name: target.nickname })}</Pill>
                  </p>
                ) : null}
                {/* The API sends no voters for anonymous questions; the check is a second guard. */}
                {!question.isAnonymous && row.voters.length > 0 ? <VoterChips voters={row.voters} /> : null}
              </li>
            );
          })}
        </ul>
        {question.isAnonymous ? <p className={`text-center text-sm ${muted}`}>{t('anonymousNote')}</p> : null}
        {!question.isAnonymous && results.notAnswered.length > 0 ? (
          <p className={`text-sm break-words ${muted}`}>{tTv('notAnswered', { names: results.notAnswered.map((m) => m.nickname).join(', ') })}</p>
        ) : null}
      </>
    );
  }

  return (
    <>
      {body}
      <Waiting>{tTv('next')}</Waiting>
    </>
  );
}

/** One question of the round. No results while it is OPEN — only who has answered. */
export function TvQuestion({ screen, question }: { screen: QuickScreenState; question: ScreenQuestion }) {
  const closed = question.status === 'CLOSED' && question.results;
  return (
    <div className="flex flex-col gap-5 2xl:gap-9">
      <Progress screen={screen} question={question} />
      <h1
        className={`font-display leading-[1.05] font-extrabold tracking-tight text-balance break-words ${
          closed ? 'text-[clamp(1.5rem,3vw,3.75rem)]' : 'text-[clamp(1.75rem,4.4vw,5.5rem)]'
        }`}
      >
        {question.text}
      </h1>
      {closed ? <ClosedQuestion screen={screen} question={question} results={closed} /> : <OpenQuestion screen={screen} question={question} />}
    </div>
  );
}

// ───────────── Finished ─────────────

function Highlight({ tone, title, member, detail }: { tone: string; title: string; member: MemberLite; detail: string }) {
  return (
    <div className={`flex min-w-0 flex-col items-center gap-2 rounded-input border-2 px-3 py-5 text-center 2xl:gap-4 2xl:py-10 ${tone}`}>
      <p className="text-sm font-bold 2xl:text-2xl">{title}</p>
      <Avatar name={member.nickname} url={member.avatarUrl} size="tvLg" />
      <p className="w-full truncate font-display text-xl font-bold text-text 2xl:text-4xl">{member.nickname}</p>
      <p className={`text-sm ${muted}`}>{detail}</p>
    </div>
  );
}

function Summary({ summary, target }: { summary: ScreenSummary; target: MemberLite | null }) {
  const t = useTranslations('Quick.summary');
  const tPlay = useTranslations('Quick.play');
  const knowsBest = (summary.knowsBest ?? []).slice(0, 5);
  const showHighlights = !target && (summary.mostPicked || summary.mostInSync);
  const showKnowsBest = target && knowsBest.length > 0;
  const hasSide = showHighlights || showKnowsBest;

  return (
    <div className={`grid items-start gap-4 2xl:gap-8 ${hasSide ? 'lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]' : ''}`}>
      {showHighlights ? (
        <div className="grid grid-cols-2 gap-2.5 2xl:gap-5">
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

      {showKnowsBest ? (
        <section className={`${card} flex flex-col gap-3 p-5 2xl:gap-6 2xl:p-9`}>
          <h2 className={`${heading} break-words`}>{t('knowsBest', { name: target.nickname })}</h2>
          <ol className="flex flex-col gap-2.5 2xl:gap-5">
            {knowsBest.map((row, i) => (
              <li key={row.member.userId} className="flex min-w-0 items-center gap-3 2xl:gap-5">
                <span className="w-4 text-sm font-bold text-text-muted tabular-nums 2xl:w-8 2xl:text-2xl">{i + 1}</span>
                <Avatar name={row.member.nickname} url={row.member.avatarUrl} size="tv" />
                <span className="min-w-0 flex-1 truncate font-semibold 2xl:text-3xl">{row.member.nickname}</span>
                <span className="text-sm font-semibold text-primary-text tabular-nums 2xl:text-2xl">
                  {t('knowsScore', { matches: row.matches, total: row.total })}
                </span>
              </li>
            ))}
          </ol>
        </section>
      ) : null}

      {summary.questions.length > 0 ? (
        <section className={`${card} flex flex-col gap-3 p-5 2xl:gap-6 2xl:p-9`}>
          <h2 className={heading}>{t('questions')}</h2>
          <ol className={`grid gap-x-8 gap-y-3 2xl:gap-x-12 2xl:gap-y-5 ${summary.questions.length > 5 ? 'sm:grid-cols-2' : ''}`}>
            {summary.questions.map((q) => (
              <li key={q.questionId} className="flex min-w-0 gap-3 2xl:gap-4">
                <span
                  aria-hidden
                  className="grid size-7 shrink-0 place-items-center rounded-full bg-primary text-xs font-bold text-on-dark tabular-nums 2xl:size-10 2xl:text-lg"
                >
                  {q.index + 1}
                </span>
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <p className="line-clamp-2 text-sm break-words text-text-muted 2xl:text-xl">{q.text}</p>
                  <p className="font-semibold break-words text-highlight 2xl:text-2xl">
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
    </div>
  );
}

export function TvFinished({ screen, storeButtons }: { screen: QuickScreenState; storeButtons: ReactNode }) {
  const t = useTranslations('Quick');
  return (
    <div className="flex flex-col gap-5 2xl:gap-9">
      <h1 className="font-display text-4xl leading-none font-extrabold tracking-tight text-balance sm:text-5xl 2xl:text-7xl">{t('summary.title')}</h1>
      {screen.summary ? <Summary summary={screen.summary} target={screen.mode === 'HOT_SEAT' ? screen.target : null} /> : null}
      <section
        className="flex flex-col items-center gap-4 rounded-card bg-band px-5 py-7 text-center text-on-dark lg:flex-row lg:justify-between lg:px-9 lg:text-left 2xl:px-12 2xl:py-9"
        aria-labelledby="tv-cta"
      >
        <div className="flex min-w-0 flex-col gap-1">
          <h2 id="tv-cta" className="font-display text-xl leading-tight font-extrabold text-balance 2xl:text-3xl">
            {t('cta.title')}
          </h2>
          <p className="text-on-dark/80 2xl:text-xl">{t('cta.body')}</p>
        </div>
        <div className="shrink-0">{storeButtons}</div>
      </section>
    </div>
  );
}
