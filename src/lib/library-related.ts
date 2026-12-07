// Zettelkasten links for the shelf: for every book, the books it is actually
// related to — and the reason, so a reader can see *why* before opening either.
//
// The shelf had no lateral links at all: the 154 catalogue books are outside
// `lib/graph-data.ts` (it loads projects, posts, volta parts and glossary only),
// and the explorer's `source` records carry edges from a project's `sources: []`,
// which names two methodology notes, not the shelf. The only navigation across
// 154 books was «← →» in `order`. A note that links nowhere is not a note.
//
// What the data can honestly support, measured on the real shelf:
//   - author: 117 distinct authors, 25 of them write 2–4 books → 51 pairs. The
//     strongest reason, and the only one a page does not have to explain.
//   - themes: derived from the title + blurb by `lib/library-themes.ts`, 18 of
//     them, each on 6–28 % of the shelf. This is the content signal.
//   - section: 7 groups of 14–33 books. Too wide on its own (the `ai`-tag
//     failure of the programme board), so it only ever fills a gap.
//   - raw blurb text: TF-IDF cosine maxes at 0.175 across 11 781 pairs and 146 of
//     154 books have their best neighbour below 0.12, while the shared tokens it
//     names are stems («поощря», «служат»). Deliberately not a signal here — a
//     relation the page cannot say in words is a recommendation.
//
// Two themes shared is the bar, because one shared theme is usually a word two
// blurbs happen to use. The exception is a *rare* theme: one that sits on ≤15 %
// of the shelf names a subject, not a vocabulary (`strategy` on 11 % relates
// «Good Strategy Bad Strategy» to «Competitive Strategy»; `decision` on 25 %
// does not relate two books that merely both mention a decision).
//
// A pair appears in exactly one bucket, the strongest one (author → theme →
// section), so one relation is never printed twice under two pretenses.
import { themesOf } from './library-themes';
import type { LibrarySectionId } from './source';

/** The minimum a book has to expose to take part. `CatalogBook` satisfies it
 *  structurally once the blurb is added; the tests build it from plain objects. */
export interface LibraryBookLike {
  slug: string;
  title: string;
  author: string;
  section: LibrarySectionId;
  /** Shelf rank — the tie-break inside a bucket, and what makes the section
   *  fallback read as «рядом на полке» rather than as an arbitrary draw. */
  order: number;
  /** The note body. Only the theme matcher reads it. */
  blurb: string;
}

export interface RelatedBook {
  slug: string;
  /** Ranking score: shared themes first, their rarity second, the section last.
   *  Kept on the record for stable ordering and for the tests. */
  score: number;
  /** Shared theme ids, rarest first — the words the page prints. */
  sharedThemes: string[];
  sameAuthor: boolean;
  sameSection: boolean;
}

/** One book's neighbourhood, already split by reason: the board on the page has
 *  one column per bucket, and an empty bucket prints no column. */
export interface RelatedBundle {
  /** Other books by the same author, in shelf order. */
  author: RelatedBook[];
  /** Shared-theme neighbours, best first. */
  theme: RelatedBook[];
  /** Same section, used only to reach the floor — never a claim of similarity. */
  section: RelatedBook[];
}

/** Neighbours a book nominates from themes before symmetrisation. Three keeps the
 *  block a curation — the symmetric union then grows it (median 4, max 11 on the
 *  real shelf), and the page prints at most `RELATED_RENDER_MAX` of them. */
export const RELATED_K = 3;

/** Gap-filling floor: a "related" block with one link is not a neighbourhood.
 *  Every book reaches it from its own section at worst — the board then says
 *  «тот же раздел», which is true, instead of printing an empty section. */
export const RELATED_MIN = 3;

/** Both books share at least this many themes — the ordinary way a pair qualifies. */
export const MIN_SHARED_THEMES = 2;

/** A theme on more than this share of the shelf is vocabulary, not a subject, so
 *  it cannot carry a pair on its own. 15 % separates `strategy` (11 %) and
 *  `thinking` (13 %) from `decision` (25 %) and `psychology` (28 %). */
export const RARE_THEME_SHARE = 0.15;

/** Width of the section fallback: never a second listing of the shelf. */
const SECTION_FILL = 3;

