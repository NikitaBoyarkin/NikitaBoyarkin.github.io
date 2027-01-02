/**
 * The «Статьи» section's ONE registry of subsections.
 *
 * Modelled on the interview-prep trainer's `/articles/` hub: the root page is a
 * row of subsection buttons (icon + label + count), each subsection owns a real
 * URL, and a subsection with zero records gets no button at all — a button
 * promising an empty page is worse than its absence.
 *
 * Why a registry and not a list in the template: four facts have to agree —
 * the hub's buttons, the per-section routes (`getStaticPaths`), the breadcrumbs
 * on those routes, and the category tag on a post page. Before this module they
 * would have been four copies.
 *
 * The four post-backed sections are the post `category` taxonomy, so their
 * labels come from `CATEGORY_LABELS` rather than being restated here; renaming
 * a category renames the hub button with it.
 *
 * `library` is the fifth entry and the reason `backing` exists: it is a
 * different collection with its own catalogue route, and it stays a top-level
 * drawer entry (`src/lib/sections.ts`) — the hub merely offers it as a
 * subsection of «Статьи» too, the way `/medium/` hangs off `/articles/` in the
 * trainer.
 *
 * No `astro:content` import here on purpose: `articleSectionEntries` is a pure
 * function of already-loaded rows, so it can be unit-tested and imported by a
 * component (`Breadcrumbs.astro`) without dragging a collection read along.
 */
import type { IconName } from './icons';
import { localePrefix, type Locale, type LocaleCopy } from './i18n';
import { withBase } from './path';
import { CATEGORY_LABELS } from './categories';

/** The post `category` enum, in hub order. Mirrors `postSchema` in
 *  `src/content.config.ts`; `tests/lib/writing-sections.test.ts` fails when the
 *  two disagree. */
export const POST_CATEGORIES = ['guide', 'decision-log', 'framework', 'note'] as const;
export type PostCategory = (typeof POST_CATEGORIES)[number];

export type ArticleSectionId = PostCategory | 'library';

export interface ArticleSection {
  id: ArticleSectionId;
  label: LocaleCopy<string>;
  /** One line under the section heading and inside the hub button's tooltip. */
  description: LocaleCopy<string>;
  icon: IconName;
  /** Where the records come from: the post collections, or the shelf. */
  backing: 'posts' | 'library';
}

export const ARTICLE_SECTIONS: readonly ArticleSection[] = [
  {
    id: 'guide',
    label: CATEGORY_LABELS.guide,
    description: {
      ru: 'Пошаговые разборы: что посчитать, что проверить и чем закончить.',
      en: 'Step-by-step walkthroughs: what to compute, what to check, where to stop.',
      fr: 'Des démarches pas à pas : quoi calculer, quoi vérifier, où s’arrêter.',
    },
    icon: 'book',
    backing: 'posts',
  },
  {
    id: 'decision-log',
    label: CATEGORY_LABELS['decision-log'],
    description: {
      ru: 'Разборы решений: что выбрали, что отклонили и какой ценой.',
      en: 'Decision write-ups: what was chosen, what was rejected, at what cost.',
      fr: 'Des analyses de décisions : ce qui a été choisi, écarté, et à quel prix.',
    },
    icon: 'chart-line',
    backing: 'posts',
  },
  {
    id: 'framework',
    label: CATEGORY_LABELS.framework,
    description: {
      ru: 'Каркасы для размышления: как устроены метрики, гипотезы и процессы.',
      en: 'Frameworks to think with: how metrics, hypotheses and processes fit.',
      fr: 'Des cadres de réflexion : métriques, hypothèses et processus.',
    },
    icon: 'layers',
    backing: 'posts',
  },
  {
    id: 'note',
    label: CATEGORY_LABELS.note,
    description: {
      ru: 'Короткие заметки: одна мысль, один приём, один пример.',
      en: 'Short notes: one thought, one technique, one example.',
      fr: 'Notes courtes : une idée, une technique, un exemple.',
    },
    icon: 'notes',
    backing: 'posts',
  },
  {
    id: 'library',
    label: {
      ru: 'Библиотека',
      en: 'Library',
      fr: 'Bibliothèque',
    },
    description: {
      ru: 'Книги, на которых стоит методология, — отдельный каталог с поиском.',
      en: 'The books the methodology rests on, as their own searchable catalogue.',
      fr: 'Les livres sur lesquels repose la méthodologie, en catalogue à part.',
    },
    icon: 'library',
    backing: 'library',
  },
] as const;

const byId = new Map<ArticleSectionId, ArticleSection>(
  ARTICLE_SECTIONS.map((section) => [section.id, section]),
);

export const articleSectionById = (id: string): ArticleSection | undefined =>
  byId.get(id as ArticleSectionId);

/** The one address of a subsection. `library` leaves the writing tree because
 *  it is its own catalogue with its own loader. */
export function articleSectionHref(lang: Locale, id: ArticleSectionId): string {
  const prefix = localePrefix(lang);
  return id === 'library'
    ? withBase(`${prefix}library/`)
    : withBase(`${prefix}writing/section/${id}/`);
}

/** Route params for every posts-backed section. `library` is excluded on
 *  purpose — it is its own catalogue route (`/library/`), not a segment of the
 *  writing tree. */
export function sectionRouteParams(): { section: PostCategory }[] {
  return POST_CATEGORIES.map((section) => ({ section }));
}

export interface ArticleSectionEntry extends ArticleSection {
  count: number;
  href: string;
}

/**
 * The hub's rows for one locale, with the counts the buttons print.
 *
 * Counts are facts about the collections, never authored numbers: the library
 * figure comes from the same loader `/library/` uses to print «N книг», so the
 * button cannot promise a different catalogue than the page behind it.
 * A section with zero records is dropped here, not hidden in CSS.
 */
export function articleSectionEntries(
  lang: Locale,
  posts: readonly { data: { category: string } }[],
  libraryCount: number,
): ArticleSectionEntry[] {
  const counts = new Map<string, number>();
  for (const post of posts) {
    counts.set(post.data.category, (counts.get(post.data.category) ?? 0) + 1);
  }

  return ARTICLE_SECTIONS.map((section) => ({
    ...section,
    count: section.backing === 'library' ? libraryCount : (counts.get(section.id) ?? 0),
    href: articleSectionHref(lang, section.id),
  })).filter((section) => section.count > 0);
}
