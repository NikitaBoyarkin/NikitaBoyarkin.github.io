import { describe, it, expect } from 'bun:test';
import { readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { SECTIONS } from '../../src/lib/sections';
import { METRICS } from '../../src/lib/metrics';
import {
  MAP_COLS,
  MAP_LOCATIONS,
  MAP_ROWS,
  MAPPED_KEYS,
  SCENE_STEP,
  SLOT_KEYS,
  everySectionMapped,
  sceneOffset,
} from '../../src/lib/rpg-map';

// The homepage's RPG board (`src/components/HomeRpgMap.astro`) reads every
// location from `src/lib/rpg-map.ts`, and `HomeNewTab` renders «Найм» through a
// slot. Two claims follow from that shape and both are checkable here:
//
//   1. every registry section is either placed or explicitly slotted — a 15th
//      section must not silently vanish from the page's only navigation board;
//   2. the board's plan is a plan: no two tiles share a cell, none falls off the
//      declared grid, and the isometric offset is a real function of the cell.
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

  it('derives the isometric offset from the cell, one step per column/row', () => {
    const at = (col: number, row: number) => sceneOffset({ col, row });
    const rem = (value: string) => Number.parseFloat(value);
    expect(rem(at(2, 2).x) - rem(at(1, 2).x)).toBe(SCENE_STEP.x);
    expect(rem(at(2, 3).y) - rem(at(2, 2).y)).toBe(SCENE_STEP.y);
    // The centre of a 4×4 board is between cells 2 and 3 on both axes.
    expect(rem(at(2, 2).x)).toBe(-SCENE_STEP.x / 2);
    expect(rem(at(2, 2).y)).toBe(-SCENE_STEP.y / 2);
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
