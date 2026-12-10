import { getTranslations } from 'next-intl/server';

import { ContentList, ContentPage, ContentSection } from './content-page';

/** One section of a legal text in `messages/*.json` (`Terms.sections[]`, `Privacy.sections[]`). */
type LegalSection = {
  title: string;
  body?: string[];
  list?: string[];
  outro?: string;
};

/** Terms of Use / Privacy Policy: title, draft note, table of contents and numbered sections. */
export async function LegalDocument({ namespace }: { namespace: 'Terms' | 'Privacy' }) {
  const t = await getTranslations(namespace);
  const tLegal = await getTranslations('Legal');
  const sections = t.raw('sections') as LegalSection[];
  const anchor = (index: number) => `section-${index + 1}`;

  return (
    <ContentPage title={t('title')} intro={t('intro')} note={tLegal('draft')} meta={tLegal('updated')}>
      <nav aria-labelledby="toc-title" className="rounded-card border border-border p-5 sm:p-6">
        <h2 id="toc-title" className="font-display text-lg font-bold">
          {tLegal('contents')}
        </h2>
        <ol className="mt-3 grid list-decimal gap-x-8 gap-y-1.5 pl-5 text-text-muted marker:text-text-muted sm:grid-cols-2">
          {sections.map((section, index) => (
            <li key={section.title} className="pl-1">
              <a href={`#${anchor(index)}`} className="underline-offset-4 hover:text-text hover:underline">
                {section.title}
              </a>
            </li>
          ))}
        </ol>
      </nav>

      {sections.map((section, index) => (
        <ContentSection key={section.title} id={anchor(index)} title={`${index + 1}. ${section.title}`}>
          {section.body?.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
          {section.list ? <ContentList items={section.list} /> : null}
          {section.outro ? <p>{section.outro}</p> : null}
        </ContentSection>
      ))}
    </ContentPage>
  );
}
