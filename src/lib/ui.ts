/**
 * Shared button looks. The site is calm on purpose: ink-on-paper buttons like most consumer apps' sites,
 * brand color only as small accents (PLAN.md §12 colors, used sparingly on the web).
 */
const base =
  'inline-flex items-center justify-center gap-2 rounded-pill font-semibold transition-colors disabled:cursor-wait';

export const buttonPrimary = `${base} bg-text px-6 py-3 text-bg hover:bg-primary-deep hover:text-on-dark`;
export const buttonSecondary = `${base} border border-border bg-surface px-6 py-3 text-text hover:border-text`;
export const buttonSmall = `${base} bg-text px-4 py-2 text-sm text-bg hover:bg-primary-deep hover:text-on-dark`;
