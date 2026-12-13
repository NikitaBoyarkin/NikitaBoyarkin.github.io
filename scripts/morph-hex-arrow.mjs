#!/usr/bin/env node
/**
 * Morph: NB hexagon mark → ↗ arrow icon, rendered without After Effects.
 *
 * Implements the geometry of design-plans/morph-studio-hex-to-arrow*.md:
 *   - `two`    — 3 rhombi → 3 bars (drevko + two legs) + 3 cream ribbons, 4↔4 pairs
 *   - `single` — 12-vertex hexagon → 12-vertex arrow silhouette
 * Aspects: 9:16 (1080×1920) and 16:9 (1920×1080, every coordinate ×1.5 about the new centre).
 *
 * Output: outputs/2026-12-07/morph-hex-arrow/
 *   frames/…/f_000.png … (alpha)  ,  *.mov (ProRes 4444 + alpha)  ,  *.mp4 (on cream)  ,  contact.png
 *
 * Deviations from the AE plan, deliberate and documented next to the render
 * (outputs/2026-12-07/morph-hex-arrow/README.md):
 *   - no Shape Path Bounce / Offset — eased interpolation only;
 *   - the plan's six single-layer pins are NOT realisable at 12↔12 (corner 0→A1
 *     plus corner 2→A2 squeezes 1/6 of the hexagon's perimeter into 1/12 of the
 *     arrow's, leaving the corner-1 midpoint nowhere to land). Warping the contour
 *     instead samples the arrow too coarsely and eats its thin arms. So the
 *     single-layer blend pairs 240 arc-length samples index-to-index, both
 *     contours clockwise from their own first vertex — monotone, so no folding;
 *   - the two-layer pairs are 4↔4 and exact, with the bar's point list rotated to
 *     the shortest travel (measured 187 / 139 / 285 px);
 *   - a solid plate blended into a two-armed glyph thins in the middle (measured:
 *     149 649 → 51 438 → 48 985 px²). That is the shape pair, not a bug.
 */
import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync, rmSync, statSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';

const ROOT = resolve(import.meta.dirname, '..');
const OUT = resolve(ROOT, 'outputs/2026-12-07/morph-hex-arrow');
const FONT = resolve(ROOT, 'public/fonts/inter-latin.woff2');

const BLUE = '#1400c3';
const CREAM = '#f8f2d8';
const MONO = '#ff4e02';

const FPS = 60;
const HOLD = 30;
const MORPH = 30;
const STAGGER_STEP = 2; // frames of delay between plates, farthest first
const TOTAL = HOLD * 2 + MORPH; // 90

/** Master layout. 9:16 is the plan's frame; 16:9 is that layout ×1.5 about a new centre. */
const LAYOUTS = [
  { id: '9x16', W: 1080, H: 1920, cx: 540, cy: 960, s: 1, fps: 60 },
  { id: '16x9', W: 1920, H: 1080, cx: 960, cy: 540, s: 1.5, fps: 60 },
];

// ---------------------------------------------------------------- geometry
const rad = (d) => (d * Math.PI) / 180;
const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

/** Plan coordinates → this layout (×s about (540,960), then moved to the new centre). */
function place(p, L) {
  return [L.cx + L.s * (p[0] - 540), L.cy + L.s * (p[1] - 960)];
}

/** Flat-top hexagon, clockwise from the left vertex (brand.ts hexPointsFlat order). */
function hexCorners(L) {
  const r = 240 * L.s;
  return Array.from({ length: 6 }, (_, k) => {
    const a = rad(180 + 60 * k);
    return [L.cx + r * Math.cos(a), L.cy + r * Math.sin(a)];
  });
}

/** Corner, midpoint, corner, midpoint… — the plan's 12-vertex hexagon. */
function hex12(L) {
  const c = hexCorners(L);
  const out = [];
  for (let k = 0; k < 6; k++) out.push(c[k], mid(c[k], c[(k + 1) % 6]));
  return out;
}

