// Quantise every stroke glyph in `src/lib/icons.ts` onto a whole-cell pixel grid
// and write `src/lib/icons-pixel.ts` — the cyberpunk theme's glyph family.
//
// Why this is generated rather than hand-drawn: the pixel set is not a second
// drawing. It is the SAME drawing sampled onto a 16×16 grid, so `GLYPH` in
// `src/lib/icons.ts` stays the one source of truth — change a path there, run
// `bun run icons:pixel`, and the two families cannot drift apart.
//
// Geometry. The site's `<svg>` scaffolds all carry `viewBox="0 0 24 24"`, so the
// grid has to divide 24: 16 cells × 1.5 units each. Every emitted coordinate is a
// whole cell, and each row of set cells becomes one horizontal butt-capped run at
// the row's centre line, drawn at `stroke-width: 1` and scaled 1.5× by the
// wrapper in `src/lib/icons.ts`. Adjacent rows butt together, so a vertical run
// reads as one solid column. The upshot is that a 1.5-unit pixel is the smallest
// mark the glyph can carry — which is exactly what "pixel" means here.
//
// Sampling: the drawing is rendered at 8× the grid (one cell = 8×8 px) with the
// stroke the site uses (1.9 units, round caps and joins), and a cell is inked when
// at least 32% of it is covered. Both numbers were measured against the whole set
// (`/tmp`-time render sheets): thinner strokes lose the folder tab and the
// clipboard's check, fatter ones merge the library's four bars into one block.
// 16 was chosen over 12 for the same reason — at 12 the id-card, the two-person
// mark and the layered stack collapse into blobs.
//
// Run: bun run icons:pixel   (Playwright is already a devDependency)

import { writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

import { chromium } from 'playwright';

import { GLYPH } from '../src/lib/icons.ts';

const require = createRequire(import.meta.url);
const { PNG } = require('pngjs');

const GRID = 16;
const SS = 8;
const SIZE = GRID * SS;
const STROKE = 1.9;
const THRESHOLD = 0.32;
const OUT = path.join(process.cwd(), 'src/lib/icons-pixel.ts');

/** One inked horizontal run per row, in whole-cell coordinates. */
function runs(cells) {
  const parts = [];
  cells.forEach((row, y) => {
    let start = -1;
    for (let x = 0; x <= GRID; x++) {
      const on = x < GRID && row[x];
      if (on && start < 0) start = x;
      if (!on && start >= 0) {
        parts.push(`M${start} ${y}H${x}`);
        start = -1;
      }
    }
  });
  return parts.join('');
}

/** `markup` -> GRID×GRID booleans, via a supersampled browser raster. */
async function sample(page, markup) {
  const html = `<!doctype html><meta charset="utf-8">
<style>html,body{margin:0;background:#fff}svg{display:block}</style>
<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}" viewBox="0 0 24 24"
     fill="none" stroke="#000" stroke-width="${STROKE}" stroke-linecap="round"
     stroke-linejoin="round" color="#000">${markup}</svg>`;
  await page.setContent(html);
  const png = PNG.sync.read(await page.locator('svg').screenshot());
  const cell = png.width / GRID;
  const cells = [];
  for (let y = 0; y < GRID; y++) {
    const row = [];
    for (let x = 0; x < GRID; x++) {
      let ink = 0;
      for (let dy = 0; dy < cell; dy++) {
        for (let dx = 0; dx < cell; dx++) {
          const px = ((y * cell + dy) * png.width + (x * cell + dx)) * 4;
          ink += (png.data[px + 3] / 255) * (1 - png.data[px] / 255);
        }
      }
      row.push(ink / (cell * cell) >= THRESHOLD);
    }
    cells.push(row);
  }
  return cells;
}

const browser = await chromium.launch();
const context = await browser.newContext({ deviceScaleFactor: 1 });
const page = await context.newPage();

const out = {};
for (const [name, markup] of Object.entries(GLYPH)) {
  const d = runs(await sample(page, markup));
  if (!d) throw new Error(`glyph ${name} rasterised to nothing — check the stroke and threshold`);
  out[name] = d;
}
await browser.close();

const body = Object.entries(out)
  .map(([name, d]) => `  '${name}': '${d}',`)
  .join('\n');

const file = `/**
 * The cyberpunk theme's glyph family — GENERATED, do not edit.
 *
 * Each entry is the drawing in \`GLYPH\` (\`src/lib/icons.ts\`) quantised onto a
 * ${GRID}×${GRID} grid of 1.5-unit pixels, one horizontal run per row, in whole-cell
 * coordinates. \`ICON\` wraps these in \`<g transform="scale(1.5) translate(0 0.5)">\`
 * so a cell lands on its row's centre line, and \`global.css\` swaps the two
 * families by theme (\`.i-px\` / \`.i-vec\`).
 *
 * Regenerate with \`bun run icons:pixel\` after editing a vector glyph;
 * \`tests/lib/icons.test.ts\` fails if a name is missing or off the grid.
 */
export const PIXEL_ICON = {
${body}
} as const;

export type PixelIconName = keyof typeof PIXEL_ICON;
`;

writeFileSync(OUT, file);
console.log(`wrote ${path.relative(process.cwd(), OUT)} — ${Object.keys(out).length} glyphs at ${GRID}×${GRID}`);
