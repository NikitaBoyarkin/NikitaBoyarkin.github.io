// Community banner for https://t.me/nbxplay — same pixel-art series as the
// portfolio OG banners (portfolio-banner-v2.png, section-*.png).
//
// The SVG is authored directly on the 240x126 cell grid (5px cells) and handed
// to renderPixelBanner, which supersamples at 4x, box-downsamples to one value
// per cell, quantises to the eight-step brand ramp and nearest-upscales back to
// 1200x630. No live text element, no font stack: typography is the 5x7 bitmap
// font, so nothing here depends on fontconfig or a vendored TTF.
//
// Composition (px on the 1200x630 canvas, snapped to cells):
//   • coral accent bar, one cell tall;
//   • NB hexagon + COMMUNITY label, centred on the canvas;
//   • NBxPlay headline at 2x (the x in coral), centred under the label — size 3
//     would reach into the play button's halo once centred;
//   • coral rule + EST. 2026 / LET'S PLAY, both centred on short lines so they
//     clear the halo's flat left flank at x=798;
//   • the play button: accent hexagon with a cream triangle inside, ringed by a
//     muted halo hexagon, nudged 20px right so the centred headline clears it;
//   • URL footer T.ME/NBXPLAY and CTA JOIN THE CHAT, centred below the halo.
//
// Palette: brand tokens only (src/lib/brand.ts) — every paint is a RAMP step, so
// the quantiser snaps it byte-for-byte and flat areas stay free of speckle.
//
// Run: bun run og:community

import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  BANNER_ACCENT,
  BANNER_INK,
  BANNER_MUTED,
  CREAM_SURFACE,
  hexPoints,
  hexPointsFlat,
} from '../src/lib/brand.ts';
import { assertCovered, centeredX, glyphRects, measure } from './lib/pixel-font.mjs';
import { RAMP, SS, gridOf, renderPixelBanner } from './lib/pixel-og.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const OUT = join(ROOT, 'public/images/og/community-nbxplay.png');

// Ramp steps only, aliased by role.
const SURFACE = CREAM_SURFACE; // RAMP[7] paper
const INK = BANNER_INK; // RAMP[1] headline, body, footer
const MUTED = BANNER_MUTED; // RAMP[3] halo, secondary label
const ACCENT = BANNER_ACCENT; // RAMP[5] bar, rule, x, play hex, CTA

const GRID = gridOf(5);
const { b, w, h } = GRID;

/** px on the 1200x630 canvas -> supersampled user units */
const S = (v) => Math.round((v / b) * SS);
/** px -> whole cell, in supersampled user units */
const C = (v) => Math.round(v / b) * SS;
const R = (x, y, rw, rh, fill) =>
  `<rect x="${C(x)}" y="${C(y)}" width="${C(rw)}" height="${C(rh)}" fill="${fill}"/>`;
const T = (text, x, y, size, fill, gap = 0) =>
  glyphRects(text, C(x), C(y), { scale: size * SS, fill, advanceGap: gap }).join('');
const scalePoints = (points, factor) =>
  points
    .split(' ')
    .map((p) => p.split(',').map((v) => Math.round(Number(v) * factor)).join(','))
    .join(' ');

// --- layout -----------------------------------------------------------------
// Nudged from cx=952 to 972 so the centred 2x headline (ends at x=810) clears
// the halo's slanted upper-left edge; the halo still ends at x=1150 < 1200.
const PLAY = { cx: 972, cy: 352, haloR: 178, hexR: 118 };
// The halo's left flank is a flat x=798 between y=263 and y=441; every centred
// line in that band must end before it.
const PLAY_LEFT = PLAY.cx - (PLAY.haloR * Math.sqrt(3)) / 2;
const LOGO = { cx: 600, cy: 75, r: 52.9 };
const LABEL = 'COMMUNITY';
const LABEL_Y = 140;
const TITLE = { y: 185, size: 2 };
const RULE = { y: 263, w: 150 };
const TAGLINE_1 = 'EST. 2026';
const TAGLINE_2 = "LET'S PLAY";
const TAGLINE_1_Y = 275;
const TAGLINE_2_Y = 315;
const SITE_URL = 'T.ME/NBXPLAY';
const CTA = 'JOIN THE CHAT';
const FOOTER_Y = 545;
const CTA_Y = 585;

// --- gates: every fixed string must paint and fit its column -----------------
for (const text of ['NB', LABEL, 'NBxPlay', TAGLINE_1, TAGLINE_2, SITE_URL, CTA])
  assertCovered(text);

const textWidth = (text, size, gap = 0) => {
  let cells = 0;
  let glyphs = 0;
  for (const ch of text) {
    cells += measure(ch);
    if (ch !== ' ') glyphs += 1;
  }
  // glyphRects pays the gap on every non-space glyph, including the last one.
  return (cells + gap * glyphs) * size * b;
};

const fits = (text, x, maxX, size, gap = 0) => {
  const end = x + textWidth(text, size, gap);
  if (end > maxX) throw new Error(`"${text}" ends at ${end}px, over the ${maxX}px column`);
};

const centered = (text, size = 1, gap = 1) => centeredX(text, { size, gap, block: b });
const endOf = (text, size, gap) => centered(text, size, gap) + textWidth(text, size, gap);
fits(LABEL, centered(LABEL), 1200, 1, 1);
fits('NBxPlay', centered('NBxPlay', TITLE.size), 1200, TITLE.size, 1);
for (const line of [TAGLINE_1, TAGLINE_2]) fits(line, centered(line), PLAY_LEFT, 1, 1);
fits(SITE_URL, centered(SITE_URL), 1200, 1, 1);
fits(CTA, centered(CTA), 1200, 1, 1);
if (endOf('NBxPlay', TITLE.size, 1) > PLAY_LEFT)
  throw new Error(`headline ends at ${endOf('NBxPlay', TITLE.size, 1)}px, over the halo at ${PLAY_LEFT}px`);