/** The site's ↗ (ArrowMorph.astro:21) as the plan's 12-point target: north_east ×26, reversed. */
function arrowPts(L) {
  const k = 26 * L.s;
  const git = (x, y) => [L.cx + (x - 11) * k, L.cy + (y - 13) * k];
  const raw = [
    [9, 5], [9, 7], [15.59, 7], [3, 19.59], [4.41, 21], [17, 8.41], [17, 15], [19, 15], [19, 5],
  ].map(([x, y]) => git(x, y));
  const rev = [raw[0], raw[8], raw[7], raw[6], raw[5], raw[4], raw[3], raw[2], raw[1]];
  // three subdivisions so both contours carry 12 points (the AE plan's counts)
  return [rev[0], rev[1], mid(rev[1], rev[2]), rev[2], rev[3], rev[4], mid(rev[4], rev[5]),
    rev[5], rev[6], mid(rev[6], rev[7]), rev[7], rev[8]];
}

/** The three bar targets, as written in the plan (9:16), then placed into this layout. */
const BARS_9x16 = [
  // drevko: M7 17 → 17 7, width 2, butt caps, clockwise
  [[411.2132, 1131.2132], [368.7868, 1088.7868], [668.7868, 788.7868], [711.2132, 831.2132]],
  // vertical leg: M7 7 h10 v10, right half
  [[660, 840], [720, 840], [720, 1140], [660, 1140]],
  // horizontal leg: left half
  [[390, 780], [720, 780], [720, 840], [390, 840]],
];

// ---------------------------------------------------------------- maths
function shoelace(pts) {
  let a = 0;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    const q = pts[(i + 1) % pts.length];
    a += p[0] * q[1] - q[0] * p[1];
  }
  return { area: Math.abs(a) / 2, clockwise: a > 0 };
}

function perimeter(pts) {
  let d = 0;
  for (let i = 0; i < pts.length; i++) d += Math.hypot(...sub(pts[(i + 1) % pts.length], pts[i]));
  return d;
}

const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];

const cross2 = (u, v) => u[0] * v[1] - u[1] * v[0];

/** Distances between the two pairs of opposite edges of a quad: [long side, short side]. */
function quadWidths(pts) {
  const dist = (a, b, c, d) => {
    const u = sub(b, a);
    const v = sub(d, c);
    if (Math.abs(cross2(u, v)) > 1e-9) return NaN; // not parallel → not a rectangle
    return Math.abs(cross2(u, sub(c, a))) / Math.hypot(...u);
  };
  const pairA = dist(pts[0], pts[1], pts[2], pts[3]);
  const pairB = dist(pts[1], pts[2], pts[3], pts[0]);
  return [Math.max(pairA, pairB), Math.min(pairA, pairB)];
}

/** Best cyclic offset so A[i] pairs with B[i+k] — kills a half-lap correspondence twist. */
function alignOffset(A, B) {
  let best = 0;
  let bestCost = Infinity;
  for (let k = 0; k < B.length; k++) {
    let cost = 0;
    for (let i = 0; i < A.length; i++) {
      const b = B[(i + k) % B.length];
      cost += (A[i][0] - b[0]) ** 2 + (A[i][1] - b[1]) ** 2;
      if (cost > bestCost) break;
    }
    if (cost < bestCost) {
      bestCost = cost;
      best = k;
    }
  }
  return best;
}

/** Signed area of the fan from pts[0]. Equals the shoelace area for a simple
 *  polygon; the gap from it is twice the signed area of the folded region. */
function signedTriangleSum(pts) {
  const p0 = pts[0];
  let s = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    s += cross2(sub(pts[i], p0), sub(pts[i + 1], p0));
  }
  return s / 2;
}

