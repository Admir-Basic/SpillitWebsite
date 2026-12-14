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
  { key: 'goodVibes', slug: 'good-vibes', emoji: '🥰', gradient: ['#CA7DA1', '#C7B075'], adult: false },
  { key: 'duoVsDuo', slug: 'duo-vs-duo', emoji: '🤝', gradient: ['#4A9DB5', '#8866C0'], adult: false },
  { key: 'spicy', slug: 'spicy', emoji: '🌶️', gradient: ['#BC5A6D', '#B5874A'], adult: true },
  { key: 'jobs', slug: 'jobs', emoji: '👷', gradient: ['#BD955E', '#4AB5AB'], adult: false },
  { key: 'manoAMano', slug: 'mano-a-mano', emoji: '⚔️', gradient: ['#A64AB5', '#BC5A6D'], adult: false },
  { key: 'whatWouldTheyDo', slug: 'what-would-you-do', emoji: '🤷', gradient: ['#4AB576', '#9DB54A'], adult: false },
  { key: 'teams', slug: 'teams', emoji: '🛡️', gradient: ['#B5784A', '#B5A44A'], adult: false },
  { key: 'classOfOurs', slug: 'class', emoji: '📚', gradient: ['#6789C1', '#4AB581'], adult: false },
];

export const packGradient = ([from, to]: readonly [string, string]) => `linear-gradient(135deg, ${from}, ${to})`;
