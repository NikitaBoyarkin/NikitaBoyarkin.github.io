import { describe, it, expect } from 'bun:test';
import {
  ALL_CATEGORY,
  EMPTY_FACETS,
  decodeFacets,
  encodeFacetHash,
  encodeFacetSearch,
  facetHref,
  isDefaultFacets,
} from '../../src/lib/facet-url';

// Both catalogue toolbars (glossary, writing) restore their state from the URL.
// What fails when the claim stops being true:
//   - a shared link opens the unfiltered page (hash written raw, read decoded)
//   - a reload drops the search text (query never encoded)
//   - an attribution param disappears from the URL on the first chip click
//     (encoder rewrote the query string instead of merging into it)

describe('decodeFacets', () => {
  it('returns defaults for an empty location', () => {
    expect(decodeFacets('', '')).toEqual(EMPTY_FACETS);
    expect(decodeFacets('?utm_source=x', '')).toEqual(EMPTY_FACETS);
  });

  it('reads a category out of the hash', () => {
    expect(decodeFacets('', '#guide')).toEqual({ ...EMPTY_FACETS, category: 'guide' });
  });

  it('reads a tag, and decodes the percent-encoding the browser adds', () => {
    expect(decodeFacets('', '#tag-sql')).toEqual({ ...EMPTY_FACETS, tag: 'sql' });
    // `location.hash` for `#tag-продукт` is percent-encoded; the chip's
    // `dataset.tag` is not. Without the decode the two never match.
    const encoded = '#' + encodeURIComponent('tag-продукт');
    expect(decodeFacets('', encoded)).toEqual({ ...EMPTY_FACETS, tag: 'продукт' });
  });

  it('reads a letter facet', () => {
    const encoded = '#' + encodeURIComponent('letter-А');
    expect(decodeFacets('', encoded)).toEqual({ ...EMPTY_FACETS, letter: 'А' });
  });

  it('reads the free-text query from ?q=', () => {
    expect(decodeFacets('?q=retention', '')).toEqual({ ...EMPTY_FACETS, query: 'retention' });
    expect(decodeFacets('?page=2&q=a+b', '')).toEqual({ ...EMPTY_FACETS, query: 'a b' });
  });

  it('survives a malformed escape instead of throwing', () => {
    // `%` alone is not a valid escape; it comes back verbatim rather than
    // taking the toolbar down. It is then a category candidate the component
    // rejects, because no chip carries it.
    expect(decodeFacets('?q=%zz', '#%')).toEqual({
      ...EMPTY_FACETS,
      category: '%',
      query: '%zz',
    });
  });

  it('treats a prefix with no value as no facet', () => {
    expect(decodeFacets('', '#tag-')).toEqual(EMPTY_FACETS);
    expect(decodeFacets('', '#letter-')).toEqual(EMPTY_FACETS);
  });
});

describe('encodeFacetHash', () => {
  it('writes nothing for the default view', () => {
    expect(encodeFacetHash(EMPTY_FACETS)).toBe('');
  });

  it('writes a bare category, a prefixed tag, a prefixed letter', () => {
    expect(encodeFacetHash({ ...EMPTY_FACETS, category: 'guide' })).toBe('#guide');
    expect(encodeFacetHash({ ...EMPTY_FACETS, tag: 'sql' })).toBe('#tag-sql');
    expect(encodeFacetHash({ ...EMPTY_FACETS, letter: 'A' })).toBe('#letter-A');
  });

  it('round-trips a Cyrillic tag and letter through decode', () => {
    for (const state of [
      { ...EMPTY_FACETS, tag: 'продукт' },
      { ...EMPTY_FACETS, letter: 'А' },
    ]) {
      const hash = encodeFacetHash(state);
      // The prefix stays readable, the value is percent-encoded.
      expect(hash).toMatch(/^#(tag|letter)-%/);
      expect(decodeFacets('', hash)).toEqual({ ...state, query: '' });
    }
  });

  it('prefers the tag over a stale category, matching the exclusivity rule', () => {
    expect(encodeFacetHash({ category: 'guide', tag: 'sql', letter: null, query: '' })).toBe(
      '#tag-sql',
    );
  });
});

describe('encodeFacetSearch', () => {
  it('writes ?q= and drops it again when the query empties', () => {
    expect(encodeFacetSearch({ ...EMPTY_FACETS, query: 'retention' })).toBe('?q=retention');
    expect(encodeFacetSearch({ ...EMPTY_FACETS, query: '  ' })).toBe('');
  });

  it('merges into an existing query string instead of replacing it', () => {
    expect(encodeFacetSearch({ ...EMPTY_FACETS, query: 'sql' }, '?utm_source=x&page=2')).toBe(
      '?utm_source=x&page=2&q=sql',
    );
    expect(encodeFacetSearch(EMPTY_FACETS, '?utm_source=x')).toBe('?utm_source=x');
  });

  it('does not duplicate a q it is replacing', () => {
    expect(encodeFacetSearch({ ...EMPTY_FACETS, query: 'new' }, '?q=old')).toBe('?q=new');
  });
});

describe('facetHref', () => {
  it('composes pathname, merged search and hash', () => {
    expect(
      facetHref('/glossary/', '?utm_source=x', { ...EMPTY_FACETS, tag: 'sql', query: 'окно' }),
    ).toBe('/glossary/?utm_source=x&q=%D0%BE%D0%BA%D0%BD%D0%BE#tag-sql');
  });

  it('returns the clean pathname for the default state', () => {
    expect(facetHref('/en/writing/', '', EMPTY_FACETS)).toBe('/en/writing/');
  });
});

describe('isDefaultFacets', () => {
  it('is true only when every axis is unset', () => {
    expect(isDefaultFacets(EMPTY_FACETS)).toBe(true);
    expect(isDefaultFacets({ ...EMPTY_FACETS, query: 'x' })).toBe(false);
    expect(isDefaultFacets({ ...EMPTY_FACETS, letter: 'А' })).toBe(false);
    expect(isDefaultFacets({ ...EMPTY_FACETS, tag: 't' })).toBe(false);
    expect(isDefaultFacets({ ...EMPTY_FACETS, category: 'guide' })).toBe(false);
  });
});