/** Do any two non-adjacent edges of the polygon cross? */
function selfIntersects(pts) {
  const n = pts.length;
  const segIsect = (p1, p2, p3, p4) => {
    const d = (a, b, c) => cross2(sub(b, a), sub(c, a));
    const d1 = d(p3, p4, p1);
    const d2 = d(p3, p4, p2);
    const d3 = d(p1, p2, p3);
    const d4 = d(p1, p2, p4);
    return ((d1 > 0) !== (d2 > 0)) && ((d3 > 0) !== (d4 > 0));
  };
  for (let i = 0; i < n; i++) {
    for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue;
      if (segIsect(pts[i], pts[(i + 1) % n], pts[j], pts[(j + 1) % n])) return true;
    }
  }
  return false;
}

/** Equal-arc-length resample of a closed polygon, starting at pts[0]. */
function resample(pts, n) {
  const seg = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    seg.push({ a, b, len: Math.hypot(...sub(b, a)) });
  }
  const total = seg.reduce((s, x) => s + x.len, 0);
  const out = [];
  let si = 0;
  let walked = 0;
  for (let i = 0; i < n; i++) {
    const target = (i / n) * total;
    while (si < seg.length - 1 && walked + seg[si].len < target) {
      walked += seg[si].len;
      si++;
    }
    const t = seg[si].len === 0 ? 0 : (target - walked) / seg[si].len;
    out.push(lerp(seg[si].a, seg[si].b, t));
  }
  return out;
}

/** Inset a convex polygon by d: shift every edge inward, intersect consecutive lines. */
function insetPoly(pts, d) {
  const n = pts.length;
  const lines = [];
  for (let i = 0; i < n; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % n];
    const L = Math.hypot(...sub(b, a));
    const u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
    // inward normal: clockwise in screen coords (y down) → (−u.y, u.x) points inside
    const nrm = [-u[1], u[0]];
    const sign = shoelace(pts).clockwise ? 1 : -1;
    lines.push({ p: [a[0] + nrm[0] * d * sign, a[1] + nrm[1] * d * sign], u });
  }
  const cross = (a, b) => a[0] * b[1] - a[1] * b[0];
  return lines.map((l, i) => {
    const m = lines[(i + 1) % n];
    const den = cross(l.u, m.u);
    const t = cross(sub(m.p, l.p), m.u) / den;
    return [l.p[0] + l.u[0] * t, l.p[1] + l.u[1] * t];
  });
}

/** cubic-bezier(.42,0,.58,1) — the plan's 60 % / 60 % speed, no overshoot. */
function ease(x, cp = [0.42, 0, 0.58, 1]) {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const [x1, y1, x2, y2] = cp;
  const bx = (t) => 3 * (1 - t) ** 2 * t * x1 + 3 * (1 - t) * t ** 2 * x2 + t ** 3;
  const by = (t) => 3 * (1 - t) ** 2 * t * y1 + 3 * (1 - t) * t ** 2 * y2 + t ** 3;
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 24; i++) {
    const m = (lo + hi) / 2;
    if (bx(m) < x) lo = m;
    else hi = m;
  }
  return by((lo + hi) / 2);
}

const path = (pts) => `M${pts.map((p) => `${p[0].toFixed(2)},${p[1].toFixed(2)}`).join('L')}Z`;
const morph = (a, b, t) => a.map((p, i) => lerp(p, b[i], t));

// ---------------------------------------------------------------- scenes
/** Best cyclic rotation of `tgt` for pairing with `src` — rotation only, so the
 *  traversal order and orientation are untouched and no fold can be introduced. */
function bestRotation(src, tgt) {
  let best = 0;
  let bestCost = Infinity;
  for (let k = 0; k < tgt.length; k++) {
    let cost = 0;
    for (let i = 0; i < src.length; i++) {
      const t = tgt[(i + k) % tgt.length];
      cost += (src[i][0] - t[0]) ** 2 + (src[i][1] - t[1]) ** 2;
    }
    if (cost < bestCost) {
      bestCost = cost;
      best = k;
    }
  }
  return { k: best, cost: bestCost };
}

