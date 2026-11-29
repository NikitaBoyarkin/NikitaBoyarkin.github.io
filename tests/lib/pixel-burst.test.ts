import { describe, it, expect } from 'bun:test';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

// pngjs ships no type declarations and is not on the tsconfig `types` path, so
// it is required through `createRequire` (same shape as `pixel-og.test.ts`);
// the declarations below are all this file uses.
const require = createRequire(import.meta.url);
type Bitmap = { width: number; height: number; data: Buffer };
const { PNG } = require('pngjs') as {
  PNG: { sync: { read: (buf: Buffer) => Bitmap } };
};

/**
 * Binds the claims the homepage button burst makes about its own asset.
 *
 * The burst is a sprite sheet plus a hand-written `steps()` animation, and the
 * two only agree by convention: the CSS hard-codes the frame count, the frame
 * size and the sheet's pixel width. Nothing in `astro check`, the build or a
 * screenshot notices when a regenerated sheet gains a frame — the animation
 * would simply stop one frame early and leave the last frame's sparkles frozen
 * on every button. So the numbers are read from both sides here:
 *
 *   1. the PNG's size equals frames × frame width, at the declared height;
 *   2. every frame but the last carries ink (a hole mid-run reads as a blink);
 *   3. the last frame is empty, which is what lets the animation end in place
 *      with `forwards` and leave nothing behind;
 *   4. `global.css` names the same three numbers and carries the opt-outs.
 */

const ROOT = path.resolve(__dirname, '..', '..');
const SHEET = path.join(ROOT, 'public', 'fx', 'pixel-burst.png');
const SHEET_LIGHT = path.join(ROOT, 'public', 'fx', 'pixel-burst-light.png');
const CSS = fs.readFileSync(path.join(ROOT, 'src', 'styles', 'global.css'), 'utf8');

/** Frame geometry, asserted against the stylesheet below. */
const FRAME_W = 78;
const FRAME_H = 88;
const FRAMES = 23;
/** The effect's pivot inside a cropped frame (pixelfx `meta.origin` 56,94 minus the crop at 20,13). */
const PIVOT_X = 36;
const PIVOT_Y = 81;

const sheet = PNG.sync.read(fs.readFileSync(SHEET));
const sheetLight = PNG.sync.read(fs.readFileSync(SHEET_LIGHT));

/** How many pixels of a frame carry any alpha. */
function ink(frame: number, png: Bitmap = sheet): number {
  let n = 0;
  for (let y = 0; y < FRAME_H; y++) {
    for (let x = 0; x < FRAME_W; x++) {
      const px = (frame * FRAME_W + x);
      if (png.data[(y * png.width + px) * 4 + 3] > 0) n++;
    }
  }
  return n;
}

describe('pixel burst sheet', () => {
  it('is the sheet the stylesheet sizes: frames × frame width, at one frame tall', () => {
    expect(sheet.width).toBe(FRAMES * FRAME_W);
    expect(sheet.height).toBe(FRAME_H);
  });

  it('draws something in every frame but the last', () => {
    const empty = Array.from({ length: FRAMES }, (_, i) => (ink(i) === 0 ? i : -1)).filter(
      (i) => i >= 0,
    );
    expect(empty, 'frames with no ink — the burst blinks mid-run').toEqual([FRAMES - 1]);
  });

  it('starts on the flash and ends clean', () => {
    // The flash is a white core: frame 0 must carry a near-white pixel, or the
    // sheet was regenerated with a palette whose brightest step is not light.
    const first = ink(0);
    expect(first).toBeGreaterThan(1000);
    let brightest = 0;
    for (let x = 0; x < FRAME_W; x++) {
      for (let y = 0; y < FRAME_H; y++) {
        const i = (y * sheet.width + x) * 4;
        if (sheet.data[i + 3] > 200) {
          brightest = Math.max(brightest, sheet.data[i], sheet.data[i + 1], sheet.data[i + 2]);
        }
      }
    }
    expect(brightest).toBeGreaterThan(240);
    expect(ink(FRAMES - 1)).toBe(0);
  });
});

