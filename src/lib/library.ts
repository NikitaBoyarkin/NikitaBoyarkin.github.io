// Library shelf loader. Every consumer — the /library/ index, the per-source
// pages, the bento cell on the homepage, the "Сейчас" line on /about/ — goes
// through here rather than reading a collection directly.
//
// Why a module and not the pages: `getStaticPaths` is compiled into a separate
// module where frontmatter bindings are out of scope, so the source page routes
// must come from an importable helper (the same reason `lib/posts.ts` exists).
//
// Why the tile href is computed here and not stored in the note: a path written
// into frontmatter can drift into the wrong locale — an EN note carrying the bare
// `now/` builds green and sends the English reader to the Russian page. Nothing
// authors the locale prefix any more, so there is nothing to get wrong.
import { getCollection } from 'astro:content';
import type { CollectionEntry } from 'astro:content';
import { withBase } from './path';
import { sortByProjectOrder } from './projects';
import { CATALOG_STATUS, isCatalogEntry, toCatalogBook, type CatalogBook } from './library-catalog';
import { relatedBooks, type LibraryBookLike, type RelatedBundle } from './library-related';
import type { SourceKind, SourceStatus } from './source';
import { slugOf } from './slug';
import type { Locale } from './i18n';

export { slugOf };

export type Lang = Locale;

/** Both collections share `bookSchema`, so the entry shapes are identical and
 *  the only difference is the `collection` literal. */
export type SourceEntry = CollectionEntry<'library'>;

/** The locale's URL prefix — the ONE place the shelf authors one, so a fourth
 *  locale cannot land in the right tree on one link and the wrong tree on the
 *  next. RU lives at the root. */
const shelfPrefix = (lang: Lang): string => (lang === 'ru' ? '' : `${lang}/`);

/** The source's own page, inside the reader's locale. */
export function sourceHref(lang: Lang, id: string): string {
  return withBase(`${shelfPrefix(lang)}library/${slugOf(id)}/`);
}

/** The shelf index for a locale. */
export function shelfHref(lang: Lang): string {
  return withBase(`${shelfPrefix(lang)}library/`);
}

export const KIND_LABELS: Record<Lang, Record<SourceKind, string>> = {
  ru: { book: 'Книга', course: 'Курс', paper: 'Статья', talk: 'Доклад' },
  en: { book: 'Book', course: 'Course', paper: 'Paper', talk: 'Talk' },
  fr: { book: 'Livre', course: 'Cours', paper: 'Article', talk: 'Conférence' },
};

export const STATUS_LABELS: Record<Lang, Record<SourceStatus, string>> = {
  ru: { reading: 'Читаю', reference: 'Справочник', done: 'Прочитано', shelf: 'На полке' },
  en: { reading: 'Reading', reference: 'Reference', done: 'Read', shelf: 'On the shelf' },
  fr: { reading: 'En cours', reference: 'Référence', done: 'Lu', shelf: 'Sur l’étagère' },
};

export async function loadSources(lang: Lang): Promise<SourceEntry[]> {
  const collection =
    lang === 'ru' ? 'library' : lang === 'fr' ? 'library-fr' : 'library-en';
  const shelf = await getCollection(collection, (s) => !s.data.draft);
  return [...(shelf as unknown as SourceEntry[])].sort(
    (a, b) => a.data.order - b.data.order
  );
}

/** The hand-authored shelf: sources the methodology actually rests on. They
 *  carry prose and an «Применил в» block; everything with `status: shelf` is the
 *  imported catalogue below. */
export async function loadMethodology(lang: Lang): Promise<SourceEntry[]> {
  return (await loadSources(lang)).filter((entry) => entry.data.status !== CATALOG_STATUS);
}

/** The catalogue as card data, ordered by `order` (the shelf order the import
 *  writes). A note without a section or a cover is not a card: it is a source
 *  mid-authoring, and rendering it with a broken cover helps nobody. */