function twoLayerScene(L) {
  const corners = hexCorners(L);
  const C = [L.cx, L.cy];
  const rh = [
    [C, corners[0], corners[1], corners[2]],
    [C, corners[2], corners[3], corners[4]],
    [C, corners[4], corners[5], corners[0]],
  ];
  const crh = rh.map((q) => q.map((p) => lerp(C, p, 0.92)));
  const bars = BARS_9x16.map((b) => b.map((p) => place(p, L)));
  const inset = 19.2 * L.s;
  const cbar = bars.map((b) => insetPoly(b, inset));
  const travel = [];
  const pairs = rh.map((q, i) => {
    const { k, cost } = bestRotation(q, bars[i]);
    const rot = (pts) => pts.map((_, j) => pts[(j + k) % pts.length]);
    travel.push(Math.sqrt(cost / q.length));
    return { blue: [q, rot(bars[i])], cream: [crh[i], rot(cbar[i])], delay: 0 };
  });
  // Stagger: the plate that travels farthest leaves first, so the three pieces
  // read as a sequence rather than as one simultaneous tear.
  const order = travel.map((d, i) => [d, i]).sort((a, b) => b[0] - a[0]);
  order.forEach(([, i], rank) => { pairs[i].delay = rank * STAGGER_STEP; });
  return { pairs, inset, bars, travel };
}

/** Normalized cumulative arc length of a closed polygon: t[0] = 0. */
function arcParams(pts) {
  const n = pts.length;
  const seg = [];
  let total = 0;
  for (let i = 0; i < n; i++) {
    const l = Math.hypot(...sub(pts[(i + 1) % n], pts[i]));
    seg.push(l);
    total += l;
  }
  const t = [0];
  for (let i = 1; i < n; i++) t.push(t[i - 1] + seg[i - 1] / total);
  return { t, total };
}

/** Point on a closed polygon at normalized arc parameter s ∈ [0,1). */
function pointAt(pts, s) {
  const { t } = arcParams(pts);
  const n = pts.length;
  const x = ((s % 1) + 1) % 1;
  let i = n - 1;
  for (let k = 0; k < n; k++) if (t[k] <= x) i = k;
  const t0 = t[i];
  const t1 = i === n - 1 ? 1 : t[i + 1];
  const span = t1 - t0 || 1;
  return lerp(pts[i], pts[(i + 1) % n], (x - t0) / span);
}

/** The plan's six pins are not realisable at 12↔12: pin `corner 0 → A1` together
 *  with `corner 2 → A2` squeezes 1/6 of the hexagon's perimeter into 1/12 of the
 *  arrow's, leaving the corner-1 midpoint nowhere to land between two adjacent
 *  arrow points. Warping the contour instead samples the arrow too coarsely and
 *  eats its thin arms (measured: the ↗ came out as a fat blob).
 *
 *  So the render falls back to index pairing — both contours run clockwise and
 *  both start at their own first vertex — which is monotone (no folding) and
 *  lands the final frame on the arrow's exact vertices. What is lost is control
 *  over where each hexagon corner *travels*; the two-layer variant keeps it. */
function singleScene(L) {
  const N = 240;
  // Both contours run clockwise and start at their own first vertex (hexagon's
  // left vertex ↔ the arrow's first point), so the pairing is monotone. The
  // dense resample keeps the arrow's thin arms: at t=1 every sample lies on its
  // contour, and mid-blend there are enough points not to collapse to a sliver.
  const from = resample(hex12(L), N);
  const to = resample(arrowPts(L), N);
  return { from, to, offset: 0 };
}

/** The ↗ as two stroked segments in frame coordinates — the draw-on path. */
function arrowStrokes(L) {
  const k = 26 * L.s;
  const g = (x, y) => [L.cx + (x - 11) * k, L.cy + (y - 13) * k];
  // Three strokes, and the two arms draw outward from the corner: a bracket
  // drawn left-to-right first shows as a bare floating bar.
  return [
    { pts: [g(7, 17), g(17, 7)], len: 10 * Math.SQRT2 * k },
    { pts: [g(17, 7), g(7, 7)], len: 10 * k },
    { pts: [g(17, 7), g(17, 17)], len: 10 * k },
  ];
}

