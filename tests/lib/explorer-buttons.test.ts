import { describe, it, expect } from 'bun:test';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Explorer («Обозреватель») — every facet in the left rail is a Base UI Select
// button instead of a stack of tag rows. The island drives the hidden
// server-rendered facet rows; this binds the wiring that keeps that true.

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (rel: string) => readFileSync(join(ROOT, rel), 'utf8');

const FACETS = read('src/components/ExplorerFacets.astro');
const SELECTS = read('src/components/ExplorerSelects.tsx');
const CSS = read('src/styles/global.css');

// Every facet in the left rail (язык, тип, раздел, тема, тег, инструмент, год)
// stopped being stacks of tag rows: with JS each is one Base UI Select button
// that drives the same hidden facet rows (the explorer island still owns
// filtering, URL state and analytics). The rows stay in the server HTML for
// no-JS and only disappear once the island marks the panel ready, so a failed
// hydration never leaves the panel empty.
describe('explorer — facets as select buttons', () => {
  it('mounts the select island alongside the server-rendered facet rows', () => {
    expect(FACETS).toContain("import ExplorerSelects from './ExplorerSelects.tsx'");
    expect(FACETS).toContain('data-xp-facet-group={facet.key}');
    expect(FACETS).toContain('<ExplorerSelects groups={selectGroups} total={total} client:load />');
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

  it('lays the facet selects out as one horizontal bar above the results', () => {
    expect(CSS).toMatch(/\.xp-selects \{[\s\S]*?flex-direction: row;[\s\S]*?flex-wrap: wrap;/);
    expect(CSS).not.toMatch(/grid-template-columns: 260px minmax\(0, 1fr\)/);
    expect(CSS).not.toMatch(/\.xp-panel \{[\s\S]*?position: sticky;/);
  });
});
