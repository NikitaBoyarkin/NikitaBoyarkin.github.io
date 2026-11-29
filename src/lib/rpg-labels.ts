/**
 * Label placement for the homepage section graph — the half of the geometry
 * that reasons about text boxes rather than the sphere.
 *
 * Split out of `rpg-graph.ts` (2026-11-29) to keep that module under the size
 * budget; it imports nothing from it, so the dependency runs one way.
 */

/* ---------------------------------------------------------------------------
 * Label placement
 *
 * A label hung straight under its node is covered by whichever node the camera
 * puts in front of it (measured 2026-11-28 on the built page: six labels behind
 * a foreign circle at the default camera, three label-on-label after a drag).
 * `placeLabels()` picks, per node, the first of 16 directions on the nearest of
 * seven distance rings whose label box is clear of every circle and every label
 * already placed. Pure and deterministic, so the build and the drag frame
 * cannot disagree.
 *
 * Units are scene percent: the scene box is `44rem` square and a node is a
 * `3.75rem` circle, box and all. `tests/lib/rpg-graph.test.ts` reads both back
 * out of the stylesheet — the node box used to be 4.25rem around a 3.75rem card,
 * which drew every circle 4px off its coordinate and stretched every label
 * offset by 4.25/3.75.
 * ------------------------------------------------------------------------- */

export const SCENE_REM = 44;
export const NODE_REM = 3.75;
export const LABEL_MAX_REM = 7.5;
/** `font-size: 0.75rem` × `line-height: 1.2`. */
export const LABEL_LINE_REM = 0.9;
/** Node box ÷ scene box — the stylesheet divides its offset by it. */
export const SCENE_NODE_RATIO = SCENE_REM / NODE_REM;
/** Circle radius in scene percent at `scale: 1`. */
export const NODE_RADIUS_PCT = (NODE_REM / 2 / SCENE_REM) * 100;
/** Clear space between a circle edge and a label box, in scene percent. */
export const LABEL_GAP_PCT = (0.4 / SCENE_REM) * 100;

const pct = (rem: number): number => (rem / SCENE_REM) * 100;

/** Mean glyph width in em, used only to reserve a box — the browser wraps the
 *  real text inside it. Measured on the built page: 0.60 em/char for a long
 *  Cyrillic label, 0.68 for a four-letter one, so 0.72 is a margin over both. */
const CHAR_EM = 0.72;
/** A space, in em, so a two-word label wraps where the browser wraps it. */
const SPACE_EM = 0.25;

/** The space a label needs at `scale: 1`, in scene percent. Greedy word wrap at
 *  `LABEL_MAX_REM`, which is what the box does once it is `max-content`. */
export function labelBox(text: string): { w: number; h: number } {
  const max = LABEL_MAX_REM;
  const width = (word: string): number => word.length * 0.75 * CHAR_EM;
  const space = 0.75 * SPACE_EM;
  let lines = 1;
  let line = 0;
  let widest = 0;
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const wordWidth = width(word);
    const next = line === 0 ? wordWidth : line + space + wordWidth;
    if (next > max && line > 0) {
      widest = Math.max(widest, line);
      lines += 1;
      line = wordWidth;
    } else {
      line = next;
    }
  }
  widest = Math.max(widest, line);
  return { w: pct(Math.min(widest, max)), h: pct(lines * LABEL_LINE_REM) };
}

/** A node as the projection hands it to the DOM: scene percent, plus the
 *  perspective `scale` its whole box is multiplied by. */
export interface GraphNodeView {
  key: string;
  x: number;
  y: number;
  scale: number;
  depth: number;
}

export interface LabelPlacement {
  /** Scene percent from the node's centre to the label's centre. */
  dx: number;
  dy: number;
}

/** Below first — the reading position a label is expected in — then above, right
 *  and left, then the remaining twelve rays of a 22.5° sweep, so a node wedged
 *  between two neighbours finds a slot at 45° instead of jumping to a far ring. */