/** `draw` — the transition that does not fight the weight difference: the plate
 *  condenses while the arrow draws itself on and thickens to its final stroke.
 *  No correspondence, so no lumps, seams or holes at any frame. */
function drawFrame(L, f, opts) {
  const t = ease(Math.min(1, Math.max(0, (f - HOLD) / MORPH)));
  const letterOpacity = opts.letter ? Math.max(0, 1 - Math.max(0, Math.min(1, (f - 20) / 4))) : 0;
  const clamp01 = (x) => Math.min(1, Math.max(0, x));
  // The plate and the arrow are the same blue, so the plate must not sit on top of
  // the arrow: it collapses toward its centre while the arrow draws around it, and
  // only the last of it fades. Nothing is ever hidden and nothing is ever empty.
  const draw = ease(clamp01(t / 0.55));
  const thick = ease(clamp01((t - 0.1) / 0.7));
  const plateScale = 1 - 0.9 * ease(clamp01((t - 0.05) / 0.5));
  const plateOpacity = 1 - ease(clamp01((t - 0.35) / 0.25));
  const strokeW = 52 * L.s * thick;
  let body = '';
  if (plateOpacity > 0.001) {
    const pts = hex12(L).map((p) => lerp([L.cx, L.cy], p, plateScale));
    body += `<path d="${path(pts)}" fill="${BLUE}" stroke="${BLUE}" stroke-width="1" `
      + `fill-opacity="${plateOpacity.toFixed(3)}" stroke-opacity="${plateOpacity.toFixed(3)}"/>`;
  }
  // Shaft first, bracket after: drawn together, the bracket hangs in the air as a
  // bare L while the plate is still large.
  const progs = [ease(clamp01(t / 0.45)), ease(clamp01((t - 0.2) / 0.5)), ease(clamp01((t - 0.3) / 0.5))];
  if (strokeW > 0.01) {
    for (const [i, s] of arrowStrokes(L).entries()) {
      const d = `M${s.pts.map((p) => `${p[0].toFixed(2)},${p[1].toFixed(2)}`).join('L')}`;
      body += `<path d="${d}" fill="none" stroke="${BLUE}" stroke-width="${strokeW.toFixed(2)}" `
        + `stroke-linecap="butt" stroke-linejoin="miter" `
        + `stroke-dasharray="${s.len.toFixed(2)}" stroke-dashoffset="${(s.len * (1 - progs[i])).toFixed(2)}"/>`;
    }
  }
  const bg = opts.plate ? `<rect width="${L.W}" height="${L.H}" fill="${CREAM}"/>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${L.W}" height="${L.H}" `
    + `viewBox="0 0 ${L.W} ${L.H}">${bg}${body}${letterSvg(L, letterOpacity)}</svg>`;
}

function letterSvg(L, letterOpacity) {
  if (letterOpacity <= 0) return '';
  const boxTop = L.cy - (240 * Math.sqrt(3)) / 2 * L.s;
  const u = 4.8 * L.s; // favicon 100-unit box → this mark
  return `<text x="${L.cx}" y="${(boxTop + (64 - 6.7) * u).toFixed(2)}" font-family="Inter" `
    + `font-weight="800" font-size="${(38 * u).toFixed(2)}" letter-spacing="${(-1.5 * u).toFixed(2)}" `
    + `fill="${MONO}" fill-opacity="${letterOpacity.toFixed(3)}" text-anchor="middle">NB</text>`;
}

