import { describe, it, expect } from 'bun:test';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { moveInGrid, rowsFromLayout } from '../../src/lib/project-board-nav';
import { shortcutRows } from '../../src/lib/shortcuts';

// The board is a grid on screen and a list in the DOM, so "down" cannot be
// `index + 1`. What fails when this stops being true:
//   - ArrowDown walks sideways on a wide screen (index+1), or jumps to the next
//     row's first card instead of staying in the column
//   - a ragged last row throws focus off the end of the grid
//   - the `?` dialog advertises a key nothing binds

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (rel: string) => readFileSync(join(ROOT, rel), 'utf8');

// 3 + 3 + 1 cards: the shape of a three-column board whose last row is ragged.
const GRID = [
  [0, 1, 2],
  [3, 4, 5],
  [6],
];

describe('moveInGrid', () => {
  it('walks a row horizontally and clamps at its ends', () => {
    expect(moveInGrid(GRID, 1, 'ArrowRight')).toBe(2);
    expect(moveInGrid(GRID, 2, 'ArrowRight')).toBe(2);
    expect(moveInGrid(GRID, 0, 'ArrowLeft')).toBe(0);
  });

  it('keeps the column when moving vertically', () => {
    expect(moveInGrid(GRID, 1, 'ArrowDown')).toBe(4);
    expect(moveInGrid(GRID, 4, 'ArrowUp')).toBe(1);
  });

  it('falls back to the last card of a shorter row', () => {
    // Column 2 has no card in the ragged row, so Down lands on the one it has.
    expect(moveInGrid(GRID, 5, 'ArrowDown')).toBe(6);
  });

  it('stays put at the top and bottom edges', () => {
    expect(moveInGrid(GRID, 0, 'ArrowUp')).toBe(0);
    expect(moveInGrid(GRID, 6, 'ArrowDown')).toBe(6);
  });

  it('ignores keys it does not own, and an index outside the grid', () => {
    expect(moveInGrid(GRID, 1, 'Enter')).toBe(1);
    expect(moveInGrid(GRID, 99, 'ArrowRight')).toBe(99);
    expect(moveInGrid([], 0, 'ArrowDown')).toBe(0);
  });

  it('handles a single-column board as a straight list', () => {
    const column = [[0], [1], [2]];
    expect(moveInGrid(column, 0, 'ArrowDown')).toBe(1);
    expect(moveInGrid(column, 1, 'ArrowRight')).toBe(1);
  });
});

describe('rowsFromLayout', () => {
  // `offsetTop` is the only thing the function reads, so a stub carrying that
  // one property is the whole fixture — happy-dom reports `offsetTop` as 0 for
  // every element it never laid out, which would prove nothing here.
  // ponytail: plain stubs | when: the function starts reading computed style.
  const layout = (tops: number[]) =>
    rowsFromLayout(tops.map((offsetTop) => ({ offsetTop }) as unknown as HTMLElement));

  it('groups by the laid-out offset, not by card index', () => {
    // 2 + 3: index arithmetic (`Math.floor(i / 3)`) would answer [0,1,2]/[3,4]
    // — a different grid, so this is the case that keeps the geometry honest.
    expect(layout([0, 0, 100, 100, 100])).toEqual([
      [0, 1],
      [2, 3, 4],
    ]);
  });

  it('keeps a three-column board with a ragged last row as 3 + 2', () => {
    expect(layout([0, 0, 0, 100, 100])).toEqual([
      [0, 1, 2],
      [3, 4],
    ]);
  });

  it('treats a subpixel offset drift as the same row', () => {
    expect(layout([0, 0.5, 0])).toEqual([[0, 1, 2]]);
  });

  it('opens a new row on a real gap', () => {
    expect(layout([0, 200, 200])).toEqual([[0], [1, 2]]);
  });
});

describe('board wiring', () => {
  it('binds arrows per board, not document-wide', () => {
    const board = read('src/components/ProjectBoard.astro');
    expect(board).toMatch(/import \{ initBoardNav \} from '\.\.\/lib\/project-board-nav'/);
    // Inside the per-board loop, next to the root it scopes to.
    expect(board).toMatch(/const root: HTMLElement = board;[\s\S]{0,400}?initBoardNav\(root\);/);
  });

  it('skips cards the active filter has hidden', () => {
    const nav = read('src/lib/project-board-nav.ts');
    expect(nav).toMatch(/!card\.closest\('\[hidden\]'\) && !card\.closest\('\.is-hidden'\)/);
  });

  it('leaves arrows alone on a secondary link and never re-fires a handled key', () => {
    const nav = read('src/lib/project-board-nav.ts');
    expect(nav).toMatch(/if \(event\.defaultPrevented\) return;/);
    expect(nav).toMatch(/if \(viewLink && active !== viewLink\) return;/);
  });
});

