import { describe, it, expect } from 'bun:test';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Explorer («Обозреватель») — results render as scannable rows with a visible
// kind badge and metadata line, not a 200-pill word cloud. The active record's
// relation block lives in a fixed side panel, so hover/focus cannot reflow the
// list under the pointer. The first screen exposes three primary facets and
// hides the rest behind «Ещё фильтры». Keep this file in step with the SSR
// island and its CSS: a regression here is a silent UX failure first.

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (rel: string) => readFileSync(join(ROOT, rel), 'utf8');

const APP = read('src/components/ExplorerApp.astro');
const FACETS = read('src/components/ExplorerFacets.astro');
const SELECTS = read('src/components/ExplorerSelects.tsx');
const CSS = read('src/styles/global.css');
const LIB = read('src/lib/explorer.ts');

describe('explorer — results as rows', () => {
  it('renders each result with title, visible kind badge and metadata', () => {
    expect(APP).toContain('class="xp-buttons"');
    expect(APP).toContain('class="xp-button"');
    expect(APP).toContain('class="xp-button-title"');
    expect(APP).toContain('class="xp-kind"');
    expect(APP).toContain('class="xp-meta"');
    expect(APP).toContain('title={rec.desc || undefined}');
    expect(APP).not.toContain('xp-rel-entry');
    expect(APP).not.toContain('appendRelation');
    expect(APP).toContain('class="xp-rel-panel"');
  });

  it('mirrors the same row markup in the client island', () => {
    expect(APP).toContain('el("li", "xp-entry")');
    expect(APP).toContain('el("a", "xp-button")');
    expect(APP).toContain('el("span", "xp-button-title")');
    expect(APP).toContain('el("span", "xp-kind")');
    expect(APP).toContain('el("span", "xp-meta")');
    expect(APP).toContain('anchor.title = rec.desc');
    expect(APP).toContain('closest<HTMLElement>(".xp-entry")');
    expect(APP).toContain('querySelectorAll<HTMLAnchorElement>(".xp-entry > .xp-button")');
  });

  it('styles the rows globally and keeps the relation panel out of the list', () => {
    expect(CSS).toMatch(/\.xp-buttons \{[\s\S]*?display: grid;/);
    expect(CSS).toMatch(/\.xp-button \{[\s\S]*?min-block-size: 2\.75rem;/);
    expect(CSS).toMatch(/\.xp-button-title \{[\s\S]*?text-overflow: ellipsis;/);
    expect(CSS).toMatch(/\.xp-kind \{[\s\S]*?color: var\(--text-accent\);/);
    expect(CSS).toMatch(/\.xp-meta \{[\s\S]*?color: var\(--text-muted\);/);
    expect(CSS).toContain('.xp-results-layout');
    expect(CSS).toContain('.xp-rel-panel');
    expect(CSS).not.toContain('.xp-rel-entry');
  });

  it('caps the rendered rows and exposes one matched/shown readout plus Show more', () => {
    expect(APP).toContain('const RESULT_CAP = 50;');
    expect(APP).toContain('id="xp-more"');
    expect(APP).toContain('limit += RESULT_CAP');
    expect(APP).toContain('syncCount(rows.length, shown.length, elapsed)');
    expect(APP).toContain('showing {shown} of {matched}');
    expect(APP).not.toContain('id="xp-cap"');
  });
});

describe('explorer — facets as select buttons', () => {
  it('mounts the select island alongside the server-rendered facet rows', () => {
    expect(FACETS).toContain("import ExplorerSelects from './ExplorerSelects.tsx'");
    expect(FACETS).toContain('data-xp-facet-group={facet.key}');
    expect(FACETS).toContain('moreLabel={moreLabel}');
    expect(FACETS).toContain('const selectGroups = facets.map');
    for (const label of ['Все разделы', 'Все темы', 'Все теги', 'Все инструменты', 'Все годы']) {
      expect(FACETS).toContain(label);
    }
  });

  it('bridges Base UI Select to the hidden facet rows, not a second filter model', () => {
    expect(SELECTS).toContain("import { Select } from '@base-ui/react/select'");
    expect(SELECTS).toContain('data-xp-facet=');
    expect(SELECTS).toContain('MutationObserver');
    expect(SELECTS).toContain('aria-pressed');
    expect(SELECTS).toContain('panel.dataset.xpSelectsReady');
    expect(SELECTS).toContain('xp-select-trigger');
    expect(SELECTS).toContain('FacetKey');
  });

  it('shows three primary facets and discloses the rest behind More filters', () => {
    expect(SELECTS).toContain("const PRIMARY_KEYS = ['locale', 'kind', 'topic'];");
    expect(SELECTS).toContain('xp-more');
    expect(SELECTS).toContain('xp-selects-more');
    expect(SELECTS).toContain('moreLabel');
    expect(CSS).toMatch(/\.xp-more-summary \{[\s\S]*?min-block-size: 2\.75rem;/);
    expect(CSS).toMatch(/\.xp-selects-more \{[\s\S]*?flex-wrap: wrap;/);
  });

  it('hides the tag stack only after the island is ready', () => {
    expect(CSS).toMatch(
      /\.xp-panel\[data-xp-selects-ready\] \.xp-facets \{\s*display: none;\s*\}/,
    );
    expect(CSS).toMatch(
      /\.xp-panel\[data-xp-selects-ready\] \.xp-selects \{\s*display: flex;\s*\}/,
    );
    expect(CSS).toMatch(/\.xp-select-trigger \{[\s\S]*?max-inline-size: 100%;/);
    expect(CSS).toMatch(/\.xp-facets \{\s*display: flex;/);
  });

  it('lays the facet selects out as one wrapping bar above the results', () => {
    expect(CSS).toMatch(/\.xp-selects \{[\s\S]*?flex-direction: row;[\s\S]*?flex-wrap: wrap;/);
    expect(CSS).not.toMatch(/grid-template-columns: 260px minmax\(0, 1fr\)/);
    expect(CSS).not.toMatch(/\.xp-panel \{[^}]*position: sticky;/);
  });

  it('counts facet options under the other active filters, not globally', () => {
    expect(LIB).toContain('export function contextualFacetCounts');
    expect(LIB).toContain('function clearFacet');
    expect(APP).toContain('contextualFacetCounts');
    expect(APP).toContain('xp-facet-counts');
    expect(SELECTS).toContain("scope.addEventListener('xp-facet-counts'");
  });

  it('does not count the page locale as an active filter on first load', () => {
    expect(LIB).toContain('activeFilterCount(');
    expect(LIB).toContain('state.q.trim() !== (defaults.q ?? "")');
    expect(APP).toContain('activeFilterCount(pageDefaults, pageDefaults)');
    expect(APP).toContain('resetEl.disabled = activeCount === 0');
  });
});