/** SVG for one frame. `alpha` drops the cream plate so the encoder can key it. */
function svgFrame(variant, L, f, opts) {
  if (variant === 'draw') return drawFrame(L, f, opts);
  const t = ease(Math.min(1, Math.max(0, (f - HOLD) / MORPH)));
  const letterOpacity = opts.letter ? Math.max(0, 1 - Math.max(0, Math.min(1, (f - 20) / 4))) : 0;
  const layered = variant === 'two' || variant.startsWith('plate');
  const staggered = variant.includes('stagger');
  let body = '';
  if (layered) {
    const { pairs } = twoLayerScene(L);
    // A hairline stroke of the same colour kills the 1 px anti-aliasing seam
    // between three abutting plates — without it the mark's rim shows seams.
    for (const p of pairs) {
      // Staggered: each plate gets its own window, so the three pieces leave and
      // land in sequence instead of tearing at once.
      const tp = staggered
        ? ease(Math.min(1, Math.max(0, (f - HOLD - p.delay) / (MORPH - STAGGER_STEP * 2))))
        : t;
      body += `<path d="${path(morph(p.blue[0], p.blue[1], tp))}" fill="${BLUE}" stroke="${BLUE}" stroke-width="1"/>`;
      if (variant === 'two') {
        body += `<path d="${path(morph(p.cream[0], p.cream[1], tp))}" fill="${CREAM}" stroke="${CREAM}" stroke-width="1"/>`;
      }
    }
  } else {
    const { from, to } = singleScene(L);
    body += `<path d="${path(morph(from, to, t))}" fill="${BLUE}"/>`;
  }
  const letter = letterSvg(L, letterOpacity);
  const bg = opts.plate ? `<rect width="${L.W}" height="${L.H}" fill="${CREAM}"/>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${L.W}" height="${L.H}" `
    + `viewBox="0 0 ${L.W} ${L.H}">${bg}${body}${letter}</svg>`;
}

// ---------------------------------------------------------------- checks
function verify() {
  const fails = [];
  const ok = (cond, msg) => { if (!cond) fails.push(msg); };
  const L = LAYOUTS[0];

  // hexagon: 12 points, clockwise, analytic area (3√3/2)r²
  const h = hex12(L);
  ok(h.length === 12, 'hex12 must have 12 points');
  ok(shoelace(h).clockwise, 'hexagon must be clockwise');
  const hexArea = (3 * Math.sqrt(3) / 2) * 240 ** 2;
  ok(Math.abs(shoelace(h).area - hexArea) / hexArea < 1e-6, `hexagon area ${shoelace(h).area}≠${hexArea}`);

  // three rhombi tile it exactly
  const { pairs, inset, bars } = twoLayerScene(L);
  const sum = pairs.reduce((s, p) => s + shoelace(p.blue[0]).area, 0);
  ok(Math.abs(sum - hexArea) / hexArea < 1e-9, `rhombi sum ${sum} ≠ hexagon ${hexArea}`);
  for (const p of pairs) ok(shoelace(p.blue[0]).clockwise, 'rhombus must be clockwise');

  // bars: clockwise, analytic area, and the same for every aspect
  const barArea = [424.2641 * 60, 300 * 60, 330 * 60];
  bars.forEach((b, i) => {
    ok(shoelace(b).clockwise, `bar ${i} must be clockwise`);
    ok(Math.abs(shoelace(b).area - barArea[i]) / barArea[i] < 1e-4,
      `bar ${i} area ${shoelace(b).area.toFixed(1)} ≠ ${barArea[i]}`);
  });

  // cream ribbon = w − 2·inset, measured between opposite edges (not adjacent corners)
  const ribbon = quadWidths(pairs[0].cream[1]).at(-1);
  const ribbonLength = quadWidths(pairs[0].cream[1]).at(0);
  ok(Math.abs(ribbon - (60 - 2 * inset)) < 0.05, `ribbon ${ribbon.toFixed(2)} ≠ ${60 - 2 * inset}`);
  ok(Math.abs(ribbonLength - (424.2641 - 2 * inset)) < 0.05,
    `ribbon length ${ribbonLength.toFixed(2)} ≠ ${424.2641 - 2 * inset}`);

  // 16:9 is the 9:16 layout ×1.5 — same areas scaling with s²
  const B = LAYOUTS[1];
  const b16 = twoLayerScene(B);
  ok(Math.abs(shoelace(b16.bars[0]).area / shoelace(bars[0]).area - 2.25) < 1e-6, '16:9 must be ×2.25 area');
  ok(Math.abs((B.cx + B.s * (300 - 540)) - b16.pairs[0].blue[0][1][0]) < 1e-9, '16:9 placement rule');

  // both contours must run the same way round, or the blend folds through the middle
  for (const L of LAYOUTS) {
    ok(shoelace(arrowPts(L)).clockwise, 'arrow must be clockwise');
    ok(shoelace(hex12(L)).clockwise, 'hexagon must be clockwise');
  }

  if (fails.length) {
    console.error('✗ geometry checks failed:\n  ' + fails.join('\n  '));
    process.exit(1);
  }
  console.log(`✓ geometry: hexagon ${shoelace(h).area.toFixed(0)} px², 3 rhombi tile it, `
    + `3 bars ${bars.map((b) => shoelace(b).area.toFixed(0)).join('/')} px², ribbon ${ribbon.toFixed(1)} px`);
  console.log(`  pair travel ${twoLayerScene(L).travel.map((d) => d.toFixed(0)).join(' / ')} px`);
}