const DIRECTION_TURNS = [0, 8, 4, 12, 1, 2, 3, 5, 6, 7, 9, 10, 11, 13, 14, 15];
const DIRECTIONS: readonly (readonly [number, number])[] = DIRECTION_TURNS.map(
  (turn): readonly [number, number] => {
    const angle = (turn / 16) * Math.PI * 2;
    return [Math.sin(angle), Math.cos(angle)];
  },
);

/** Distance rings in circle-radius units. The inner shell projects into a small
 *  blob at this camera (`navigation`, `graph`, `library` land within 8% of each
 *  other), so a label in the core has to step past a neighbour rather than sit
 *  beside it. Nearest ring first, so a free label stays attached to its dot. */
const REACH_STEPS = [1, 1.6, 2.4, 3.4, 4.6, 6, 8] as const;

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Intersection area — 0 when the boxes only touch. */
const boxOverlap = (a: Box, b: Box): number => {
  const ox = Math.min(a.x + a.w / 2, b.x + b.w / 2) - Math.max(a.x - a.w / 2, b.x - b.w / 2);
  const oy = Math.min(a.y + a.h / 2, b.y + b.h / 2) - Math.max(a.y - a.h / 2, b.y - b.h / 2);
  return ox > 0 && oy > 0 ? ox * oy : 0;
};

/** Squared penetration depth, not the exact lens area: this only ranks
 *  candidates when none is free. */
const circleOverlap = (a: Box, c: { x: number; y: number; r: number }): number => {
  const nx = Math.min(Math.max(c.x, a.x - a.w / 2), a.x + a.w / 2);
  const ny = Math.min(Math.max(c.y, a.y - a.h / 2), a.y + a.h / 2);
  const gap = c.r - Math.hypot(c.x - nx, c.y - ny);
  return gap > 0 ? gap * gap : 0;
};

/**
 * Nearest node first: it is the largest and the most legible, so it gets its
 * preferred direction. `texts` is keyed by node; a node without text (the
 * slotted «Найм», whose label sits inside its circle) is not placed but still
 * blocks.
 */
export function placeLabels(
  nodes: readonly GraphNodeView[],
  texts: ReadonlyMap<string, string>,
): Map<string, LabelPlacement> {
  const circles = nodes.map((node) => ({
    x: node.x,
    y: node.y,
    // A hair wider than the drawn circle: the render rounds `--ldx`/`--gs` to
    // three decimals, and a label that clears by a tenth of a pixel still reads
    // as touching. `collisions()` in the test uses the true radius, so the
    // resolver is strictly stricter than the check.
    r: (NODE_RADIUS_PCT + pct(0.15)) * node.scale,
  }));
  const order = [...nodes].sort((a, b) => a.depth - b.depth || a.key.localeCompare(b.key));
  const placed: Box[] = [];
  const result = new Map<string, LabelPlacement>();

  for (const node of order) {
    const text = texts.get(node.key);
    if (text == null) continue;
    const raw = labelBox(text);
    const w = raw.w * node.scale;
    const h = raw.h * node.scale;
    const r = NODE_RADIUS_PCT * node.scale;
    const gap = LABEL_GAP_PCT * node.scale;

    let best: { box: Box; dx: number; dy: number; score: number } | null = null;
    for (const step of REACH_STEPS) {
      for (const [ux, uy] of DIRECTIONS) {
        // The box edge touches the circle's tangent in this direction.
        const reach = (r + gap) * step + Math.abs(ux) * (w / 2) + Math.abs(uy) * (h / 2);
        // Inside the square scene, so a corner label is never clipped.
        const dx = Math.min(100 - w / 2 - node.x, Math.max(w / 2 - node.x, ux * reach));
        const dy = Math.min(100 - h / 2 - node.y, Math.max(h / 2 - node.y, uy * reach));
        const box = { x: node.x + dx, y: node.y + dy, w, h };

        let score = 0;
        for (const circle of circles) score += circleOverlap(box, circle);
        for (const other of placed) score += boxOverlap(box, other);
        if (score === 0) {
          best = { box, dx, dy, score };
          break;
        }
        if (!best || score < best.score) best = { box, dx, dy, score };
      }
      if (best?.score === 0) break;
    }

    if (!best) continue;
    placed.push(best.box);
    result.set(node.key, { dx: best.dx, dy: best.dy });
  }

  return result;
}