describe('? dialog', () => {
  it('lists only keys the site binds', () => {
    const ru = shortcutRows('ru').map((row) => row.keys);
    expect(ru).toContain('?');
    expect(ru).toContain('/');
    // No invented `g` sequences: the header rail already reaches every section.
    expect(ru.some((keys) => keys.startsWith('g'))).toBe(false);
  });

  it('ships the opened-pages rail as production chrome, hidden until toggled', () => {
    const tabs =
      read('src/components/SiteTabs.astro') +
      read('src/components/SiteTabsRuntime.astro') +
      read('src/components/SiteTabsStyles.astro');
    const base = read('src/layouts/Base.astro');
    // Not gated by import.meta.env.DEV any more: the rail renders on every
    // built page and its visibility is the reader's localStorage preference.
    expect(tabs).not.toMatch(/import\.meta\.env\.DEV/);
    expect(tabs).toMatch(/<script is:inline>/);
    expect(tabs).toMatch(/<style is:inline>/);
    expect(tabs).toContain('site-tabs-ui');
    expect(base).toMatch(/id="tabs-toggle"/);
    expect(base).toContain('site-tabs-ui');
    // The help sheet advertises the tab keys now that they ship in prod.
    expect(shortcutRows('ru').map((row) => row.keys)).toContain('⌥⌘W');
    expect(shortcutRows('en').map((row) => row.keys)).toContain('⌥⌘← / ⌥⌘→');
  });

  it('binds Zed-style tab navigation and lists it in the help sheet', () => {
    const tabs = read('src/components/SiteTabsRuntime.astro');
    // Prev/next in rail order, Zed's Ctrl+Tab switcher, and the close-others
    // chord with its guard that keeps ⌘W alone when there is one tab.
    expect(tabs).toMatch(/event\.key === 'ArrowLeft' \|\| event\.key === 'ArrowRight'/);
    expect(tabs).toMatch(/event\.ctrlKey && !event\.altKey && !event\.metaKey && event\.key === 'Tab'/);
    expect(tabs).toMatch(/event\.key === 'Control' && !switcher\.hidden\) confirmSwitcher\(\)/);
    expect(tabs).toMatch(/const mod = event\.metaKey \|\| event\.ctrlKey;\s*if \(!mod \|\| !event\.altKey\) return;/);
    expect(tabs).toMatch(/if \(tabs\.length < 2\) return;/);
    for (const lang of ['ru', 'en', 'fr'] as const) {
      const keys = shortcutRows(lang).map((row) => row.keys);
      expect(keys).toContain('⌥⌘← / ⌥⌘→');
      expect(keys).toContain('⌃⇥');
      expect(keys).toContain('⌥⌘W');
      expect(keys).toContain('⌥⌘S');
      expect(keys).toContain('⌥⌘T');
    }
  });

  it('mounts once in the layout, from the shared module', () => {
    const base = read('src/layouts/Base.astro');
    expect(base).toMatch(/<ShortcutHelp lang=\{lang\} \/>/);
    const component = read('src/components/ShortcutHelp.astro');
    expect(component).toMatch(/initShortcuts\(\)/);
    expect(component).toMatch(/<dialog id="shortcut-help"/);
  });

  it('gives the sheet a visible trigger in the header, wired to it', () => {
    // Key-only would leave the list unreachable by touch or a screen reader.
    const base = read('src/layouts/Base.astro');
    expect(base).toMatch(/data-shortcut-open/);
    const shortcuts = read('src/lib/shortcuts.ts');
    expect(shortcuts).toMatch(/querySelectorAll\('\[data-shortcut-open\]'\)/);
    expect(shortcuts).toMatch(/dialog\.showModal\(\);/);
  });

  it('lets an open modal own Escape instead of closing the drawer under it', () => {
    const base = read('src/layouts/Base.astro');
    expect(base).toMatch(/!document\.querySelector\('dialog\[open\]'\)\) setOpen\(false\);/);
  });

  it('does not steal a keystroke typed into a field', () => {
    const shortcuts = read('src/lib/shortcuts.ts');
    expect(shortcuts).toMatch(/isTyping\(event\.target\)/);
  });

  it('does not open a second modal on top of the talk card', () => {
    const shortcuts = read('src/lib/shortcuts.ts');
    expect(shortcuts).toMatch(/if \(doc\.querySelector\('dialog\[open\]'\)\) return;/);
  });

  it('closes on a click outside the dialog box, never on its own padding', () => {
    const shortcuts = read('src/lib/shortcuts.ts');
    expect(shortcuts).toMatch(/event\.target !== dialog \|\| event\.detail === 0/);
    expect(shortcuts).toMatch(/getBoundingClientRect\(\)/);
  });
});
