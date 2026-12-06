// Catalogue search, kept free of the catalogue itself.
//
// The client filter runs on every keystroke over 154 cards and must not pull the
// data module (which inlines every row and cover path) into the page bundle, so
// the matching rules live here and take the rows as an argument. The server uses
// the same functions, which is what keeps the no-JS view and the filtered view
// agreeing on which books match.
//
// `fold` exists because the artifact matched raw `toLowerCase()`: a reader typing
// «черный» on a phone-keyboard got nothing for «Чёрный лебедь». Both sides lose
// `ё` and collapse whitespace now.
export interface MatchableBook {
  title: string;
  author: string;
  section: string;
}

export function fold(value: string): string {
  return value.toLowerCase().replace(/ё/g, 'е').replace(/\s+/g, ' ').trim();
}

/** Every whitespace-separated token must hit, so «голдратт цель» finds a Ø
 *  Golratt title but «цель голдратт» finds it too — order is not a promise. A
 *  single token is the ordinary case. */
export function matches(book: MatchableBook, query: string): boolean {
  const q = fold(query);
  if (!q) return true;
  const haystack = fold(`${book.title} ${book.author}`);
  return q.split(' ').every((token) => haystack.includes(token));
}

export interface CatalogFilter {
  /** Section id, or `'all'`. */
  section: string;
  query: string;
}

export function filterBooks<T extends MatchableBook>(books: T[], { section, query }: CatalogFilter): T[] {
  return books.filter((book) => (section === 'all' || book.section === section) && matches(book, query));
}
