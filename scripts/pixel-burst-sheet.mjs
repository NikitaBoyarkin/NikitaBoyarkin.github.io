#!/usr/bin/env bun
/**
 * Regenerates the homepage buttons' pixel VFX — two sprite sheets, one per
 * ground colour:
 *
 *   public/fx/pixel-burst.png        dark + cyberpunk (coral ramp on near-black)
 *   public/fx/pixel-burst-light.png  light (ink ramp on cream #f4efca)
 *
 * The assets are committed; this script is provenance, not a build step. It reads
 * from a pixelfx checkout that lives outside the repo (`~/.local/share/pixelfx`,
 * cloned with `git clone --depth 1 https://github.com/patch-gg/pixelfx`), the
 * same way `og:images` needs `rsvg-convert` and `og:pixels` needs cargo. Neither
 * CI nor `bun run build` ever calls it.
 *
 * Two sheets, not one, because the effect draws its core with a hard-coded WHITE
 * (`src/fx/pickups/collect-burst.js` imports `WHITE` from core and uses it for
 * the flash disc, the cross of light, the fast ring and every fourth spark) —
 * `palette` only reaches the colours around it. White on cream `#f4efca` is
 * invisible, so the light sheet flips the ramp end-for-end (the "brightest" step
 * becomes ink) and remaps every near-white pixel to that ink after rendering.
 *
 * The effect is `pickups/collect-burst` (MIT, Copyright (c) 2026 Hugo Duprez via
 * Sprite Fusion) at 20 fps, cropped to the union of the frames' ink. The numbers
 * printed here are the ones `src/styles/global.css` hard-codes;
 * `tests/lib/pixel-burst.test.ts` reads both sides and fails when they drift.
 *
 *   bun run scripts/pixel-burst-sheet.mjs
 *   bun run scripts/pixel-burst-sheet.mjs --pixelfx ../pixelfx --out /tmp/sheet.png
 */
import { existsSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';

const args = process.argv.slice(2);
const flag = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
};

const here = import.meta.dir;
const pixelfx = resolve(flag('pixelfx', join(homedir(), '.local', 'share', 'pixelfx')));
const fxDir = resolve(here, '..', 'public', 'fx');
const OUT_DARK = resolve(flag('out', join(fxDir, 'pixel-burst.png')));
const OUT_LIGHT = resolve(flag('out-light', join(fxDir, 'pixel-burst-light.png')));

/** Frame geometry — mirrored in `global.css` and read from there by the test. */
const FPS = 20;
const FRAMES = 23;
/** Crop box in the effect's own frame: the union of every frame's opaque pixels. */
const CROP = { x: 20, y: 13, w: 78, h: 88 };
/** The dark and cyberpunk accent (#ff8569) as an 8-step ramp, dark → white. */
const PALETTE = ['#1a0a3a', '#3a1060', '#7a2040', '#c04a3a', '#ff8569', '#ffb199', '#ffe0d2', '#ffffff'];
/**
 * The same accent (`--text-accent: #a8331a` in the light theme) with the ramp
 * reversed, dark brown → pale: pixel art reads intensity as contrast against
 * the ground, and on cream the contrast is at the dark end. `INK` is the step
 * the hard-coded WHITE becomes.
 */
const PALETTE_LIGHT = ['#f2b08a', '#d97a52', '#c0502c', '#a8331a', '#8f2c16', '#6d2412', '#4a1a0c', '#1c0d06'];
const INK = '#1c0d06';

if (!existsSync(join(pixelfx, 'tools', 'lib', 'fxlib.mjs'))) {
  console.error(`no pixelfx checkout at ${pixelfx} — pass --pixelfx <dir>`);
  process.exit(1);
}

const { canvas, renderFrames, loadEffect } = await import(join(pixelfx, 'tools', 'lib', 'fxlib.mjs'));

/**
 * Renders the effect once and crops every frame into a horizontal sheet.
 * `inkify` swaps any near-white pixel for `INK` — the effect's own WHITE core,
 * which the light ground would otherwise swallow.
 */
async function build(palette, inkify) {
  const fx = await loadEffect('pickups/collect-burst');
  const rendered = renderFrames(fx, { fps: FPS, bg: 'none', options: { palette } });
  if (rendered.n < FRAMES) {
    console.error(`effect yielded ${rendered.n} frames, ${FRAMES} expected`);
    process.exit(1);
  }
  const ink = [parseInt(INK.slice(1, 3), 16), parseInt(INK.slice(3, 5), 16), parseInt(INK.slice(5, 7), 16)];

  const sheet = canvas(CROP.w * FRAMES, CROP.h, [0, 0, 0, 0]);
  for (let i = 0; i < FRAMES; i++) {
    const src = rendered.frames[i].color;
    const frame = canvas(CROP.w, CROP.h, [0, 0, 0, 0]);
    for (let y = 0; y < CROP.h; y++) {
      for (let x = 0; x < CROP.w; x++) {
        const from = ((y + CROP.y) * rendered.w + x + CROP.x) * 4;
        const to = (y * CROP.w + x) * 4;
        const a = src[from + 3];
        if (inkify && a > 0 && Math.min(src[from], src[from + 1], src[from + 2]) > 200) {
          frame.data[to] = ink[0];
          frame.data[to + 1] = ink[1];
          frame.data[to + 2] = ink[2];
          frame.data[to + 3] = a;
          continue;
        }
        for (let c = 0; c < 4; c++) frame.data[to + c] = src[from + c];
      }
    }
    sheet.paste(frame.data, CROP.w, CROP.h, i * CROP.w, 0);
  }
  return sheet.png();
}

const dark = await build(PALETTE, false);
const light = await build(PALETTE_LIGHT, true);
writeFileSync(OUT_DARK, dark);
writeFileSync(OUT_LIGHT, light);

const shape =
  `${CROP.w * FRAMES}x${CROP.h} — ${FRAMES} frames of ${CROP.w}x${CROP.h} at ${FPS} fps ` +
  `(${(FRAMES / FPS).toFixed(2)}s), sheet width ${CROP.w * FRAMES}px`;
console.log(`${OUT_DARK}\n  dark/cyberpunk — ${shape}`);
console.log(`${OUT_LIGHT}\n  light — ${shape}`);