if (LOGO.cy + LOGO.r >= LABEL_Y)
  throw new Error(`hexagon bottom ${LOGO.cy + LOGO.r}px overlaps the label at ${LABEL_Y}px`);
if (LABEL_Y + 7 * b >= TITLE.y)
  throw new Error(`label bottom ${LABEL_Y + 7 * b}px overlaps the headline at ${TITLE.y}px`);
if (TITLE.y + 7 * TITLE.size * b >= RULE.y)
  throw new Error(`headline bottom ${TITLE.y + 7 * TITLE.size * b}px overlaps the rule at ${RULE.y}px`);
if (RULE.y + b >= TAGLINE_1_Y)
  throw new Error(`rule bottom ${RULE.y + b}px overlaps the tagline at ${TAGLINE_1_Y}px`);
if (TAGLINE_1_Y + 7 * b >= TAGLINE_2_Y)
  throw new Error(`tagline lines ${TAGLINE_1_Y}px and ${TAGLINE_2_Y}px overlap`);
if (TAGLINE_2_Y + 7 * b >= FOOTER_Y)
  throw new Error(`tagline bottom ${TAGLINE_2_Y + 7 * b}px overlaps the footer at ${FOOTER_Y}px`);
if (PLAY.cy + PLAY.haloR >= FOOTER_Y)
  throw new Error(`halo bottom ${PLAY.cy + PLAY.haloR}px overlaps the footer at ${FOOTER_Y}px`);
if (CTA_Y + 7 * b > h * b) throw new Error(`CTA ends at ${CTA_Y + 7 * b}px, past the canvas`);

// --- headline: NBxPlay with the x in coral ----------------------------------
// Sequential parts so the multiplication glyph can carry the accent without a
// second text engine. Advance is the bitmap font's own: glyph width x scale plus
// the same one-cell gap glyphRects applies, with no gap after a space.
const drawParts = (parts, x, y, size, gap = 1) => {
  const scale = size * SS;
  let pen = C(x);
  const out = [];
  for (const { text, fill } of parts) {
    out.push(glyphRects(text, pen, C(y), { scale, fill, advanceGap: gap }));
    for (const ch of text) pen += (measure(ch) + (ch === ' ' ? 0 : gap)) * scale;
  }
  return out.flat().join('');
};

const title = drawParts(
  [
    { text: 'NB', fill: INK },
    { text: 'x', fill: ACCENT },
    { text: 'Play', fill: INK },
  ],
  centered('NBxPlay', TITLE.size, 1),
  TITLE.y,
  TITLE.size,
  1,
);

// --- CTA: centred on a cell boundary -----------------------------------------
const ctaX = centered(CTA);

// --- play button: coral hexagon + cream triangle, muted halo ----------------
const halo = hexPoints(PLAY.cx, PLAY.cy, PLAY.haloR);
const hex = hexPoints(PLAY.cx, PLAY.cy, PLAY.hexR);
const TRIANGLE = `${PLAY.cx - 37},${PLAY.cy - 52} ${PLAY.cx - 37},${PLAY.cy + 52} ${PLAY.cx + 46},${PLAY.cy}`;

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w * SS}" height="${h * SS}" viewBox="0 0 ${w * SS} ${h * SS}">
  <rect width="${w * SS}" height="${h * SS}" fill="${SURFACE}"/>

  <!-- ambient hexagons, the family's honeycomb decor -->
  <polygon points="${scalePoints(hexPoints(1124, 78, 26), SS / b)}" fill="none" stroke="${RAMP[4]}" stroke-width="${S(b)}"/>

  ${R(0, 0, 1200, b, ACCENT)}

  <!-- play button -->
  <polygon points="${scalePoints(halo, SS / b)}" fill="none" stroke="${MUTED}" stroke-width="${S(b)}"/>
  <polygon points="${scalePoints(hex, SS / b)}" fill="${ACCENT}"/>
  <polygon points="${scalePoints(TRIANGLE, SS / b)}" fill="${SURFACE}"/>

  <!-- identity -->
  <polygon points="${scalePoints(hexPointsFlat(LOGO.cx, LOGO.cy, LOGO.r), SS / b)}" fill="${ACCENT}"/>
  <polygon points="${scalePoints(hexPointsFlat(LOGO.cx, LOGO.cy, LOGO.r - b * 1.6), SS / b)}" fill="${SURFACE}"/>
  ${glyphRects('NB', C(LOGO.cx - b * 5), C(LOGO.cy - b * 3.5), { scale: SS, fill: INK }).join('')}
  ${T(LABEL, centered(LABEL), LABEL_Y, 1, INK, 1)}

  ${title}
  ${R((1200 - RULE.w) / 2, RULE.y, RULE.w, b, ACCENT)}
  ${T(TAGLINE_1, centered(TAGLINE_1), TAGLINE_1_Y, 1, MUTED, 1)}
  ${T(TAGLINE_2, centered(TAGLINE_2), TAGLINE_2_Y, 1, MUTED, 1)}

  ${T(SITE_URL, centered(SITE_URL), FOOTER_Y, 1, INK, 1)}
  ${T(CTA, ctaX, CTA_Y, 1, ACCENT, 1)}
</svg>`;

const { bytes } = renderPixelBanner(svg, GRID, OUT);
console.log(`OK ${OUT}`);
console.log(`  ${GRID.w}x${GRID.h} cells, ${(bytes / 1024).toFixed(0)} KB`);
console.log(`  headline ${textWidth('NBxPlay', TITLE.size)}px, CTA starts at ${ctaX}px`);
