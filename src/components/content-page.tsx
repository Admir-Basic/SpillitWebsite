import type { ReactNode } from 'react';

type ContentPageProps = {
  title: string;
  intro?: string;
  note?: string;
  meta?: string;
  children?: ReactNode;
};

/** Simple text page layout for legal and support pages. */
export function ContentPage({ title, intro, note, meta, children }: ContentPageProps) {
  return (
    <article className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-12 sm:px-6 md:py-16">
      <header className="flex flex-col gap-4">
        <h1 className="font-display text-4xl font-extrabold tracking-tight text-balance sm:text-5xl">{title}</h1>
        {note ? <p className="w-fit rounded-pill bg-sun-soft px-4 py-1.5 text-sm font-medium text-sun-text">{note}</p> : null}
        {meta ? <p className="text-sm text-text-muted">{meta}</p> : null}
        {intro ? <p className="text-lg text-text-muted">{intro}</p> : null}
      </header>
      {children}
    </article>
  );
}

type ContentSectionProps = {
  title: string;
  children: ReactNode;
  id?: string;
  /** Heading level; legal sections inside a page use h2. */
  as?: 'h2' | 'h3';
};

export function ContentSection({ title, children, id, as: Heading = 'h2' }: ContentSectionProps) {
  return (
    <section id={id} aria-labelledby={id ? `${id}-title` : undefined} className="flex scroll-mt-6 flex-col gap-3 rounded-card border border-border bg-surface p-5 sm:p-6">
      <Heading id={id ? `${id}-title` : undefined} className="font-display text-2xl font-bold text-balance">
        {title}
      </Heading>
      <div className="flex flex-col gap-3 leading-relaxed text-text-muted">{children}</div>
    </section>
  );
}

/** Bullet list styled for content sections. */
export function ContentList({ items, ordered = false }: { items: string[]; ordered?: boolean }) {
  const List = ordered ? 'ol' : 'ul';
  return (
    <List className={`flex flex-col gap-2 pl-5 ${ordered ? 'list-decimal' : 'list-disc'} marker:text-primary-text`}>
      {items.map((item) => (
        <li key={item} className="pl-1">
          {item}
        </li>
      ))}
    </List>
  );
}
