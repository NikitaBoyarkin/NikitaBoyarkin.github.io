// The shelf catalogue: 154 books on how organisations work, each one a page in
// the `library` collection (imported by `scripts/import-library-catalog.mjs`
// from the «Моя библиотека» artifact).
//
// The collection holds two shelves, and `status` separates them:
//   - `shelf` — the imported catalogue: title, author, section, cover. The book
//     page renders exactly those; there is no prose to invent.
//   - `reading | reference | done` — the hand-authored sources the methodology
//     rests on, with a body and an «Применил в» block computed from a project's
//     `sources:`.
// One collection, so RU/EN parity, unique `order` and the tile/page contracts
// apply to both — and `/library/` decides which shelf to render.
//
// This module owns the catalogue's *shape* (which sections exist, in what
// order, how a note becomes a card) and stays free of `astro:content`: the
// loading lives in `src/lib/library.ts`, so the grouping and the search can be
// unit-tested with plain objects.
import sectionsData from '../data/library-sections.json';
import { filterBooks, type CatalogFilter } from './catalog-filter';
import { countLabel } from './plural';
import { slugOf } from './slug';
import { LIBRARY_SECTION_IDS, type LibrarySectionId, type SourceStatus } from './source';
import type { Locale } from './i18n';

export { countLabel, pluralRu } from './plural';
export { filterBooks, fold, matches } from './catalog-filter';
export type { CatalogFilter } from './catalog-filter';
export { LIBRARY_SECTION_IDS } from './source';
export type { LibrarySectionId } from './source';

/** The status that marks a note as a catalogue entry rather than a source the
 *  methodology rests on. Listed and owned; nothing claimed about reading it. */
export const CATALOG_STATUS: SourceStatus = 'shelf';

export interface CatalogSection {
  id: LibrarySectionId;
  /** The artifact's own Russian title: the shelf is a Russian-language list of
   *  editions, and renaming a section here would silently disagree with it. */
  title: string;
}

export interface CatalogBook {
  slug: string;
  title: string;
  author: string;
  section: LibrarySectionId;
  /** Site-relative, under `public/` — `withBase()` at the edge, never authored
   *  with a locale or a leading slash. Empty for the hand-authored methodology
   *  sources that have no cover art; the card then prints `mono` instead. */
  cover: string;
  /** Intrinsic size, measured at import. Printed on `<img>` so the grid does
   *  not reflow as covers arrive. */
  w: number;
  h: number;
  /** One- or two-character monogram, the fallback cover for a source without art. */
  mono: string;
}

/** The seven section names, in the artifact's order. The ids are not trusted
 *  from here: `LIBRARY_SECTION_IDS` in `src/lib/source.ts` is the contract the
 *  schema enforces, and a JSON row outside it is dropped rather than rendered
 *  as an unlabelled group. */
export const CATALOG_SECTIONS: CatalogSection[] = LIBRARY_SECTION_IDS.flatMap((id) => {
  const row = sectionsData.sections.find((section) => section.id === id);
  return row ? [{ id, title: row.title }] : [];
});

const SECTION_TITLE_EN: Record<LibrarySectionId, string> = {
  base: 'Foundations and methodologies',
  agile: 'Agile / Lean / Product',
  mind: 'Thinking and psychology',
  strategy: 'Strategy and leadership',
  culture: 'Culture, teams, influence',
  change: 'Change, transformation, systems',
  meta: 'Meta-level, philosophy, meaning',
};

const SECTION_TITLE_FR: Record<LibrarySectionId, string> = {
  base: 'Fondements et méthodologies',
  agile: 'Agile / Lean / Produit',
  mind: 'Pensée et psychologie',
  strategy: 'Stratégie et direction',
  culture: 'Culture, équipes, influence',
  change: 'Changement, transformation, systèmes',
  meta: 'Méta-niveau, philosophie, sens',
};

/** The shelf's section headings. RU reads them from the catalogue artifact
 *  (its own authored titles), EN and FR from the tables above — the artifact
 *  only ever carried the Russian wording. */
export function sectionTitle(id: LibrarySectionId, lang: Locale): string {
  if (lang === 'fr') return SECTION_TITLE_FR[id];
  if (lang === 'en') return SECTION_TITLE_EN[id];
  return CATALOG_SECTIONS.find((section) => section.id === id)?.title ?? id;
}

/** The minimal shape a collection entry has to have to become a card. Passing
 *  `SourceEntry` satisfies it structurally, so the loader never casts. */
export interface CatalogEntryLike {
  id: string;
  data: {
    title: string;
    author: string;
    mono?: string;
    section?: LibrarySectionId;
    cover?: string;
    coverW?: number;
    coverH?: number;
  };
}

/** An entry that carries a section and a cover is a catalogue card. Both come
 *  from the import; a hand-authored source has neither. */
export function isCatalogEntry(entry: CatalogEntryLike): boolean {
  return Boolean(entry.data.section && entry.data.cover && entry.data.coverW && entry.data.coverH);
}

/** The card view of a note. Only call it on entries `isCatalogEntry` accepted:
 *  the fallbacks exist so a half-authored note degrades instead of crashing the
 *  build, not so the fields can be omitted. */
export function toCatalogBook(entry: CatalogEntryLike): CatalogBook {
  return {
    slug: slugOf(entry.id),
    title: entry.data.title,
    author: entry.data.author,
    section: entry.data.section ?? 'base',
    cover: entry.data.cover ?? '',
    w: entry.data.coverW ?? 246,
    h: entry.data.coverH ?? 360,
    mono: entry.data.mono ?? entry.data.title.slice(0, 1).toUpperCase(),
  };
}

export interface CatalogGroup {
  section: CatalogSection;
  title: string;
  books: CatalogBook[];
}

/** Sections in the artifact's order, each with the books that survive the
 *  filter. Empty groups are dropped, so a filter cannot render a heading with
 *  nothing under it. An unknown section id yields no groups rather than
 *  throwing: the id comes from a hash a reader can type. */
export function groupSections(
  books: CatalogBook[],
  lang: Locale,
  filter: CatalogFilter = { section: 'all', query: '' },
): CatalogGroup[] {
  const visible = filterBooks(books, filter);
  return CATALOG_SECTIONS.filter(
    (section) => filter.section === 'all' || section.id === filter.section,
  )
    .map((section) => ({
      section,
      title: sectionTitle(section.id, lang),
      books: visible.filter((book) => book.section === section.id),
    }))
    .filter((group) => group.books.length > 0);
}

/** The count line under each section, in the reader's language. */
export function sectionCountLabel(group: CatalogGroup, lang: Locale): string {
  return countLabel(group.books.length, lang);
}

/** Section totals for the chips. Counted from the books, never from a stored
 *  number: a section whose count disagrees with its rows is the one defect a
 *  reader notices immediately. */
export function sectionCounts(books: CatalogBook[]): Map<LibrarySectionId, number> {
  const counts = new Map<LibrarySectionId, number>(LIBRARY_SECTION_IDS.map((id) => [id, 0]));
  for (const book of books) counts.set(book.section, (counts.get(book.section) ?? 0) + 1);
  return counts;
}
