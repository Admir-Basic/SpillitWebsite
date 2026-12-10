/**
 * Packs shown in the landing gallery. Emoji, gradient and age rating are copied from
 * `spillit-backend/content/packs/<slug>.json` (never imported across repos); names and
 * subtitles live in `messages/*.json` under `Home.packs.items.<key>`.
 *
 * The gradient stops are pack content (each pack's own card color, PLAN.md §12.2), not theme
 * colors — the only raw hex values allowed outside `src/theme/tokens.ts`. Text never sits on them.
 */
export type ShowcasePack = {
  key: 'goodVibes' | 'jobs' | 'duoVsDuo' | 'spicy' | 'manoAMano' | 'whatWouldTheyDo' | 'teams' | 'classOfOurs';
  slug: string;
  emoji: string;
  gradient: readonly [string, string];
  adult: boolean;
};

export const showcasePacks: readonly ShowcasePack[] = [
  { key: 'goodVibes', slug: 'good-vibes', emoji: '🥰', gradient: ['#FF4FA3', '#FFC93D'], adult: false },
  { key: 'duoVsDuo', slug: 'duo-vs-duo', emoji: '🤝', gradient: ['#00C6FF', '#7B2FF7'], adult: false },
  { key: 'spicy', slug: 'spicy', emoji: '🌶️', gradient: ['#FF1744', '#FF9100'], adult: true },
  { key: 'jobs', slug: 'jobs', emoji: '👷', gradient: ['#FF9F1C', '#2EC4B6'], adult: false },
  { key: 'manoAMano', slug: 'mano-a-mano', emoji: '⚔️', gradient: ['#D500F9', '#FF1744'], adult: false },
  { key: 'whatWouldTheyDo', slug: 'what-would-you-do', emoji: '🤷', gradient: ['#00C853', '#C6FF00'], adult: false },
  { key: 'teams', slug: 'teams', emoji: '🛡️', gradient: ['#FF6D00', '#FFD600'], adult: false },
  { key: 'classOfOurs', slug: 'class', emoji: '📚', gradient: ['#2979FF', '#00E676'], adult: false },
];

export const packGradient = ([from, to]: readonly [string, string]) => `linear-gradient(135deg, ${from}, ${to})`;