// ---------------------------------------------------------------- diagnostics
/** Walk every morph frame and report a polygon that folds through itself. */
function diag() {
  const bad = [];
  let fold = 0;
  for (const L of LAYOUTS) {
    const s = singleScene(L);
    for (let f = HOLD; f <= HOLD + MORPH; f++) {
      const t = ease((f - HOLD) / MORPH);
      const p = morph(s.from, s.to, t);
      if (selfIntersects(p)) {
        const a = shoelace(p).area;
        const tri = Math.abs(signedTriangleSum(p));
        fold = Math.max(fold, a - tri);
        if (a - tri > 1) { // a real inversion, not floating-point noise at 1.5× coordinates
          bad.push(`single/${L.id}/f${f} area=${a.toFixed(1)} fold=${(a - tri).toFixed(1)}px²`);
        }
      }
    }
    const { pairs } = twoLayerScene(L);
    for (let i = 0; i < pairs.length; i++) {
      for (const layer of ['blue', 'cream']) {
        for (let f = HOLD; f <= HOLD + MORPH; f++) {
          const t = ease((f - HOLD) / MORPH);
          const p = morph(pairs[i][layer][0], pairs[i][layer][1], t);
          if (selfIntersects(p)) bad.push(`two/${L.id}/${layer}${i}/f${f}`);
        }
      }
    }
  }
  return { bad, fold };
}

// ---------------------------------------------------------------- render
async function render(variant, L, opts) {
  const dir = join(OUT, 'frames', `${variant}-${L.id}`);
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });

  const html = `<!doctype html><meta charset="utf-8"><style>
    @font-face { font-family: Inter; src: url('${pathToFileURL(FONT).href}') format('woff2'); font-weight: 100 900; }
    html,body { margin:0; padding:0; background:transparent; }
    #stage { width:${L.W}px; height:${L.H}px; }
    svg { display:block; }
  </style><div id="stage"></div>`;
  const htmlFile = join(dir, '..', `frame-${variant}-${L.id}.html`);
  writeFileSync(htmlFile, html);

  const browser = await chromium.launch({ args: ['--allow-file-access-from-files'] });
  const page = await browser.newPage({ viewport: { width: L.W, height: L.H }, deviceScaleFactor: 1 });
  await page.goto(pathToFileURL(htmlFile).href);
  await page.evaluate(() => document.fonts.ready);

  for (let f = 0; f < TOTAL; f++) {
    // eslint-disable-next-line no-await-in-loop
    await page.evaluate((svg) => {
      document.getElementById('stage').innerHTML = svg;
    }, svgFrame(variant, L, f, opts));
    // eslint-disable-next-line no-await-in-loop
    await page.screenshot({
      path: join(dir, `f_${String(f).padStart(3, '0')}.png`),
      omitBackground: true,
    });
  }
  await browser.close();
  rmSync(htmlFile, { force: true });
  return dir;
}

