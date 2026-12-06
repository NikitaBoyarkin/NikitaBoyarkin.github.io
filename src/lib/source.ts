/**
 * The shelf vocabulary. It lives here — in a module with no imports — because two
 * consumers must agree on it: the Zod schema in `src/content.config.ts` (which may
 * not import anything that pulls in `astro:content`, hence the separate file) and
 * the loader in `src/lib/library.ts`. One copy, so the closed sets cannot drift.
 *
 * `kind` answers "what is this?" and `status` answers "what is it to me?". They
 * replaced a single free-text `tag`, which was neither: it drifted between
 * "Читаю сейчас" / "Сейчас читаю" / "Reading" with nothing to catch the split.
 */
export const SOURCE_KINDS = ['book', 'course', 'paper', 'talk'] as const;
/**
 * `shelf` is the catalogue's status: the book is owned and listed, and nothing
 * is claimed about whether it has been read. It exists because 154 covers on
 * `/library/` come from a list, not from a reading log — `done` for all of them
 * would be a claim the data cannot support. The four values still form one
 * vocabulary, so a catalogue entry and a shelf note answer the same question in
 * the same words.
 */
export const SOURCE_STATUSES = ['reading', 'reference', 'done', 'shelf'] as const;

export type SourceKind = (typeof SOURCE_KINDS)[number];
export type SourceStatus = (typeof SOURCE_STATUSES)[number];

/**
 * The catalogue's sections, in the order the artifact lists them. Closed and
 * declared here — not read from `library-sections.json` — because the Zod schema
 * in `src/content.config.ts` has to reject a typo'd `section:` at build time,
 * and that schema may not import a JSON file that the page also renders.
 * `library-sections.json` carries the display titles; this carries the contract.
 */
export const LIBRARY_SECTION_IDS = [
  'base',
  'agile',
  'mind',
  'strategy',
  'culture',
  'change',
  'meta',
] as const;

export type LibrarySectionId = (typeof LIBRARY_SECTION_IDS)[number];

/**
 * Kinds whose tile is useless without a link to the thing itself: a paper or a
 * talk is not something a reader can go and find by title alone. A book already
 * has an author and a publisher, so `url` stays optional there.
 */
export const KINDS_NEEDING_URL: readonly SourceKind[] = ['paper', 'talk'];
