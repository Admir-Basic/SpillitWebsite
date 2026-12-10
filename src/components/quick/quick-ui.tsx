import type { ReactNode } from 'react';

export const card = 'rounded-card border border-border bg-surface';

/** Big tap target shared by every answer button: idle = calm card, selected = violet outline + tint. */
export const optionButton = (selected: boolean) =>
  'relative w-full rounded-input border-2 text-left font-semibold transition-[transform,border-color,background-color] ' +
  'active:scale-[0.98] motion-reduce:transition-none motion-reduce:active:scale-100 disabled:cursor-not-allowed disabled:opacity-60 ' +
  (selected ? 'border-primary bg-primary-soft text-text' : 'border-border bg-surface text-text hover:border-primary');

const avatarSizes = {
  sm: 'size-7 text-xs',
  md: 'size-9 text-sm',
  lg: 'size-14 text-xl',
  /** TV screen (`/tv/[code]`): grow on a 1080p display read from across the room. */
  tvSm: 'size-7 text-xs 2xl:size-10 2xl:text-base',
  tv: 'size-10 text-base 2xl:size-16 2xl:text-2xl',
  tvLg: 'size-16 text-2xl 2xl:size-24 2xl:text-4xl',
} as const;

/** Profile photo when the player has one, otherwise the first letter of the nickname. Always decorative. */
export function Avatar({ name, url, size = 'md' }: { name: string; url: string | null; size?: keyof typeof avatarSizes }) {
  const box = `${avatarSizes[size]} shrink-0 rounded-full`;
  if (url && /^https?:\/\//i.test(url)) {
    return (
      // Avatars live on the API's storage host; next/image would need that host whitelisted at build time.
      // eslint-disable-next-line @next/next/no-img-element
      <img src={url} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" className={`${box} bg-surface-alt object-cover`} />
    );
  }
  return (
    <span aria-hidden className={`${box} grid place-items-center bg-surface-alt font-bold text-text`}>
      {Array.from(name.trim())[0]?.toUpperCase() ?? '?'}
    </span>
  );
}

export function Tag({ children, tone = 'muted' }: { children: ReactNode; tone?: 'muted' | 'primary' | 'pink' | 'sky' }) {
  const tones = {
    muted: 'bg-surface-alt text-text-muted',
    primary: 'bg-primary-soft text-primary-text',
    pink: 'bg-pink-soft text-pink-text',
    sky: 'bg-sky-soft text-sky-text',
  } as const;
  return <span className={`inline-flex shrink-0 items-center rounded-pill px-2 py-0.5 text-xs font-semibold ${tones[tone]}`}>{children}</span>;
}

export function StateMessage({ icon, title, body, children }: { icon?: ReactNode; title: string; body?: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 text-center">
      {icon ? <span className="text-pink-text">{icon}</span> : null}
      <h1 className="font-display text-3xl font-extrabold tracking-tight text-balance">{title}</h1>
      {body ? <p className="text-lg text-text-muted">{body}</p> : null}
      {children}
    </div>
  );
}

/** Three dots that pulse while we wait for other people (static under reduced motion). */
export function WaitingDots() {
  return (
    <span aria-hidden className="inline-flex gap-1.5">
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className="size-2 animate-pulse rounded-full bg-primary motion-reduce:animate-none"
          style={{ animationDelay: `${i * 200}ms` }}
        />
      ))}
    </span>
  );
}