/** Score component for a pair in the same section: it orders the neighbours
 *  inside one shared-theme count, it never creates a relation by itself. */
const W_SECTION = 0.5;

interface Indexed extends LibraryBookLike {
  themes: string[];
  /** Position in `order` — the tie-break that keeps output stable. */
  rank: number;
}

/** The same work listed twice is not a "related book": the shelf carries
 *  «The Heart of Enterprise» and its «(другое издание)», and printing one as a
 *  neighbour of the other reads as a bug, not as a link. Parentheticals are the
 *  import's own way of marking a second edition, so two titles that agree once
 *  those are stripped name one work. (A RU/EN pair of the same book is left
 *  alone: its titles are in two languages, and nothing here reads Cyrillic as
 *  English. The pair reads as a genuine relation — «есть и русское издание».) */
export function sameWork(a: LibraryBookLike, b: LibraryBookLike): boolean {
  const normalize = (title: string) =>
    title
      .toLowerCase()
      .replace(/\([^)]*\)|\[[^\]]*\]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  return a.author === b.author && normalize(a.title) === normalize(b.title);
}

function index(books: LibraryBookLike[]): Indexed[] {
  const ordered = [...books].sort((a, b) => a.order - b.order || a.slug.localeCompare(b.slug));
  return ordered.map((book, rank) => ({ ...book, themes: themesOf(book.title, book.blurb), rank }));
}

/** Inverse document frequency per theme: a theme on 9 books says far more about
 *  a pair than one on 43. */
export function themeIdf(indexed: { themes: string[] }[]): Map<string, number> {
  const df = new Map<string, number>();
  for (const book of indexed) for (const theme of book.themes) df.set(theme, (df.get(theme) ?? 0) + 1);
  const n = Math.max(1, indexed.length);
  const idf = new Map<string, number>();
  for (const [theme, count] of df) idf.set(theme, Math.log(1 + n / count));
  return idf;
}

interface Similarity {
  /** `shared + cosine` — always ≥ 1 for a qualified pair, so a two-theme pair
   *  outranks a one-theme pair no matter how rare that single theme is. */
  score: number;
  /** Shared theme ids, rarest first. */
  shared: string[];
  /** Why the pair qualified: two themes, or one theme that is rare. */
  qualified: boolean;
}

/** Cosine over IDF-weighted themes, plus the qualification rule. */
function similarity(a: Indexed, b: Indexed, idf: Map<string, number>, df: Map<string, number>, n: number): Similarity {
  const weight = (theme: string) => idf.get(theme) ?? 0;
  const shared = a.themes.filter((theme) => b.themes.includes(theme));
  if (shared.length === 0) return { score: 0, shared: [], qualified: false };

  const dot = shared.reduce((sum, theme) => sum + weight(theme) ** 2, 0);
  const norm = (themes: string[]) => Math.sqrt(themes.reduce((sum, theme) => sum + weight(theme) ** 2, 0));
  const cosine = norm(a.themes) && norm(b.themes) ? dot / (norm(a.themes) * norm(b.themes)) : 0;

  const rarest = Math.min(...shared.map((theme) => (df.get(theme) ?? 0) / n));
  const qualified = shared.length >= MIN_SHARED_THEMES || rarest <= RARE_THEME_SHARE;

  shared.sort((x, y) => weight(y) - weight(x) || x.localeCompare(y));
  return { score: shared.length + cosine, shared, qualified };
}

/**
 * Related books for the whole shelf, keyed by slug.
 *
 * Deterministic: candidates rank by `(-score, shelf order)`, and the only other
 * input is the shelf order itself, so two builds from the same notes are
 * byte-identical.
 */
