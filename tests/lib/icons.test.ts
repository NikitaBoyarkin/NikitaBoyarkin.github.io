// The icon contract against the code that consumes it.
//
// Why this file exists: adding an icon is a two-part change — a NAME in
// `src/lib/icons.ts` and a reference to it in a component. Nothing in the
// runtime joins the two halves, and the failure is silent: `ICON.descriptive-
// name-i-did-not-define` is `undefined`, so `<Icon name=…>` renders an empty
// `<svg>` and the button simply has no glyph. It shipped exactly that way once
// (`ICON.tag`, referenced by five filter components, absent from the map) and
// the whole `bun test` suite stayed green — `astro check` was the only thing
// that caught it, and it is not in the fast loop.
//
// Two cheap guards, both reading source rather than a build:
//   1. every glyph value is non-empty markup;
//   2. every LITERAL reference in `src/` (`ICON.name`, `ICON['name']`,
//      `<Icon name="…" />`) resolves to a key of one of the two maps.
//
// Dynamic lookups (`ICON[card.role]`, `ICON[audience]`, a `name={cond ? … : …}`
// expression) cannot be resolved statically and are deliberately skipped — for
// those, `astro check` is the mechanism, because the maps are `as const` and a
// missing key is a type error.
import { describe, it, expect } from 'bun:test';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';

import { ICON, GLYPH, BRAND_ICON } from '../../src/lib/icons';
import { PIXEL_ICON } from '../../src/lib/icons-pixel';
import { SECTIONS } from '../../src/lib/sections';
import { hexPathFlat, CREAM_SURFACE } from '../../src/lib/brand';

const SRC = resolve(__dirname, '../../src');

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((entry) => {
    const path = join(dir, entry);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}

const FILES = walk(SRC).filter((f) => /\.(astro|ts)$/.test(f));

/**
 * Comments are stripped before scanning: the module docs write metavariables
 * like `` `ICON.name` `` and `` `<Icon name="…" />` `` as prose, and matching
 * those would flag the documentation itself as an unresolved icon.
 */
const stripComments = (source: string) =>
  source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^[ \t]*\/\/.*$/gm, '');

/** `ICON.name` | `ICON['name']` | `<Icon name="name"` — literal forms only. */
const REFERENCE =
  /ICON\.([A-Za-z_$][\w$]*)|ICON\[\s*['"]([^'"]+)['"]\s*\]|<Icon[^>]*\bname="([^"]+)"/g;

describe('section tab icons (src/lib/sections.ts ↔ public/icons/)', () => {
  // Every section's favicon is a GENERATED file: `scripts/generate-icons.mjs`
  // draws it from the section's nav glyph. The failure this guards is silent —
  // Base.astro falls back to the NB mark when a file is missing, so a section
  // that was added to the registry without re-running `bun run icons` would just
  // keep the wrong tab icon forever, and nothing in the build would complain.
  const ICONS = resolve(__dirname, '../../public/icons');
  const EXTRA = ['contact', 'search', 'feedback', 'games', 'board', 'diagram'];

  it('has a generated favicon for every registered section', () => {
    const missing = SECTIONS.map((s) => `favicon-${s.key}.svg`).filter(
      (f) => !existsSync(join(ICONS, f))
    );
    expect(missing, `run \`bun run icons\``).toEqual([]);
  });

  it('has a favicon for every page group outside the registry', () => {
    const missing = EXTRA.map((k) => `favicon-${k}.svg`).filter((f) => !existsSync(join(ICONS, f)));
    expect(missing, `run \`bun run icons\``).toEqual([]);
  });

  it('every generated icon is a 100×100 svg cut from the same two hexagons', () => {
    // The silhouette is not retyped anywhere: both the brand favicon and every
    // section icon carry the frame path and the inner blue path `hexPathFlat`
    // produces, so the mark cannot drift between the tab strip and the tab.
    const frame = `d="${hexPathFlat(50, 50, 50)}"`;
    const cell = `d="${hexPathFlat(50, 50, 46)}"`;
    const brand = readFileSync(resolve(__dirname, '../../public/favicon.svg'), 'utf8');
    expect(brand).toContain(frame);
    expect(brand).toContain(cell);
    for (const file of readdirSync(ICONS).filter((f) => f.endsWith('.svg'))) {
      const svg = readFileSync(join(ICONS, file), 'utf8');
      expect(svg, file).toContain('viewBox="0 0 100 100"');
      expect(svg, file).toContain(frame);
      expect(svg, file).toContain(cell);
      // The palette is the owner's request, so it is pinned rather than left
      // to whatever hex the generator happens to carry: blue frame, cream cell,
      // orange glyph.
      expect(svg, file).toContain('fill="#1400c3"');
      expect(svg, file).toContain(`fill="${CREAM_SURFACE}"`);
      expect(svg, file).toContain('stroke="#ff4e02"');
    }
  });

  it('gives every tab icon a distinct glyph', () => {
    // `/demos/<slug>/` (board → `chart`) and `/repo-audit/` shipped the same
    // picture once, because their two glyph names held the identical `<path>`.
    // A tab strip of identical icons is unreadable, and nothing else notices.
    // Compared on the rendered artefacts, so the check covers the `EXTRA` page
    // groups too without a second name map to keep in step.
    const seen = new Map<string, string>();
    for (const file of readdirSync(ICONS).filter((f) => f.endsWith('.svg'))) {
      const svg = readFileSync(join(ICONS, file), 'utf8');
      const glyph = svg.match(/<g [^>]*>(.*)<\/g>/)?.[1] ?? '';
      expect(glyph.length, `${file} has no glyph`).toBeGreaterThan(0);
      const clash = seen.get(glyph);
      expect(clash, `${file} draws the same glyph as ${clash}`).toBeUndefined();
      seen.set(glyph, file);
    }
  });
});

