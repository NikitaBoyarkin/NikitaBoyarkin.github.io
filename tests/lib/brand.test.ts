import { describe, it, expect } from 'bun:test';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

import {
  BUTTON_FILL,
  BUTTON_FILL_HOVER,
  BUTTON_INK,
  CREAM,
  CREAM_CARD,
  CREAM_SURFACE,
  SURFACE_BLUE_DEEP,
  ACCENT_ON_TEAL_LIGHT,
  FIGURE_INK,
  FIGURE_INK_LIGHT,
  type BrandHex,
} from '../../src/lib/brand';
import { HONEYCOMB } from '../../scripts/lib/og-render.mjs';

// Drift gate (PRD REQ-02 / D13). global.css stays hand-written; the guarantee
// that it still agrees with the brand module is this test. If someone edits a
// token and forgets brand.ts (or the other way round), it goes red here rather
// than silently shipping two brand palettes.
//
// The gate also proves it bites: a mutated copy of the stylesheet must produce
// a mismatch, so a green run means the parser really compared the values.

const here = dirname(fileURLToPath(import.meta.url));
const CSS = readFileSync(join(here, '..', '..', 'src', 'styles', 'global.css'), 'utf8');

type Expected = Record<string, Record<string, BrandHex>>;

const EXPECTED: Expected = {
  ':root': {
    // The CTA fill is the neutral BUTTON_FILL, not an accent hue: the button
    // reads as *action* rather than as the 10% accent, and its cream ink
    // clears AA at 15.97:1. The orange ACCENT_ON_BLUE was the banner accent
    // until 2026-10-20, when the cream picture surface replaced it with
    // BANNER_ACCENT (see DESIGN.md, "Pictures — the cream image regime").
    'button-bg': BUTTON_FILL,
    'button-bg-hover': BUTTON_FILL_HOVER,
    'button-ink': BUTTON_INK,
    // Display-figure ink — the same orange as the old blue-surface accent, but
    // a text role now. Bound here so a "cleanup" that folds it back into the
    // action accent goes red instead of silently deleting the distinction
    // between "a measured result" and "a link".
    'text-accent-figure': FIGURE_INK,
    // The "back to portfolio" plate: the banner's picture surface with its
    // deep-blue ink, so the link matches the OG banner on every theme.
    'cream-surface': CREAM_SURFACE,
    'banner-ink-deep': SURFACE_BLUE_DEEP,
  },
  '[data-theme="light"]': {
    'background-primary': CREAM,
    'button-bg': BUTTON_FILL,
    'button-bg-hover': BUTTON_FILL_HOVER,
    'button-ink': BUTTON_INK,
    'text-accent': ACCENT_ON_TEAL_LIGHT,
    // Same role, adapted to the cream ground: #fe4e02 is 2.86:1 there, under the
    // large-text floor, so the light theme takes FIGURE_INK_LIGHT.
    'text-accent-figure': FIGURE_INK_LIGHT,
    // The project/article card surface — its own token so the light theme can
    // repaint cards without moving the forms, nav rail and charts that share
    // --background-secondary.
    'card-background': CREAM_CARD,
  },
  // No `text-accent` binding for dark or cyberpunk: since the 2026-12 palette
  // move those accents belong to the editor themes they come from (One Dark's
  // #61afef, TokyoNight Moon's #82aaff), not to this module. Binding them to
  // ACCENT_ON_TEAL is what would go red — asserting the coral survived is the
  // opposite of the drift gate's job. AA is still enforced, by contrast-gate.js.
};

/** Hex values declared inside the first block matching `selector`. */
function blockVars(source: string, selector: string): Record<string, string> {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const block = new RegExp(`${escaped}\\s*\\{([\\s\\S]*?)\\}`).exec(source);
  if (!block) throw new Error(`no CSS block for selector ${selector}`);
  const vars: Record<string, string> = {};
  const re = /--([a-z0-9-]+)\s*:\s*(#[0-9a-fA-F]{3,8})\s*;/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(block[1])) !== null) vars[m[1]] = m[2].toLowerCase();
  return vars;
}

/** Every expected token that is absent or different, as readable strings. */
function drift(source: string): string[] {
  const problems: string[] = [];
  for (const [selector, expected] of Object.entries(EXPECTED)) {
    const vars = blockVars(source, selector);
    for (const [token, value] of Object.entries(expected)) {
      const actual = vars[token];
      if (actual === undefined) problems.push(`${selector} --${token}: missing`);
      else if (actual !== value) {
        problems.push(`${selector} --${token}: ${actual} != ${value}`);
      }
    }
  }
  return problems;
}

describe('brand drift gate (global.css ↔ brand.ts)', () => {
  it('global.css declares exactly the brand tokens brand.ts exports', () => {
    expect(drift(CSS)).toEqual([]);
  });

  it('bites when a token is changed', () => {
    // Flip the light accent — the one accent the brand still owns: a plausible
    // "simplification" that would ship a different sienna than the banners use.
    const mutated = CSS.replace('--text-accent: #a8331a;', '--text-accent: #000000;');
    expect(mutated).not.toBe(CSS);
    expect(drift(mutated)).toContain('[data-theme="light"] --text-accent: #000000 != #a8331a');
  });

  it('bites when a token is renamed away', () => {
    const mutated = CSS.replace('--background-primary: #f4efca;', '--page-bg: #f4efca;');
    expect(mutated).not.toBe(CSS);
    expect(drift(mutated)).toContain(
      '[data-theme="light"] --background-primary: missing',
    );
  });
});

// --- Wallpaper lattice: global.css --wallpaper-tile ↔ the OG banners --------
//
// The banners paint the same honeycomb the site paints behind every page, and
// HONEYCOMB in scripts/lib/og-render.mjs is a transcription of that tile. Same
// contract as the palette gate above: edit either side alone and this goes red,
// instead of shipping two lattices that almost match.

const TILE = /--wallpaper-tile:\s*url\("data:image\/svg\+xml,([^"]+)"\)/;

/** The tile's geometry, read out of the CSS data URI. */
function wallpaperTile(source: string): typeof HONEYCOMB {
  const m = TILE.exec(source);
  if (!m) throw new Error('no --wallpaper-tile data URI in global.css');
  const svg = decodeURIComponent(m[1]);
  const size = /width='(\d+)' height='(\d+)'/.exec(svg);
  const viewBox = /viewBox='([^']+)'/.exec(svg);
  const paths = [...svg.matchAll(/d='([^']+)'/g)].map((p) => p[1]);
  if (!size || !viewBox || paths.length !== 2) {
    throw new Error('--wallpaper-tile is not the two-path tile this gate parses');
  }
  return {
    width: Number(size[1]),
    height: Number(size[2]),
    viewBox: viewBox[1],
    hex: paths[0],
    links: paths[1],
  };
}

describe('wallpaper lattice drift gate (global.css ↔ og-render.mjs)', () => {
  it('the OG honeycomb is the tile the site paints', () => {
    expect(wallpaperTile(CSS)).toEqual(HONEYCOMB);
  });

  it('bites when the tile geometry is changed', () => {
    // Move one vertex of the hexagon: a plausible hand-tweak that would
    // otherwise leave every banner drawing the old cell forever.
    const mutated = CSS.replace(
      'M35 12 28 24 14 24 7 12 14 0 28 0Z',
      'M35 12 28 24 14 24 7 12 14 0 30 0Z',
    );
    expect(mutated).not.toBe(CSS);
    expect(wallpaperTile(mutated)).not.toEqual(HONEYCOMB);
  });
});
