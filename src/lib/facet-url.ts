// URL state for the two client-side catalogue filters that share one toolbar
// shape: the glossary (`GlossaryFilter.astro`) and the writing list
// (`BlogFilter.astro`). Before this module each component wrote its own
// `history.replaceState` string, twice, with no decoder — so the state survived
// a click but not a reload of the *edited* URL, and a Cyrillic tag never
// restored at all: the browser reports `location.hash` percent-encoded
// (`#tag-%D0%BF…`), and the old `initial.slice(4)` compared that against the
// chip's decoded `dataset.tag` and found nothing.
//
// Two channels, on purpose:
//   - coarse facets (category, tag, letter) live in the **hash**, because they
//     are mutually exclusive and read like an anchor: `#guide`, `#tag-sql`,
//     `#letter-А`. A facet switch is a state change, not a new page, so it uses
//     `replaceState`, never `pushState`.
//   - free text lives in **`?q=`**, because a query string is the place for a
//     value that is not an anchor, and because `?q=` is what the site's search
//     page already reads.
//
// Pure string functions with no DOM, so `tests/lib/facet-url.test.ts` can hold
// both directions. The components own the validation against the chips that
// actually exist on the page; this module only carries values.
export interface FacetState {
  /** Active category key, or `'all'` when no category facet is set. */
  category: string;
  /** Active tag, or `null`. Mutually exclusive with `category`. */
  tag: string | null;
  /** Active alphabet letter, or `null`. Coarse like `category`: it clears it. */
  letter: string | null;
  /** Free-text query, already trimmed by the encoder. `''` when unset. */
  query: string;
}

/** The value every "no facet" reader compares against. */
export const ALL_CATEGORY = 'all';

const QUERY_PARAM = 'q';
const TAG_PREFIX = 'tag-';
const LETTER_PREFIX = 'letter-';

export const EMPTY_FACETS: FacetState = {
  category: ALL_CATEGORY,
  tag: null,
  letter: null,
  query: '',
};

/** `decodeURIComponent` that returns the input unchanged instead of throwing on
 *  a stray `%` — a hand-typed link must not take the whole toolbar down. */
function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function stripHash(hash: string): string {
  return hash.startsWith('#') ? hash.slice(1) : hash;
}

/** Read the coarse facets out of a hash. An unknown `#whatever` is treated as a
 *  category candidate — the caller decides whether that category exists, since
 *  only the page knows its taxonomy. */
function decodeHash(hash: string): Pick<FacetState, 'category' | 'tag' | 'letter'> {
  const raw = stripHash(hash).trim();
  if (!raw) return { category: ALL_CATEGORY, tag: null, letter: null };

  const value = safeDecode(raw);
  if (value.startsWith(TAG_PREFIX)) {
    const tag = value.slice(TAG_PREFIX.length);
    return tag
      ? { category: ALL_CATEGORY, tag, letter: null }
      : { category: ALL_CATEGORY, tag: null, letter: null };
  }
  if (value.startsWith(LETTER_PREFIX)) {
    const letter = value.slice(LETTER_PREFIX.length);
    return letter
      ? { category: ALL_CATEGORY, tag: null, letter }
      : { category: ALL_CATEGORY, tag: null, letter: null };
  }
  return { category: value, tag: null, letter: null };
}

/** Parse both channels into one state. Unknown query params are ignored and a
 *  missing `q` yields `''`, so an unrelated `?utm_source=` decodes to defaults. */
export function decodeFacets(search: string, hash: string): FacetState {
  const coarse = decodeHash(hash);
  const query = (new URLSearchParams(search).get(QUERY_PARAM) ?? '').trim();
  return { ...coarse, query };
}

/** Serialize the coarse facets into a hash: `''` for the default view, since an
 *  empty hash keeps `/glossary/` a clean link. Percent-encoded so a Cyrillic
 *  letter or tag round-trips through `location.hash` and back. */
export function encodeFacetHash(state: FacetState): string {
  if (state.tag) return `#${encodeURIComponent(TAG_PREFIX + state.tag)}`;
  if (state.letter) return `#${encodeURIComponent(LETTER_PREFIX + state.letter)}`;
  if (state.category && state.category !== ALL_CATEGORY) {
    return `#${encodeURIComponent(state.category)}`;
  }
  return '';
}

/** Serialize the query into `?q=`, merged into `existing` so unrelated params
 *  (attribution tags, `page`, whatever the page already carries) survive. An
 *  empty query deletes the param rather than writing `?q=`. */
export function encodeFacetSearch(state: FacetState, existing: string = ''): string {
  const params = new URLSearchParams(existing);
  const query = state.query.trim();
  if (query) params.set(QUERY_PARAM, query);
  else params.delete(QUERY_PARAM);
  const qs = params.toString();
  return qs ? `?${qs}` : '';
}

/** The whole href for a facet state — the one call a component needs after a
 *  click or a keystroke. `pathname` is passed in rather than read from
 *  `location` so this stays a pure function. */
export function facetHref(pathname: string, search: string, state: FacetState): string {
  return `${pathname}${encodeFacetSearch(state, search)}${encodeFacetHash(state)}`;
}

/** True when the state describes the unfiltered catalogue, i.e. every control
 *  should be in its default position. */
export function isDefaultFacets(state: FacetState): boolean {
  return (
    state.category === ALL_CATEGORY &&
    state.tag === null &&
    state.letter === null &&
    state.query.trim() === ''
  );
}