export function relatedBooks(books: LibraryBookLike[], k: number = RELATED_K): Map<string, RelatedBundle> {
  const indexed = index(books);
  const bySlug = new Map(indexed.map((book) => [book.slug, book]));
  const idf = themeIdf(indexed);
  const df = new Map<string, number>();
  for (const book of indexed) for (const theme of book.themes) df.set(theme, (df.get(theme) ?? 0) + 1);
  const n = indexed.length;

  const relation = (from: Indexed, to: Indexed, score: number, sharedThemes: string[]): RelatedBook => ({
    slug: to.slug,
    score,
    sharedThemes,
    sameAuthor: from.author === to.author,
    sameSection: from.section === to.section,
  });

  const contentScore = (from: Indexed, to: Indexed, base: number) =>
    base + (from.section === to.section ? W_SECTION : 0);

  // One direction: each book nominates its best theme neighbours. A same-author
  // pair is skipped here — the author bucket owns it, so it is not printed twice.
  const nominated = new Map<string, Map<string, RelatedBook>>();
  for (const book of indexed) {
    const scored = new Map<string, RelatedBook>();
    for (const other of indexed) {
      if (other.slug === book.slug || other.author === book.author || sameWork(book, other)) continue;
      const { score, shared, qualified } = similarity(book, other, idf, df, n);
      if (!qualified) continue;
      scored.set(other.slug, relation(book, other, contentScore(book, other, score), shared));
    }
    nominated.set(
      book.slug,
      new Map(
        [...scored.entries()]
          .sort((x, y) => y[1].score - x[1].score || bySlug.get(x[0])!.rank - bySlug.get(y[0])!.rank)
          .slice(0, k),
      ),
    );
  }

  // Symmetrise the theme bucket: a link is a backlink. Shared themes and the
  // section flag are symmetric, so both sides read the same for the same pair.
  const author = new Map<string, RelatedBook[]>();
  const theme = new Map<string, RelatedBook[]>();
  for (const book of indexed) {
    author.set(
      book.slug,
      indexed
        .filter(
          (other) =>
            other.slug !== book.slug && other.author === book.author && !sameWork(book, other),
        )
        // Shelf order is the author bucket's own order (an author's books read as
        // a sequence); the shared themes are carried because they are true, and
        // they only break a tie between two books of the same author.
        .map((other) => {
          const shared = sharedThemesOf(book, other, idf);
          return relation(book, other, 2 + shared.length, shared);
        }),
    );
    theme.set(book.slug, [...nominated.get(book.slug)!.values()]);
  }

  for (const [from, list] of nominated) {
    for (const to of list.keys()) {
      const back = theme.get(to)!;
      if (back.some((item) => item.slug === from)) continue;
      const source = bySlug.get(from)!;
      const target = bySlug.get(to)!;
      const { score, shared } = similarity(target, source, idf, df, n);
      back.push(relation(target, source, contentScore(target, source, score), shared));
    }
  }

  for (const [slug, list] of theme) {
    const seen = new Set<string>();
    const unique = list.filter((item) => (seen.has(item.slug) ? false : seen.add(item.slug)));
    unique.sort((a, b) => b.score - a.score || bySlug.get(a.slug)!.rank - bySlug.get(b.slug)!.rank);
    theme.set(slug, unique);
  }

  // The floor: a book whose themes find nobody, or whose author is a shelf of
  // one, is topped up from its own section, nearest shelf neighbours first, so
  // the page can honestly print «тот же раздел» instead of an empty block.
  const section = new Map<string, RelatedBook[]>();
  for (const book of indexed) {
    const own = new Set([...author.get(book.slug)!.map((r) => r.slug), ...theme.get(book.slug)!.map((r) => r.slug)]);
    if (own.size >= RELATED_MIN) continue;
    section.set(
      book.slug,
      indexed
        .filter((other) => other.slug !== book.slug && other.section === book.section && !own.has(other.slug))
        .sort((a, b) => Math.abs(a.rank - book.rank) - Math.abs(b.rank - book.rank) || a.rank - b.rank)
        .slice(0, Math.max(SECTION_FILL, RELATED_MIN - own.size))
        .map((other) => relation(book, other, W_SECTION, [])),
    );
  }

  const result = new Map<string, RelatedBundle>();
  for (const book of indexed) {
    result.set(book.slug, {
      author: author.get(book.slug)!,
      theme: theme.get(book.slug)!,
      section: section.get(book.slug) ?? [],
    });
  }
  return result;
}

/** Shared theme ids of a pair, rarest first — used for the author bucket's score
 *  so the ordering inside it still prefers the closer book when an author has
 *  several. */
function sharedThemesOf(a: Indexed, b: Indexed, idf: Map<string, number>): string[] {
  return a.themes
    .filter((theme) => b.themes.includes(theme))
    .sort((x, y) => (idf.get(y) ?? 0) - (idf.get(x) ?? 0) || x.localeCompare(y));
}
