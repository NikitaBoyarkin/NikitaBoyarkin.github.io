import { describe, it, expect } from 'bun:test';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// The two catalogue toolbars restore their state from the URL. `facet-url.test.ts`
// holds the encoder; this file holds the wiring — the part that breaks silently
// when a handler is added and nobody remembers the URL.
//
// What fails when the claim stops being true:
//   - a new chip handler calls `applyFilter()` only, and the facet it sets is
//     not shareable
//   - a component goes back to parsing `location.hash` itself, and the
//     percent-encoded Cyrillic tag stops matching its chip again
//   - the load-time restore runs before the chips exist, and restores nothing

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (rel: string) => readFileSync(join(ROOT, rel), 'utf8');

const GLOSSARY = read('src/components/GlossaryFilter.astro');
const BLOG = read('src/components/BlogFilter.astro');

for (const [name, source, minWrites] of [
  // The glossary still has two axes (category + alphabet) beside the query, so
  // it writes the URL from three handlers. The blog has one axis — the typed
  // query — because sections became routes and the tag select retired (2027-01);
  // its two writers are the input handler and the Escape reset.
  ['glossary', GLOSSARY, 3],
  ['writing', BLOG, 2],
] as const) {
  describe(`${name} filters — URL state`, () => {
    it('reads and writes through the shared module, not its own parser', () => {
      expect(source).toMatch(/from '\.\.\/lib\/facet-url'/);
      expect(source).toMatch(/facetHref\(location\.pathname, location\.search,/);
      // The pre-fix decoder: slice the hash and compare it to a decoded chip.
      expect(source).not.toMatch(/initial\.slice\(4\)/);
    });

    it('mirrors every facet change, and only once per change', () => {
      // One shared writer instead of a copy per handler.
      expect(source.match(/function syncUrl\(\)/g)).toHaveLength(1);
      expect(source.match(/\bsyncUrl\(\);/g)!.length).toBeGreaterThanOrEqual(minWrites);
    });

    it('restores on load and on a foreign hash change', () => {
      expect(source).toMatch(/function restoreFromUrl\(\)/);
      expect(source).toMatch(/restoreFromUrl\(\);\s*\n\s*window\.addEventListener\('hashchange'/);
      // A heading anchor must not be read as a facet.
      expect(source).toMatch(/const isFacet =/);
    });

    it('clears through the same predicates it restores with', () => {
      expect(source).toMatch(/isDefaultFacets\(currentFacets\(\)\)/);
    });
  });
}

describe('glossary filters — the letter axis the blog does not have', () => {
  it('carries the search text and the letter into the URL', () => {
    // `?q=` for the typed term, `#letter-…` for the strip.
    expect(GLOSSARY).toMatch(/query: activeQuery/);
    expect(GLOSSARY).toMatch(/letter: activeLetter/);
    expect(GLOSSARY).toMatch(/searchInput\.value = activeQuery/);
  });

  it('gives the blog one axis — the typed query — and no taxonomy selects', () => {
    // Sections became routes (`/writing/section/<id>/`) and the section picker
    // navigates, so the toolbar keeps only the search field; the tag select
    // retired with it (2027-01) — tags are still searchable text.
    expect(BLOG).toMatch(/return \{ category: ALL_CATEGORY, tag: null, letter: null, query: activeQuery \};/);
    expect(BLOG).toMatch(/data-search-input/);
    expect(BLOG).toMatch(/type="search"/);
    expect(BLOG).not.toMatch(/data-category-select/);
    expect(BLOG).not.toMatch(/data-tag-select/);
    expect(BLOG).not.toMatch(/data-filter=/);
    expect(BLOG).not.toMatch(/letter: activeLetter/);
    // The picker arrives from the page through a slot: this component does not
    // own the section registry.
    expect(BLOG).toMatch(/<slot \/>/);
  });
});
