import { ChevronDown } from 'lucide-react';

export type FaqItem = { q: string; a: string };

/** Native <details> accordion: works without JavaScript and with the keyboard. */
export function Faq({ items }: { items: FaqItem[] }) {
  return (
    <div className="divide-y divide-border">
      {items.map(({ q, a }) => (
        <details key={q} className="group">
          <summary className="flex items-center justify-between gap-4 py-5 text-lg font-semibold text-text">
            <span>{q}</span>
            <ChevronDown
              aria-hidden
              className="size-5 shrink-0 text-text-muted transition-transform group-open:rotate-180 motion-reduce:transition-none"
            />
          </summary>
          <p className="max-w-2xl pb-6 leading-relaxed text-text-muted">{a}</p>
        </details>
      ))}
    </div>
  );
}