describe('pixel burst sheet for the light theme', () => {
  it('is the same sheet shape, so the stylesheet can swap only the image', () => {
    expect(sheetLight.width).toBe(FRAMES * FRAME_W);
    expect(sheetLight.height).toBe(FRAME_H);
  });

  it('carries no near-white ink — cream would swallow it', () => {
    // The effect draws its flash, cross and fast ring with a hard-coded WHITE
    // that `palette` cannot reach, so the light sheet is post-processed in
    // `scripts/pixel-burst-sheet.mjs`. If a regeneration drops that pass, frame
    // 0 becomes a white blob on #f4efca and the burst looks like nothing
    // happened — the build stays green, only this catches it.
    let nearWhite = 0;
    for (let i = 0; i < sheetLight.data.length; i += 4) {
      if (sheetLight.data[i + 3] < 200) continue;
      if (Math.min(sheetLight.data[i], sheetLight.data[i + 1], sheetLight.data[i + 2]) > 200) {
        nearWhite++;
      }
    }
    expect(nearWhite).toBe(0);
  });

  it('reads as ink, not as a pale glow', () => {
    let sum = 0;
    let n = 0;
    for (let x = 0; x < FRAME_W; x++) {
      for (let y = 0; y < FRAME_H; y++) {
        const i = (y * sheetLight.width + x) * 4;
        if (sheetLight.data[i + 3] > 200) {
          sum += (sheetLight.data[i] + sheetLight.data[i + 1] + sheetLight.data[i + 2]) / 3;
          n++;
        }
      }
    }
    expect(n).toBeGreaterThan(100);
    expect(sum / n, 'the reversed ramp did not make the flash dark').toBeLessThan(150);
    expect(ink(FRAMES - 1, sheetLight)).toBe(0);
  });
});

describe('pixel burst stylesheet', () => {
  /** The rule block that carries the sheet, so the assertions cannot match elsewhere. */
  const block = (() => {
    const at = CSS.indexOf("url('/fx/pixel-burst.png')");
    expect(at, 'global.css no longer references the sheet').toBeGreaterThan(-1);
    const from = CSS.lastIndexOf('[data-pixel-burst]::after {', at);
    return CSS.slice(from, CSS.indexOf('}', at) + 1);
  })();

  it('sizes the sheet at 1:1 and steps once per frame', () => {
    expect(block).toContain(`${FRAMES * FRAME_W}px ${FRAME_H}px`);
    expect(CSS).toContain(`animation: pixel-burst 1.15s steps(${FRAMES}) forwards`);
    expect(CSS).toContain(`background-position: -${FRAMES * FRAME_W}px 0`);
  });

  it('places the frame box on the button centre', () => {
    // The sheet is cropped to the burst's ink, so the effect's pivot is not the
    // frame's middle: its origin (the floor it draws from) sits 36px in and 81px
    // down. The box is therefore pulled 36px left of centre and (81 − 30)px up,
    // which is what puts the flash on the pill instead of above it. Changing
    // either offset moves the burst off the button; nothing else fails.
    expect(block).toContain(`calc(50% - ${PIVOT_X}px)`);
    expect(block).toContain(`calc(50% - ${PIVOT_Y - 30}px)`);
    expect(block).toContain(`inline-size: ${FRAME_W}px`);
    expect(block).toContain(`block-size: ${FRAME_H}px`);
  });

  it('turns itself off where motion is not wanted', () => {
    const off = CSS.slice(CSS.indexOf('@media print, (forced-colors: active)'));
    expect(off).toContain('prefers-reduced-motion: reduce');
    expect(off).toContain('[data-pixel-burst]::after');
  });

  it('gives the light theme the ink sheet rather than hiding the burst', () => {
    const at = CSS.indexOf('[data-theme="light"] [data-pixel-burst]::after {');
    expect(at, 'the light theme lost its burst rule').toBeGreaterThan(-1);
    const rule = CSS.slice(at, CSS.indexOf('}', at) + 1);
    expect(rule).toContain("background-image: url('/fx/pixel-burst-light.png')");
    expect(rule, 'the light theme is switching the burst off again').not.toContain('display: none');
  });
});
