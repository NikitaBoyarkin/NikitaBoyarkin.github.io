/**
 * The homepage's 3D graph: sections as nodes, their relations as edges.
 *
 * Owner's call (2026-11-28): the «Включить 3D» state of `/` is a graph, not an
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
export const SHELL_RADII = [0, 1.05, 1.95] as const;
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
