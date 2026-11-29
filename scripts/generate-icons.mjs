// Rasterise the brand mark into the PNG icons the layout ships, write the brand
// favicon itself, and draw one tab icon per site section.
//
// Part 0 — public/favicon.svg. The one file the browser tab, `apple-touch-icon`
// and every section icon are cut from, so the hexagon is not retyped in three
// places: its `d` comes from `hexPathFlat` in `src/lib/brand.ts`.
//
// Part 1 — apple-touch-icon.png. iOS ignores `rel="icon"` SVGs and falls back to
// a screenshot of the page, so `public/apple-touch-icon.png` (180×180, declared
// in Base.astro) has to be a real raster. It is flattened onto the frame colour
// — the outermost thing the mark paints — so the icon reads as a full orange
// square with the blue hexagon inside, which is the shape iOS rounds off itself.
//
// Part 2 — public/icons/favicon-<section>.svg. A browser tab shows ~16×16 px of
// the favicon, so the only thing that survives is the glyph. Each section gets
// the SAME framed hexagon (the brand, and what keeps the tabs a family) with
// that section's own nav glyph knocked out in cream — projects, writing, demos,
// boards and the rest stop looking identical in a tab strip. The glyph names are
// not copied here: they come from the `SECTIONS` registry and `ICON` map, so a
// section that changes its nav icon changes its tab icon with it.
//
// Owner's palette (2026-11-29): blue frame `#1400c3`, cream `#f8f2d8` inside
// the hexagon, orange glyph `#ff4e02`.
//
// Home is not an exception any more (owner's call, 2026-11-29): `/` gets the
// house glyph inside the same framed hexagon as every other section, so the tab
// strip reads as one family. `favicon.svg` — the NB lettermark — stays the BRAND
// mark: the fallback for a route the registry does not name, and the source of
// `apple-touch-icon.png`.
//
// Run after editing `src/lib/sections.ts`, `src/lib/icons.ts` or the geometry:
// `bun run icons`. The layout versions every icon by content hash, so a
// regenerated file reaches the browser without a manual bump.

import path from 'node:path';
import { mkdirSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';

import { ICON } from '../src/lib/icons.ts';
import { SECTIONS } from '../src/lib/sections.ts';
import { CREAM_SURFACE, hexPathFlat } from '../src/lib/brand.ts';

const ROOT = process.cwd();
const SVG = path.join(ROOT, 'public/favicon.svg');
const OUT = path.join(ROOT, 'public/apple-touch-icon.png');
const ICON_DIR = path.join(ROOT, 'public/icons');
const FILL = CREAM_SURFACE;
const INK = '#ff4e02';

/**
 * Owner's palette (2026-11-29): a blue frame `#1400c3`, the cream `#f8f2d8`
 * filling the hexagon, the glyph `#ff4e02`. Two flat-top hexagons — the frame
 * at circumradius 50 (it reaches the canvas edge left and right), the cream
 * cell at 46 inside it — rather than a stroked outline, so the band keeps the
 * same width on every side and survives a 16px tab as a solid blue rim.
 *
 * The owner wrote `#ff4e02`; `ACCENT_ON_BLUE` in `brand.ts` is `#fe4e02`, one
 * step off — this file follows the owner's hex, not the token.
 */
const FRAME = '#1400c3';
const FRAME_OUTER = hexPathFlat(50, 50, 50);
const FRAME_INNER = hexPathFlat(50, 50, 46);

// --- Part 0: the brand favicon ---------------------------------------------

const FAVICON = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
  <style>
    /* Compact favicon variant of the nav mark: at 16px the nav's ring and
       letters merge into one blob, so the fill carries the mark and the
       lettermark is knocked out of it. One fixed palette for both colour
       schemes — the mark reads the same on light and dark browser chrome. */
    .frame { fill: ${FRAME}; }
    .cell { fill: ${FILL}; }
    .mono { fill: ${INK}; }
  </style>
  <path class="frame" d="${FRAME_OUTER}"/>
  <path class="cell" d="${FRAME_INNER}"/>
  <text class="mono" x="50" y="64" font-family="Inter, system-ui, sans-serif" font-size="38" font-weight="800" letter-spacing="-1.5" text-anchor="middle">NB</text>
</svg>
`;

writeFileSync(SVG, FAVICON);
console.log('wrote public/favicon.svg');

// --- Part 1: apple-touch-icon ----------------------------------------------

await sharp(SVG, { density: 720 })
  .resize(180, 180)
  .flatten({ background: FRAME })
  .png()
  .toFile(OUT);

console.log('wrote public/apple-touch-icon.png (180x180)');

/**
 * Route groups that are not in `SECTIONS` but still own a tab: they are pages,
 * not sections of the drawer, so they cannot hold a registry entry.
 */
const EXTRA = {
  contact: 'contact',
  search: 'search',
  feedback: 'message',
  games: 'gamepad',
  board: 'chart',
  diagram: 'layers',
};

/**
 * The glyph box inside the 100-unit canvas, and the stroke width in the glyph's
 * own 24-unit space.
 *
 * Measured, not guessed: a tab renders the icon at 16px and the site's own tab
 * strip at 18px (`SiteTabs.astro`), so the glyph is what has to survive ~7px.
 * At the old 46-unit box the stroke landed at 0.54px and the glyph dissolved
 * into a blob; at 64 units it touched the hexagon's flanks. 56 with a 2.5
 * stroke is 0.93px at 16px and still reads at 96px. The frame costs the 2 units
 * the unframed 58-unit box used to take.
 */
const GLYPH = { box: 60, stroke: 2.5 };

/**
 * One 100×100 icon: the orange frame, the cream cell, then the blue glyph.
 *
 * `color` feeds the few glyphs that paint `currentColor` (the `topics` tag's
 * dot) so they stay orange instead of falling back to black.
 */
const draw = (glyph) => {
  const scale = (GLYPH.box / 24).toFixed(4);
  const offset = (100 - GLYPH.box) / 2;
  return [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">',
    `  <path fill="${FRAME}" d="${FRAME_OUTER}"/>`,
    `  <path fill="${FILL}" d="${FRAME_INNER}"/>`,
    `  <g fill="none" stroke="${INK}" stroke-width="${GLYPH.stroke}" stroke-linecap="round" stroke-linejoin="round" color="${INK}" transform="translate(${offset} ${offset}) scale(${scale})">${glyph}</g>`,
    '</svg>',
    '',
  ].join('\n');
};

mkdirSync(ICON_DIR, { recursive: true });

const written = [];
for (const section of SECTIONS) {
  const glyph = ICON[section.icon];
  if (!glyph) throw new Error(`section ${section.key}: ICON.${section.icon} is missing`);
  const file = path.join(ICON_DIR, `favicon-${section.key}.svg`);
  writeFileSync(file, draw(glyph));
  written.push(section.key);
}
for (const [key, glyphName] of Object.entries(EXTRA)) {
  const glyph = ICON[glyphName];
  if (!glyph) throw new Error(`favicon ${key}: ICON.${glyphName} is missing`);
  writeFileSync(path.join(ICON_DIR, `favicon-${key}.svg`), draw(glyph));
  written.push(key);
}

console.log(`wrote ${written.length} section favicons in public/icons/`);
