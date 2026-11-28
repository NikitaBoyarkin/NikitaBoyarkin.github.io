/**
 * The homepage's 3D graph: sections as nodes, their relations as edges.
 *
 * Owner's call (2026-11-28): the «Граф» state of `/` is a graph, not an
 * isometric board of tiles — the point is to see how the sections connect. The
 * flat grid stays the server-rendered state; this module owns the 3D state's
 * geometry only, so the same functions run at build time (SSR markup) and in the
 * browser (drag rotation), and the two cannot disagree.
 *
 * Pure: imports only the section registry, never `astro:content`. The weights of
 * the *derived* edges need the link index, so they are built in the sibling
 * `rpg-graph-data.ts` and handed in here.
 *
 * Two rules keep the picture honest (`claim-mechanism.md`):
 *   · an edge exists only where a mechanism does — a real cross-link between
 *     entries, or a page that is built from another section's collection;
 *   · every edge carries a one-line `why`, printed in the node's hover card.
 */
import { SECTIONS, type SectionKey } from './sections';

export type GraphEdgeKind = 'link' | 'composition' | 'navigation';

export interface SectionEdge {
  from: SectionKey;
  to: SectionKey;
  /** `link` = counted cross-links, `composition` = the page is built from that
   *  collection, `navigation` = `/navigation/` lists the section. */
  kind: GraphEdgeKind;
  /** 0..1 — line thickness. */
  weight: number;
  why: { ru: string; en: string };
}

export interface SectionPoint {
  key: SectionKey;
  x: number;
  y: number;
  z: number;
}

export interface Camera {
  yaw: number;
  pitch: number;
  /** Perspective distance in world units. Larger = flatter. */
  focus: number;
}

export interface Projected {
  /** Projected world x (already perspective-divided). */
  x: number;
  /** Projected world y. */
  y: number;
  /** Depth after rotation; positive = farther from the camera. */
  depth: number;
  /** Node scale for this depth (1 at `depth === 0`). */
  scale: number;
}

/** Every section except `home`: the reader is already standing on it. */
export const GRAPH_NODES: readonly SectionKey[] = SECTIONS.map((section) => section.key).filter(
  (key) => key !== 'home',
);

/** The centre. `/navigation/` is rendered from `SECTIONS` itself, so «the map of
 *  every section» is a real hub rather than a decorative one. */
export const GRAPH_ROOT: SectionKey = 'navigation';

/** Shell radii in world units: 0 = the root, 1 = the busiest sections.
 *  Two shells, because one sphere of thirteen nodes has no readable hierarchy. */
export const SHELL_RADII = [0, 1.3, 1.95] as const;
export const INNER_SHELL_CAPACITY = 6;

/** Fibonacci-sphere longitude step: equal-area points without randomness. */
export const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

export const CAMERA: Camera = { yaw: 0.55, pitch: 0.28, focus: 9 };

/** Percent of the scene box per unit of projected radius. The outermost shell
 *  (1.95) lands within about 24–76% of the box at this camera, so a 4.25rem node
 *  on a 44rem box never crosses the edge; `rpg-graph.test.ts` asserts the 12–88%
 *  envelope so a wider spread or a new shell turns red instead of clipping. */
export const SPREAD = 16;

/** Scene coordinates in the SVG's 0..100 space (the scene box is square). */
export const sceneX = (p: Projected): number => 50 + p.x * SPREAD;
export const sceneY = (p: Projected): number => 50 + p.y * SPREAD;

export const edgePairKey = (a: string, b: string): string => [a, b].sort().join('|');

/** Yaw around the vertical axis, then pitch around the horizontal one. */
export function project(
  point: { x: number; y: number; z: number },
  camera: Camera = CAMERA,
): Projected {
  const cy = Math.cos(camera.yaw);
  const sy = Math.sin(camera.yaw);
  const cp = Math.cos(camera.pitch);
  const sp = Math.sin(camera.pitch);
  const x1 = point.x * cy - point.z * sy;
  const z1 = point.x * sy + point.z * cy;
  const y1 = point.y * cp - z1 * sp;
  const z2 = point.y * sp + z1 * cp;
  const scale = camera.focus / (camera.focus + z2);
  return { x: x1 * scale, y: y1 * scale, depth: z2, scale };
}