export async function loadCatalogue(lang: Lang): Promise<CatalogBook[]> {
  return (await loadSources(lang))
    .filter((entry) => entry.data.status === CATALOG_STATUS && isCatalogEntry(entry))
    .map((entry) => toCatalogBook(entry));
}

/** The /library/ index shelf: the two hand-authored sources and the 154-book
 *  catalogue as one ordered list, the same 156 cards behind one heading and one
 *  filter. The order values already interleave them (methodology at 1–2, the
 *  catalogue at 3–156), and a source without `section` falls into `base`, so the
 *  split the page used to draw between two shelves disappears here. */
export async function loadAllBooks(lang: Lang): Promise<CatalogBook[]> {
  return (await loadSources(lang))
    .filter((entry) => entry.data.status !== CATALOG_STATUS || isCatalogEntry(entry))
    .map((entry) => toCatalogBook(entry));
}

/** The shelf as the homepage cell shows it: the first few, in shelf order. */
export async function loadFeaturedSources(lang: Lang, limit = 3): Promise<SourceEntry[]> {
  return (await loadSources(lang)).slice(0, limit);
}

/** The shelf as the relation engine sees it: one row per catalogue book, with
 *  the blurb, because the theme matcher reads the body and nothing else does. */
async function loadRelatableBooks(): Promise<LibraryBookLike[]> {
  const shelf = (await loadSources('ru')).filter(
    (entry) => entry.data.status === CATALOG_STATUS && isCatalogEntry(entry),
  );
  return shelf.map((entry) => ({
    slug: slugOf(entry.id),
    title: entry.data.title,
    author: entry.data.author,
    section: entry.data.section!,
    order: entry.data.order,
    blurb: entry.body ?? '',
  }));
}

/** Zettelkasten neighbours for every book on the shelf, keyed by slug.
 *
 *  Computed once, from the RU corpus, and reused by both locales: a relation is
 *  a property of the book, not of the page, and two locales that ranked
 *  neighbours differently would be two different libraries. The EN page only
 *  localises the titles and the reason labels.
 *
 *  Memoised per build because 154 book pages would otherwise each recompute all
 *  11 781 pairs — ~23 ms each, which is 3.5 s of a build spent on the same
 *  eleven thousand comparisons. The cache is process-local and holds only
 *  build-time data, so a dev-server restart clears it with everything else. */
let relatedCache: Map<string, RelatedBundle> | null = null;

export async function loadRelatedIndex(): Promise<Map<string, RelatedBundle>> {
  if (!relatedCache) relatedCache = relatedBooks(await loadRelatableBooks());
  return relatedCache;
}

export interface AppliedIn {
  title: string;
  href: string;
}

/** Both project collections share `projectSchema`; only the `collection` literal
 *  differs, so one cast covers the pair — as in `loadSources` above. */
type ProjectEntry = CollectionEntry<'projects'>;

/** The projects that applied this source. The relation is stored on the project
 *  (`sources: [slug]`) and read here — never authored on the note, so a source
 *  cannot claim a project that does not claim it back. Ordered by the board's
 *  canonical `PROJECT_ORDER`, not by the id the glob happens to return. */
export async function loadAppliedIn(lang: Lang, slug: string): Promise<AppliedIn[]> {
  // The same locale→collection map `loadSources` uses. A `fr` page that fell
  // through to the RU collection would link a French reader back into the
  // Russian tree, and the block renders under the book's own page.
  const collection =
    lang === 'ru' ? 'projects' : lang === 'fr' ? 'projects-fr' : 'projects-en';
  const projects = await getCollection(collection, (p) => !p.data.draft);
  return sortByProjectOrder(projects as unknown as ProjectEntry[])
    .filter((p) => p.data.sources.includes(slug))
    .map((p) => ({
      title: p.data.title,
      href: withBase(`${shelfPrefix(lang)}projects/${slugOf(p.id)}/`),
    }));
}
