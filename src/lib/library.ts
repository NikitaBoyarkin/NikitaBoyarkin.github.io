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
import type { SourceKind, SourceStatus } from './source';
import { slugOf } from './slug';

export { slugOf };

export type Lang = 'ru' | 'en';

/** Both collections share `bookSchema`, so the entry shapes are identical and
 *  the only difference is the `collection` literal. */
export type SourceEntry = CollectionEntry<'library'>;

/** The source's own page, inside the reader's locale. */
export function sourceHref(lang: Lang, id: string): string {
  return withBase(`${lang === 'en' ? 'en/' : ''}library/${slugOf(id)}/`);
}

/** The shelf index for a locale. */
export function shelfHref(lang: Lang): string {
  return withBase(lang === 'en' ? 'en/library/' : 'library/');
}

export const KIND_LABELS: Record<Lang, Record<SourceKind, string>> = {
  ru: { book: 'Книга', course: 'Курс', paper: 'Статья', talk: 'Доклад' },
  en: { book: 'Book', course: 'Course', paper: 'Paper', talk: 'Talk' },
};

export const STATUS_LABELS: Record<Lang, Record<SourceStatus, string>> = {
  ru: { reading: 'Читаю', reference: 'Справочник', done: 'Прочитано', shelf: 'На полке' },
  en: { reading: 'Reading', reference: 'Reference', done: 'Read', shelf: 'On the shelf' },
};

export async function loadSources(lang: Lang): Promise<SourceEntry[]> {
  const shelf =
    lang === 'en'
      ? await getCollection('library-en', (s) => !s.data.draft)
      : await getCollection('library', (s) => !s.data.draft);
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

/** The shelf as the homepage cell shows it: the first few, in shelf order. */
export async function loadFeaturedSources(lang: Lang, limit = 3): Promise<SourceEntry[]> {
  return (await loadSources(lang)).slice(0, limit);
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
  const projects =
    lang === 'en'
      ? await getCollection('projects-en', (p) => !p.data.draft)
      : await getCollection('projects', (p) => !p.data.draft);
  return sortByProjectOrder(projects as unknown as ProjectEntry[])
    .filter((p) => p.data.sources.includes(slug))
    .map((p) => ({
      title: p.data.title,
      href: withBase(`${lang === 'en' ? 'en/' : ''}projects/${slugOf(p.id)}/`),
    }));
}
