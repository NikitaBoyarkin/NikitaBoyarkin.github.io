import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import path from 'node:path';

import { centeredX, measure } from '../../scripts/lib/pixel-font.mjs';

/**
 * Binds the centering contract the five OG generators now share.
 *
 * The pixel banners have no DOM to inspect and no live text element: a line's
 * position is the x passed to T()/drawParts(), so a left-aligned regression is
 * invisible to `og-images.test.ts` (it only checks that files exist). Two
 * layers here:
 *
 *   1. centeredX() itself — the midpoint of the line as drawText paints it must
 *      be the canvas midpoint, to within the cell the grid can cost;
 *   2. the generators — each must import the helper, centre the NB hexagon on
 *      the canvas, and no longer carry the old left-column anchors.
 */

const ROOT = path.resolve(import.meta.dir, '../..');

/** Advance rule of glyphRects: gap is paid on every non-space glyph, last too. */
function drawnWidth(text: string, size: number, gap: number, block = 5): number {
  const nonSpace = [...text].filter((ch) => ch !== ' ' && ch !== '\u00a0').length;
  return (measure(text) + gap * nonSpace) * size * block;
}

describe('centeredX', () => {
  it('places the midpoint of a bitmap line on the canvas centre', () => {
    const lines: ReadonlyArray<readonly [string, number, number]> = [
      ['NIKITABOYARKIN.GITHUB.IO', 1, 1],
      ['Nikita Boyarkin', 2, 0],
      ['ГРАФ КОНТЕНТА', 1, 1],
      ['ЙОД ЁЛКА', 1, 1], // composed glyphs advance by their base width
      ['РЫНКА', 1, 0], // the wide-glyph case from the font's own comment
    ];
    for (const [text, size, gap] of lines) {
      const x = centeredX(text, { size, gap, block: 5 });
      const midpoint = x + drawnWidth(text, size, gap) / 2;
      expect(Math.abs(midpoint - 600)).toBeLessThanOrEqual(2.5);
    }
  });

  it('snaps the start to a whole cell and refuses an overlong line', () => {
    expect(centeredX('NB', { block: 5 }) % 5).toBe(0);
    expect(() => centeredX('x'.repeat(300), { block: 5 })).toThrow(/wider than/);
  });
});

describe('OG generators use the shared centering', () => {
  const leftAnchors: ReadonlyArray<readonly [string, readonly string[]]> = [
    ['generate-og.mjs', ['cx: 113.5', 'T(upper, 186', 'T(SITE_URL, PANEL.x', 'T(line, TITLE.x']],
    ['generate-home-og.mjs', ['cx: 113.5', 'T(NAME, 186', 'T(SITE_URL, 56']],
    ['generate-graph-og.mjs', ['cx: 113.5', 'T(NAME, 186', 'T(SITE_URL, 56']],
    ['generate-section-og.mjs', ['cx: 113.5', 'T(label, 186', 'T(SITE_URL, PANEL.x']],
    ['generate-community-og.mjs', ['cx: 113.5', 'RIGHT_EDGE', 'T(LABEL, 186', 'TITLE.x']],
  ];

  it('imports centeredX, centres the hexagon, and drops the old anchors', () => {
    for (const [file, forbidden] of leftAnchors) {
      const src = readFileSync(path.join(ROOT, 'scripts', file), 'utf8');
      expect({ file, hasHelper: src.includes('centeredX') }).toEqual({ file, hasHelper: true });
      expect(src).toMatch(/cx: 600/);
      for (const needle of forbidden) {
        expect({ file, needle, found: src.includes(needle) }).toEqual({
          file,
          needle,
          found: false,
        });
      }
    }
  });
});
