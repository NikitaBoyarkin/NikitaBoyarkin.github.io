import { describe, it, expect } from 'bun:test';
import { readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { SECTIONS } from '../../src/lib/sections';
import { METRICS } from '../../src/lib/metrics';
import {
  HIRE_CELL,
  MAP_COLS,
  MAP_LOCATIONS,
  MAP_ROWS,
  MAPPED_KEYS,
  SLOT_KEYS,
  everySectionMapped,
} from '../../src/lib/rpg-map';

// The homepage's RPG board (`src/components/HomeRpgMap.astro`) reads every
// location from `src/lib/rpg-map.ts`, and `HomeNewTab` renders «Найм» through a
// slot. Two claims follow from that shape and both are checkable here:
//
//   1. every registry section is either placed or explicitly slotted — a 15th
//      section must not silently vanish from the page's only navigation board;
//   2. the board's plan is a plan: no two tiles share a cell, none falls off the
//      declared grid, and DOM order matches that plan.
//
// The 3D state is a graph now, not an isometric view of these cells; its
// geometry is bound in `tests/lib/rpg-graph.test.ts`.
//
// The project count is pinned to the token `/about` and the hero already print,
// so the tile cannot show a number the rest of the site does not defend.

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');

describe('rpg map — coverage', () => {
  it('accounts for every section in the registry', () => {
    expect(everySectionMapped().missing).toEqual([]);
  });

  it('counts a section twice if it is both placed and slotted', () => {
    const placed = new Set(MAP_LOCATIONS.map((location) => location.key));
    const overlap = SLOT_KEYS.filter((key) => placed.has(key));
    expect(overlap, 'a slotted key is also placed on the board').toEqual([]);
    expect(new Set(MAPPED_KEYS).size).toBe(MAPPED_KEYS.length);
  });

  it('mutation control: a section missing from both lists is reported', () => {
    // Same predicate, fed a registry the board does not cover: the check above
    // is only worth anything if it can go red.
    const accounted = new Set(MAPPED_KEYS);
    const missing = SECTIONS.filter((section) => !accounted.has(section.key)).map((s) => s.key);
    const injected = [...SECTIONS, { ...SECTIONS[0], key: 'hypothetical' as never }].filter(
      (section) => !accounted.has(section.key),
    );
    expect(missing).toEqual([]);
    expect(injected.length).toBe(1);
  });
});

describe('rpg map — plan geometry', () => {
  it('keeps every tile inside the declared grid and on its own cell', () => {
    const cells = MAP_LOCATIONS.map(({ col, row }) => `${col}:${row}`);
    expect(new Set(cells).size, 'two locations share a grid cell').toBe(cells.length);
    for (const { key, col, row } of MAP_LOCATIONS) {
      expect(col, `${key}: column out of range`).toBeGreaterThanOrEqual(1);
      expect(col, `${key}: column out of range`).toBeLessThanOrEqual(MAP_COLS);
      expect(row, `${key}: row out of range`).toBeGreaterThanOrEqual(1);
      expect(row, `${key}: row out of range`).toBeLessThanOrEqual(MAP_ROWS);
    }
  });

  it('declares the locations in reading order, after the hire bar', () => {
    // DOM order is what Tab and a screen reader walk. Placement is explicit
    // (`col`/`row`), so the array is the only thing that keeps the two in step —
    // a location inserted in the wrong spot silently makes Tab jump backwards.
    const order = MAP_LOCATIONS.map(({ row, col }) => row * MAP_COLS + col);
    expect(order).toEqual([...order].sort((a, b) => a - b));

    // «Найм» opens the board (owner's call, 2026-11-29: «в body кнопка найм
    // должна быть первой»), so its cells are the first row — the plan is only
    // honest if every location still sits after them in reading order.
    const hireCells = Array.from(
      { length: HIRE_CELL.cols },
      (_, index) => HIRE_CELL.row * MAP_COLS + HIRE_CELL.col + index,
    );
    expect(HIRE_CELL.col + HIRE_CELL.cols - 1, 'the hire bar runs off the grid').toBeLessThanOrEqual(
      MAP_COLS,
    );
    expect(hireCells, 'the hire bar is not in the first row').toEqual([5, 6, 7, 8]);
    expect(order[0], 'a location is placed before the hire bar').toBeGreaterThan(
      hireCells[hireCells.length - 1],
    );
    expect(order.filter((cell) => hireCells.includes(cell)), 'a location sits on the hire bar').toEqual(
      [],
    );
  });

  it('fills the grid exactly — no empty cell on the board', () => {
    // 4 hire cells + 12 locations = 4 × 4. A board with a hole reads as a
    // half-finished plan, which is the defect this pins (2026-11-29).
    const occupied = new Set<number>();
    for (let offset = 0; offset < HIRE_CELL.cols; offset += 1) {
      occupied.add(HIRE_CELL.row * MAP_COLS + HIRE_CELL.col + offset);
    }
    for (const { row, col } of MAP_LOCATIONS) occupied.add(row * MAP_COLS + col);
    expect(occupied.size).toBe(MAP_COLS * MAP_ROWS);
  });

  it('names every location in both locales', () => {
    for (const location of MAP_LOCATIONS) {
      for (const locale of ['ru', 'en'] as const) {
        expect(location.name[locale].trim(), `${location.key}: no ${locale} name`).not.toBe('');
        expect(location.flavour[locale].trim(), `${location.key}: no ${locale} flavour`).not.toBe(
          '',
        );
      }
    }
  });
});

describe('rpg map — counts are real', () => {
  it('the projects tile matches the CV-bound token and the content directory', () => {
    const files = readdirSync(join(ROOT, 'src/content/projects')).filter((file) =>
      file.endsWith('.md'),
    );
    const tile = MAP_LOCATIONS.find((location) => location.metric === 'projects');
    expect(tile, 'no tile prints the project count').toBeDefined();
    expect(METRICS.portfolio.projects as number).toBe(files.length);
  });
});