describe('pixel glyph family (src/lib/icons-pixel.ts ↔ src/lib/icons.ts)', () => {
  // The cyberpunk theme paints a second drawing per glyph — the same shape
  // quantised onto a 16×16 cell grid. Two halves have to agree and nothing at
  // runtime joins them: the generated map and the wrapper that scales it into
  // the 24-unit box. Both failures are silent — a missing entry renders an empty
  // `<path>`, a missing wrapper renders a glyph at 2/3 size — so they are bound
  // to source here, the same way the icon contract above is.

  it('gives every stroke glyph a pixel twin', () => {
    const missing = Object.keys(GLYPH).filter((name) => !(name in PIXEL_ICON));
    expect(missing, 'run `bun run icons:pixel`').toEqual([]);
  });

  it('carries no pixel twin without a stroke glyph behind it', () => {
    const orphans = Object.keys(PIXEL_ICON).filter((name) => !(name in GLYPH));
    expect(orphans, 'stale entry — run `bun run icons:pixel`').toEqual([]);
  });

  it('draws every pixel glyph as horizontal runs on whole cells', () => {
    // The claim "these are pixels" is only true while every coordinate is a
    // whole cell of the 16-cell grid (0…16) and every subpath is one row of
    // cells (`M x y H x2`). A curve or a diagonal in here would mean the
    // generator emitted vector geometry and the family is a lie.
    const bad: string[] = [];
    for (const [name, d] of Object.entries(PIXEL_ICON)) {
      const leftovers = d.replace(/M(\d+) (\d+)H(\d+)/g, '');
      if (leftovers.length > 0) bad.push(`${name}: non-run command "${leftovers.slice(0, 12)}"`);
      for (const m of d.matchAll(/M(\d+) (\d+)H(\d+)/g)) {
        const [x1, y, x2] = [Number(m[1]), Number(m[2]), Number(m[3])];
        if (x2 <= x1 || x1 > 15 || x2 > 16 || y > 15) bad.push(`${name}: run M${x1} ${y}H${x2}`);
      }
      if (!d.startsWith('M')) bad.push(`${name}: does not start with a run`);
    }
    expect(bad).toEqual([]);
  });

  it('pairs both families under every name and scales the pixel one into place', () => {
    for (const name of Object.keys(GLYPH) as (keyof typeof GLYPH)[]) {
      const markup = ICON[name];
      expect(markup, name).toContain('class="i-vec"');
      expect(markup, name).toContain(
        'class="i-px" transform="scale(1.5) translate(0 0.5)" fill="none" stroke="currentColor" stroke-width="1" shape-rendering="crispEdges"',
      );
      expect(markup, name).toContain(`<path d="${PIXEL_ICON[name]}"/>`);
    }
  });

  it('leaves the brand marks out of the pixel swap', () => {
    // GitHub, LinkedIn, Telegram, Hugging Face and the community bubble are
    // someone else's logo drawn as a filled silhouette. Aliasing it onto a cell
    // grid degrades the letterform inside it, so a theme recolours a brand mark
    // and never redraws it.
    for (const [name, markup] of Object.entries(BRAND_ICON)) {
      expect(markup, name).not.toContain('i-px');
    }
    const stray = Object.keys(BRAND_ICON).filter((name) => name in PIXEL_ICON);
    expect(stray, 'a brand mark has no pixel twin').toEqual([]);
  });
});

describe('icon contract (src/lib/icons.ts ↔ src/)', () => {
  it('declares every glyph as non-empty markup', () => {
    for (const [name, markup] of Object.entries(ICON)) {
      expect(markup.trim().length, `ICON.${name} is empty`).toBeGreaterThan(0);
    }
    for (const [name, markup] of Object.entries(BRAND_ICON)) {
      expect(markup.trim().length, `BRAND_ICON.${name} is empty`).toBeGreaterThan(0);
    }
  });

  it('resolves every literal reference in src/', () => {
    const missing: string[] = [];
    for (const file of FILES) {
      const text = stripComments(readFileSync(file, 'utf8'));
      for (const m of text.matchAll(REFERENCE)) {
        const name = m[1] ?? m[2] ?? m[3];
        if (name === undefined) continue;
        if (!(name in ICON) && !(name in BRAND_ICON)) {
          missing.push(`${file.replace(`${SRC}/`, '')}: ${name}`);
        }
      }
    }
    expect(missing, `unresolved icon names:\n  ${missing.join('\n  ')}`).toEqual([]);
  });
});