/**
 * The declared edges — the ones no content link can produce.
 *
 * Each `why` names its mechanism; `tests/lib/rpg-graph.test.ts` binds the
 * content-backed ones to the code that builds the page, so an edge cannot
 * outlive the collection it claims.
 */
export function structuralEdges(): SectionEdge[] {
  const edges: SectionEdge[] = [];

  for (const key of GRAPH_NODES) {
    if (key === GRAPH_ROOT) continue;
    edges.push({
      from: GRAPH_ROOT,
      to: key,
      kind: 'navigation',
      weight: 0.35,
      why: { ru: 'перечислен на /navigation/', en: 'listed on /navigation/' },
    });
  }

  const composition: [SectionKey, SectionKey[], SectionEdge['why']][] = [
    [
      'graph',
      ['projects', 'writing', 'glossary'],
      { ru: 'граф собран из этих коллекций', en: 'the graph is built from these collections' },
    ],
    [
      'explorer',
      ['projects', 'writing', 'glossary', 'library'],
      { ru: 'фасеты по этим коллекциям', en: 'facets over these collections' },
    ],
    [
      'topics',
      ['projects', 'writing'],
      { ru: 'подборки группируют эти коллекции', en: 'collections grouped into topics' },
    ],
    [
      'demos',
      ['projects'],
      { ru: 'доски на данных проектов', en: 'boards on project data' },
    ],
    [
      'talks',
      ['projects'],
      {
        ru: 'программу собирает кейс mm-program-page',
        en: 'the programme is assembled by the mm-program-page case',
      },
    ],
  ];

  for (const [from, targets, why] of composition) {
    for (const to of targets) edges.push({ from, to, kind: 'composition', weight: 0.5, why });
  }

  return edges;
}

/** Stable order: rank by kind, then by key. Keeps build output byte-identical. */
const KIND_RANK: Record<GraphEdgeKind, number> = { link: 0, composition: 1, navigation: 2 };

export function sortEdges(edges: readonly SectionEdge[]): SectionEdge[] {
  return [...edges].sort(
    (a, b) =>
      KIND_RANK[a.kind] - KIND_RANK[b.kind] ||
      a.from.localeCompare(b.from) ||
      a.to.localeCompare(b.to),
  );
}

/**
 * Deterministic 3D placement: the root at the origin, the rest on two shells by
 * degree (busiest nearest), spread with the golden angle. No force simulation —
 * the page is static, and a layout that changes between builds would make the
 * built HTML untestable.
 */
export function layoutSectionGraph(edges: readonly SectionEdge[]): SectionPoint[] {
  const degree = new Map<SectionKey, number>(GRAPH_NODES.map((key) => [key, 0]));
  for (const edge of edges) {
    degree.set(edge.from, (degree.get(edge.from) ?? 0) + 1);
    degree.set(edge.to, (degree.get(edge.to) ?? 0) + 1);
  }

  const points: SectionPoint[] = [{ key: GRAPH_ROOT, x: 0, y: 0, z: 0 }];
  const rest = GRAPH_NODES.filter((key) => key !== GRAPH_ROOT).sort(
    (a, b) => (degree.get(b) ?? 0) - (degree.get(a) ?? 0) || a.localeCompare(b),
  );

  let cursor = 0;
  for (let shell = 1; shell < SHELL_RADII.length && cursor < rest.length; shell += 1) {
    const radius = SHELL_RADII[shell];
    const remaining = rest.length - cursor;
    const count = shell === 1 ? Math.min(INNER_SHELL_CAPACITY, remaining) : remaining;
    for (let i = 0; i < count; i += 1, cursor += 1) {
      const key = rest[cursor];
      // Even-area latitude, golden-angle longitude — the Fibonacci sphere.
      const phi = Math.acos(1 - (2 * (i + 0.5)) / count);
      const theta = GOLDEN_ANGLE * (i + shell);
      points.push({
        key,
        x: radius * Math.sin(phi) * Math.cos(theta),
        y: radius * Math.cos(phi),
        z: radius * Math.sin(phi) * Math.sin(theta),
      });
    }
  }

  return points;
}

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
