// Russian plural forms, in a module with no data and no `astro:` imports.
//
// Two consumers need the same rule and neither may drag the other's weight in:
// the catalogue page renders «24 книги» on the server, and its client filter
// rewrites that line after every keystroke. The filter must not import
// `library-catalog.ts`, because that module carries all 154 rows plus their
// covers — a plural helper is not worth 40 KB of bundle.
//
// The artifact got this right; the rule is worth restating because it is the
// one place where `<n> книг` looks correct in a code review and reads wrong to a
// Russian speaker: 1 книга, 2–4 книги, 5–20 книг, and the teens (11–14) take
// «книг» even though they end in 1–4.
export type RuPluralForms = 'книга' | 'книги' | 'книг';

export function pluralRu(n: number): RuPluralForms {
  const abs = Math.abs(n);
  const lastTwo = abs % 100;
  if (lastTwo >= 11 && lastTwo <= 14) return 'книг';
  const last = abs % 10;
  if (last === 1) return 'книга';
  if (last >= 2 && last <= 4) return 'книги';
  return 'книг';
}

/** «24 книги» / «24 books» — the count line under a section heading. */
export function countLabel(n: number, lang: 'ru' | 'en'): string {
  return lang === 'en' ? `${n} ${n === 1 ? 'book' : 'books'}` : `${n} ${pluralRu(n)}`;
}
