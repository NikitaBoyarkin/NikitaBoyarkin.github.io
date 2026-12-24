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
import type { Locale } from './i18n';
import { NODE_RADIUS_PCT } from './rpg-labels';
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
  why: Record<Locale, string>;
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
 *  Two shells, because one sphere of every section has no readable hierarchy. */
export const SHELL_RADII = [0, 1.3, 1.95] as const;
export const INNER_SHELL_CAPACITY = 6;

/** Fibonacci-sphere longitude step: equal-area points without randomness. */
export const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

export const CAMERA: Camera = { yaw: 0.55, pitch: 0.28, focus: 9 };

/** Percent of the scene box per unit of projected radius. A shell placed by
 *  `layoutSectionGraph()` is re-fitted to the box afterwards (`fitPoints()`), so
 *  this is the scale the layout is *measured* at, not the one it ends up drawn
 *  at; `rpg-graph.test.ts` asserts every circle stays inside the box, so a wider
 *  spread or a new shell turns red instead of clipping. */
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
      // `weight` is the line's thickness, and this line is texture, not signal:
      // all twelve nodes carry it, so a heavy spoke would say nothing while
      // out-weighing the four counted cross-links. Kept below every other kind.
      weight: 0.12,
      why: {
        ru: 'перечислен на /navigation/',
        en: 'listed on /navigation/',
        fr: 'listé sur /navigation/',
      },
    });
  }

  const composition: [SectionKey, SectionKey[], SectionEdge['why']][] = [
    [
      'graph',
      ['projects', 'writing', 'glossary'],
      {
        ru: 'граф собран из этих коллекций',
        en: 'the graph is built from these collections',
        fr: 'le graphe est construit à partir de ces collections',
      },
    ],
    [
      'explorer',
      ['projects', 'writing', 'glossary', 'library'],
      {
        ru: 'фасеты по этим коллекциям',
        en: 'facets over these collections',
        fr: 'facettes sur ces collections',
      },
    ],
    [
      'topics',
      ['projects', 'writing'],
      {
        ru: 'подборки группируют эти коллекции',
        en: 'collections grouped into topics',
        fr: 'les collections sont regroupées en thèmes',
      },
    ],
    [
      'demos',
      ['projects'],
      {
        ru: 'доски на данных проектов',
        en: 'boards on project data',
        fr: 'tableaux sur les données des projets',
      },
    ],
    [
      'talks',
      ['projects'],
      {
        ru: 'программу собирает кейс mm-program-page',
        en: 'the programme is assembled by the mm-program-page case',
        fr: 'le programme est assemblé par le cas mm-program-page',
      },
    ],
  ];

  for (const [from, targets, why] of composition) {
    for (const to of targets) edges.push({ from, to, kind: 'composition', weight: 0.55, why });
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
 * The seed: the root at the origin, the rest on two shells by degree (busiest
 * nearest), spread with the golden angle. No force simulation — the page is
 * static, and a layout that changes between builds would make the built HTML
 * untestable.
 *
 * This is the shape the reader would get with no further work: shells say how
 * busy a section is, but two nodes can project onto each other and the whole
 * drawing sits well inside the box. `layoutSectionGraph()` adds `relaxPoints()`
 * and `fitPoints()` on top; the shell invariant is asserted on this function.
 */
export function seedSectionGraph(edges: readonly SectionEdge[]): SectionPoint[] {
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

  // Owner's call (2026-11-29): «Найм» sits where `repo-audit` was seeded — the
  // top of the picture, the first thing the eye lands on. The two swap seats
  // rather than «Найм» simply overwriting one: both stay on a declared shell,
  // the picture keeps its density, and the swap is a permutation, so the layout
  // stays deterministic.
  const hire = points.find((point) => point.key === 'hire');
  const anchor = points.find((point) => point.key === HIRE_ANCHOR);
  if (hire && anchor) {
    [hire.x, anchor.x] = [anchor.x, hire.x];
    [hire.y, anchor.y] = [anchor.y, hire.y];
    [hire.z, anchor.z] = [anchor.z, hire.z];
  }

  return points;
}
/** The node «Найм» takes its seat from — see the swap in `seedSectionGraph()`. */
const HIRE_ANCHOR: SectionKey = 'repo-audit';

/** Clear space kept between two circles, in radii: `relaxPoints()` pushes a pair
 *  apart until their distance is this multiple of the two radii summed. */
const MIN_GAP = 1.15;
/** Each pass moves a pair by half its deficit; four passes close a cluster
 *  without the last one overshooting. */
const RELAX_PASSES = 4;
/** Percent of the scene box the drawing is fitted to. */
const FIT_TARGET = 92;
/** The perspective divide is not linear in the world coordinates, so one fit
 *  pass lands short; three converge. */
const FIT_PASSES = 3;

interface Circle {
  key: string;
  x: number;
  y: number;
  r: number;
}

/** A point as the projection draws it: scene percent, plus the radius the
 *  perspective scale gives its circle. */
const circleOf = (point: SectionPoint, camera: Camera): Circle => {
  const projected = project(point, camera);
  return {
    key: point.key,
    x: sceneX(projected),
    y: sceneY(projected),
    r: NODE_RADIUS_PCT * projected.scale,
  };
};

/**
 * Pushes overlapping circles apart in the world's x/y plane until no pair is
 * closer than `MIN_GAP` radii. Deterministic: pairs are visited in array order
 * and every move is analytic, so the build and a re-run agree byte for byte.
 *
 * Measured at the default camera only — a drag can bring two nodes onto each
 * other again, and that is accepted: the picture the reader arrives on is the
 * one that has to be legible.
 */
export function relaxPoints(
  points: readonly SectionPoint[],
  camera: Camera = CAMERA,
): SectionPoint[] {
  const out = points.map((point) => ({ ...point }));
  const circles = out.map((point) => circleOf(point, camera));

  for (let pass = 0; pass < RELAX_PASSES; pass += 1) {
    for (let i = 0; i < out.length; i += 1) {
      for (let j = i + 1; j < out.length; j += 1) {
        const a = circles[i];
        const b = circles[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const distance = Math.hypot(dx, dy);
        const wanted = MIN_GAP * (a.r + b.r);
        if (distance >= wanted) continue;
        // Two nodes projected onto the same point have no direction to push
        // along; a fixed axis keeps the result deterministic.
        const ux = distance > 1e-6 ? dx / distance : 1;
        const uy = distance > 1e-6 ? dy / distance : 0;
        const push = (wanted - distance) / 2 / SPREAD;
        out[i].x -= ux * push;
        out[i].y -= uy * push;
        out[j].x += ux * push;
        out[j].y += uy * push;
        // Keep the picture current, so the next pair is measured against where
        // this one actually went.
        circles[i] = circleOf(out[i], camera);
        circles[j] = circleOf(out[j], camera);
      }
    }
  }

  return out;
}

/**
 * Scales and centres the *world* points so the drawn circles fill `FIT_TARGET`
 * percent of the scene box and sit in its middle. World coordinates, not scene
 * ones: the client rotates the payload and replays the same `project()` +
 * `sceneX/sceneY`, so normalising here is what leaves `rpg-graph-client.ts`
 * untouched.
 */
export function fitPoints(
  points: readonly SectionPoint[],
  camera: Camera = CAMERA,
): SectionPoint[] {
  let out = points.map((point) => ({ ...point }));

  for (let pass = 0; pass < FIT_PASSES; pass += 1) {
    const circles = out.map((point) => circleOf(point, camera));
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const circle of circles) {
      // The circle, not its centre: a big near node near the edge is what clips.
      minX = Math.min(minX, circle.x - circle.r);
      maxX = Math.max(maxX, circle.x + circle.r);
      minY = Math.min(minY, circle.y - circle.r);
      maxY = Math.max(maxY, circle.y + circle.r);
    }
    const scale = FIT_TARGET / Math.max(maxX - minX, maxY - minY);
    // Scene percent → world units, and undoing this pass's own zoom, so the
    // translation survives the multiplication below.
    const shiftX = (50 - (minX + maxX) / 2) / SPREAD / scale;
    const shiftY = (50 - (minY + maxY) / 2) / SPREAD / scale;
    out = out.map((point) => ({
      key: point.key,
      x: (point.x + shiftX) * scale,
      y: (point.y + shiftY) * scale,
      z: point.z * scale,
    }));
  }

  return out;
}

/**
 * The picture the homepage draws: shells as the seed, overlapping circles
 * pushed apart, then fitted to the scene box. Pure and deterministic — same
 * edges in, same coordinates out, which is what lets the built HTML be tested.
 */
export function layoutSectionGraph(edges: readonly SectionEdge[]): SectionPoint[] {
  return fitPoints(relaxPoints(seedSectionGraph(edges)));
}

/* Label placement lives in its own module: it is a different job (text boxes,
 * not the sphere) and this file is under a size budget. Re-exported so every
 * existing import keeps working. */
export * from './rpg-labels';