function ffmpeg(args) {
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...args], { stdio: 'inherit' });
}

function encode(variant, L, dir) {
  const base = join(OUT, `${variant}-${L.id}`);
  ffmpeg([
    '-framerate', String(L.fps), '-i', join(dir, 'f_%03d.png'),
    '-c:v', 'prores_ks', '-profile:v', '4444', '-pix_fmt', 'yuva444p10le', '-vendor', 'apl0',
    `${base}-alpha.mov`,
  ]);
  ffmpeg([
    '-f', 'lavfi', '-t', String(TOTAL / L.fps), '-i', `color=c=${CREAM.replace('#', '0x')}:s=${L.W}x${L.H}:r=${L.fps}`,
    '-framerate', String(L.fps), '-i', join(dir, 'f_%03d.png'),
    '-filter_complex', '[0:v][1:v]overlay=shortest=1,format=yuv420p',
    '-c:v', 'libx264', '-crf', '14', '-preset', 'slow', '-movflags', '+faststart',
    `${base}.mp4`,
  ]);
  ffmpeg([
    '-i', `${base}.mp4`,
    '-vf', `select='eq(n\\,0)+eq(n\\,15)+eq(n\\,29)+eq(n\\,35)+eq(n\\,45)+eq(n\\,59)+eq(n\\,75)+eq(n\\,89)',`
      + `scale=${Math.round(L.W / 4)}:-1,tile=8x1`,
    '-frames:v', '1', `${base}-contact.png`,
  ]);
}

// ---------------------------------------------------------------- main
const argv = process.argv.slice(2);
const only = argv.find((a) => a.startsWith('--variant='))?.split('=')[1] ?? 'both';
const variants = only === 'both' ? ['draw', 'plate', 'plate-stagger', 'two', 'single'] : [only];
const opts = { letter: !argv.includes('--no-letter'), plate: false };

mkdirSync(OUT, { recursive: true });
verify();
const bad = diag();
if (bad.bad.length) {
  console.error(`✗ ${bad.bad.length} folded frame(s): ${bad.bad.slice(0, 6).join(', ')}${bad.bad.length > 6 ? ' …' : ''}`);
  process.exit(1);
}
const off = LAYOUTS.map((L) => `${L.id}:${singleScene(L).offset}`).join(' ');
console.log(`✓ no self-intersection in ${MORPH + 1} morph frames × 2 variants × 2 aspects `
  + `(single-layer: index pairing, ${off} pins — see header note; `
  + `worst fold ${bad.fold.toFixed(2)} px²)`);

{
  const L = LAYOUTS[0];
  const s = singleScene(L);
  const mid = shoelace(morph(s.from, s.to, 0.5)).area;
  const a = shoelace(s.from).area;
  const b = shoelace(s.to).area;
  console.log(`  mid-morph area (single 9:16): ${a.toFixed(0)} → ${mid.toFixed(0)} → ${b.toFixed(0)} px² `
    + `= ${((100 * mid) / Math.min(a, b)).toFixed(0)} % of the smaller end`);
}

for (const variant of variants) {
  for (const L of LAYOUTS) {
    const t0 = Date.now();
    // eslint-disable-next-line no-await-in-loop
    const dir = await render(variant, L, opts);
    encode(variant, L, dir);
    const mb = (statSync(join(OUT, `${variant}-${L.id}.mp4`)).size / 1e6).toFixed(1);
    console.log(`✓ ${variant} ${L.id}: ${TOTAL} frames, ${((Date.now() - t0) / 1000).toFixed(1)} s, mp4 ${mb} MB`);
  }
}
console.log(`\n→ ${OUT}`);
