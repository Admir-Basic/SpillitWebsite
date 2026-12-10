import { env } from '@/lib/env';
import {
  isValidJoinCode,
  normalizeJoinCode,
  QuickApiError,
  type MemberLite,
  type QuestionOption,
  type QuickGameStatus,
} from '@/lib/quick-guest-api';

/**
 * TV screen of a quick game (PLAN.md §3.17): API client for `/tv/[code]`, used from the browser only.
 * Types mirror `GET /v1/public/quick/:code/screen` in spillit-backend's `contracts/openapi.json`.
 * The endpoint needs no account and never returns who voted for what on anonymous questions.
 */

export type ScreenPlayer = MemberLite & { isGuest: boolean; answered: boolean };

export type ScreenResults = {
  totalVotes: number;
  /** Anonymous question with fewer than `minVotesToShow` votes: the aggregate is withheld. */
  hidden: boolean;
  minVotesToShow: number;
  /** `voters` is always empty for anonymous questions. */
  options: { key: string; votes: number; percent: number; voters: MemberLite[] }[];
  winnerKeys: string[];
  notAnswered: MemberLite[];
  /** TEAMS: where the majority put each member. */
  teamSplit: (MemberLite & { teamKey: string; percent: number })[];
};

export type ScreenQuestion = {
  id: string;
  status: 'OPEN' | 'CLOSED';
  /** A string on purpose: a newer backend may send a type this page does not know yet. */
  type: string;
  text: string;
  isAnonymous: boolean;
  multiSelect: boolean;
  options: QuestionOption[];
  /** TEAMS: the members being split between the two teams. */
  assignees: MemberLite[];
  answeredCount: number;
  expectedCount: number;
  /** Only when `status` is CLOSED. */
  results: ScreenResults | null;
  /** HOT_SEAT + CLOSED: the option key(s) the target picked. */
  hotSeatAnswer: string[] | null;
};

export type ScreenSummaryQuestion = {
  questionId: string;
  index: number;
  text: string;
  type: string;
  isAnonymous: boolean;
  totalVotes: number;
  winners: MemberLite[];
  winnerLabels: string[];
};

export type ScreenSummary = {
  questions: ScreenSummaryQuestion[];
  mostPicked: { member: MemberLite; count: number } | null;
  mostInSync: { member: MemberLite; matches: number } | null;
  answersByPlayer: { member: MemberLite; answers: number }[];
  /** HOT_SEAT only, best first. */
  knowsBest?: { member: MemberLite; matches: number; total: number }[];
};

export type QuickScreenState = {
  code: string;
  /** Guest link `<origin>/q/<code>`; null once the game is FINISHED / CANCELLED. */
  joinUrl: string | null;
  status: QuickGameStatus;
  mode: 'CLASSIC' | 'HOT_SEAT';
  target: MemberLite | null;
  groupName: string;
  pack: { slug: string; name: string; emoji: string | null; iconUrl?: string | null; color: string[] | null };
  questionCount: number;
  /** 0-based; -1 in the lobby. */
  currentIndex: number;
  players: ScreenPlayer[];
  playersCount: number;
  /** PLAYING only. */
  current: ScreenQuestion | null;
  /** FINISHED only. */
  summary: ScreenSummary | null;
};

/**
 * `GET /v1/public/quick/:code/screen`. Resolves to null when there is no such screen (unknown code, guest link
 * off, feature off → 404; malformed code → 400). Throws `QuickApiError` for everything else (status 0 = network).
 *
 * Revalidation: the endpoint answers with `Cache-Control: no-cache` + a weak ETag, and `cache: 'no-cache'` makes
 * the browser send `If-None-Match` itself and hand back its stored copy on 304. Setting the header by hand would
 * turn every poll into a CORS preflight and needs the API to expose `ETag`, which it does not.
 */
export async function getQuickScreen(code: string, signal?: AbortSignal): Promise<QuickScreenState | null> {
  if (!isValidJoinCode(code)) return null;
  let res: Response;
  try {
    res = await fetch(`${env.apiUrl}/v1/public/quick/${encodeURIComponent(normalizeJoinCode(code))}/screen`, {
      headers: { Accept: 'application/json' },
      cache: 'no-cache',
      signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error;
    throw new QuickApiError(0, null);
  }
  if (res.status === 404 || res.status === 400) return null;
  if (!res.ok) throw new QuickApiError(res.status, res.status === 429 ? 'RATE_LIMITED' : null);
  try {
    return (await res.json()) as QuickScreenState;
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error;
    // Not our API answering (a proxy page, another service on the port): treat it like a failed request.
    throw new QuickApiError(0, null);
  }
}
