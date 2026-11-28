import { describe, it, expect } from 'bun:test';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { SECTIONS, type SectionKey } from '../../src/lib/sections';
import {
  CAMERA,
  GRAPH_NODES,
  GRAPH_ROOT,
  SHELL_RADII,
  edgePairKey,
  layoutSectionGraph,
  project,
  sceneX,
  sceneY,
  sortEdges,
  structuralEdges,
  type SectionEdge,
} from '../../src/lib/rpg-graph';

// The homepage's 3D state is a graph of sections (`src/lib/rpg-graph.ts`). Three
// claims make it worth showing, and each is checkable here:
//
//   1. an edge exists only where a mechanism does — this file binds the declared
//      edges to the page or script that actually builds one section out of
//      another, so an edge cannot outlive its mechanism;
//   2. the layout is a function, not a simulation: same input, same bytes, which
//      is what lets `tests/built/homepage-graph.test.ts` read `dist/`;
//   3. the projection is the one the browser replays on drag, so SSR and client
//      cannot disagree about where a node sits.

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (path: string) => readFileSync(join(ROOT, path), 'utf8');

const edges = [...structuralEdges(), ...derivedFixture()];

/** A stand-in for the link-index-derived edges, so the shape checks below also
 *  cover a `link` edge without reading collections here. */
function derivedFixture(): SectionEdge[] {
  return [
    {
      from: 'glossary',
      to: 'writing',
      kind: 'link',
      weight: 0.7,
      why: { ru: '2 перекрёстных ссылок между записями', en: '2 cross-links between entries' },
    },
  ];
}

const degrees = (list: readonly SectionEdge[]) => {
  const degree = new Map<string, number>();
  for (const edge of list) {
    degree.set(edge.from, (degree.get(edge.from) ?? 0) + 1);
    degree.set(edge.to, (degree.get(edge.to) ?? 0) + 1);
  }
  return degree;
};

describe('rpg graph — edges', () => {
  it('only connects sections that exist in the registry', () => {
    const keys = new Set<string>(SECTIONS.map((section) => section.key));
    for (const edge of edges) {
      expect(keys.has(edge.from), `${edge.from} is not a section`).toBe(true);
      expect(keys.has(edge.to), `${edge.to} is not a section`).toBe(true);
    }
  });

  it('has no self-edge and no repeated pair', () => {
    const pairs = edges.map((edge) => edgePairKey(edge.from, edge.to));
    expect(pairs.filter((pair, i) => pair.split('|')[0] === pair.split('|')[1])).toEqual([]);
    const duplicates = pairs.filter((pair, i) => pairs.indexOf(pair) !== i);
    expect(duplicates, 'two lines drawn between the same two nodes').toEqual([]);
  });

  it('mutation control: the duplicate check can go red', () => {
    const pairs = [...edges, edges[0]].map((edge) => edgePairKey(edge.from, edge.to));
    expect(pairs.filter((pair, i) => pairs.indexOf(pair) !== i)).toHaveLength(1);
  });

  it('gives every node at least one edge', () => {
    const degree = degrees(edges);
    const lonely = GRAPH_NODES.filter((key) => (degree.get(key) ?? 0) < 1);
    expect(lonely, 'a node nobody connects to is a decoration, not a section').toEqual([]);
  });

  it('centres the graph on /navigation/, which reaches every other section', () => {
    expect(GRAPH_ROOT).toBe('navigation');
    const reached = new Set(
      structuralEdges()
        .filter((edge) => edge.from === GRAPH_ROOT)
        .map((edge) => edge.to),
    );
    expect([...reached].sort()).toEqual(GRAPH_NODES.filter((key) => key !== GRAPH_ROOT).sort());
  });

  it('orders edges deterministically, links before structure', () => {
    const rank = { link: 0, composition: 1, navigation: 2 } as const;
    const sorted = sortEdges(edges);
    for (let i = 1; i < sorted.length; i += 1) {
      const previous = sorted[i - 1];
      const current = sorted[i];
      const order =
        rank[previous.kind] - rank[current.kind] ||
        previous.from.localeCompare(current.from) ||
        previous.to.localeCompare(current.to);
      expect(order, `${previous.from}→${previous.to} sorts after ${current.from}→${current.to}`).toBeLessThanOrEqual(0);
    }
    expect(sortEdges(sorted)).toEqual(sorted);
  });
});

// The declared edges name their mechanism in `why`. These are those mechanisms,
// read from disk: an edge whose page stops reading that collection turns red.
const BUILDER: Record<string, { file: string; needles: string[] }> = {
  graph: { file: 'src/pages/graph.astro', needles: ['getGraphSections'] },
  explorer: {
    file: 'src/pages/explorer-index.json.ts',
    needles: ['"projects"', '"posts"', '"glossary"', '"library"'],
  },
  topics: {
    file: 'src/pages/topics/index.astro',
    needles: ["getCollection('posts'", "getCollection('projects'"],
  },
  demos: { file: 'src/pages/demos/index.astro', needles: ["getCollection('projects'"] },
  talks: { file: 'src/components/TalksBoard.astro', needles: ['talks.json', 'programmeOrder'] },
};

/** Sections whose composition edge is backed by a section list, not by a
 *  collection name: `/graph/` calls `writing` «articles», and `/talks/` reads the
 *  synced programme. Both lists are bound by their own tests below. */
const NO_COLLECTION = new Set<SectionKey>(['graph', 'talks', 'topics', 'demos']);
const COLLECTION: Partial<Record<SectionKey, string>> = {
  projects: 'projects',
  glossary: 'glossary',
  library: 'library',
};

describe('rpg graph — declared edges name a real mechanism', () => {
  it('/navigation/ is rendered from the section registry itself', () => {
    expect(read('src/pages/navigation/index.astro')).toContain("from '../../lib/sections'");
  });

  it('every composition edge is backed by the page that builds it', () => {
    const composition = structuralEdges().filter((edge) => edge.kind === 'composition');
    expect(composition.length).toBeGreaterThan(0);
    for (const edge of composition) {
      const builder = BUILDER[edge.from];
      if (!builder) throw new Error(`${edge.from} declares no builder page`);
      const source = read(builder.file);
      const collection = COLLECTION[edge.to];
      const needles = [
        ...builder.needles,
        ...(collection && !NO_COLLECTION.has(edge.from) ? [`"${collection}"`] : []),
      ];
      for (const needle of needles) {
        expect(source, `${builder.file} no longer reads ${needle}`).toContain(needle);
      }
    }
  });

  it("the concept graph's own section list still matches the edge it declares", () => {
    expect(read('src/lib/graph.ts')).toContain('GRAPH_SECTIONS = ["projects", "glossary", "articles"]');
  });

  it('the talks programme still comes from the mm-program-page case', () => {
    expect(read('scripts/sync-talks-data.mjs')).toContain('mm-program');
    expect(read('src/lib/graph-data.ts')).toContain('p:mm-program-page');
  });
});

describe('rpg graph — layout', () => {
  const points = layoutSectionGraph(edges);

  it('places every section exactly once, the root at the origin', () => {
    expect(points.map((point) => point.key).sort()).toEqual([...GRAPH_NODES].sort());
    const root = points.find((point) => point.key === GRAPH_ROOT)!;
    expect([root.x, root.y, root.z]).toEqual([0, 0, 0]);
  });

  it('puts every other node on a declared shell', () => {
    for (const point of points) {
      if (point.key === GRAPH_ROOT) continue;
      const radius = Math.hypot(point.x, point.y, point.z);
      const shell = SHELL_RADII.slice(1).find((r) => Math.abs(radius - r) < 1e-9);
      expect(shell, `${point.key} sits at radius ${radius.toFixed(3)}, off every shell`).toBeDefined();
    }
  });

  it('is a function: two builds produce identical coordinates', () => {
    expect(layoutSectionGraph(edges)).toEqual(points);
  });

  it('mutation control: a point dragged off its shell is reported', () => {
    const broken = points.map((point) => ({ ...point, x: point.x + 0.4 }));
    const offShell = broken.filter((point) => {
      if (point.key === GRAPH_ROOT) return false;
      const radius = Math.hypot(point.x, point.y, point.z);
      return !SHELL_RADII.slice(1).some((r) => Math.abs(radius - r) < 1e-9);
    });
    expect(offShell.length).toBeGreaterThan(0);
  });
});

describe('rpg graph — projection', () => {
  it('is the rotation, then the perspective divide', () => {
    const flat = project({ x: 1, y: 2, z: 3 }, { yaw: 0, pitch: 0, focus: 9 });
    expect(flat.depth).toBeCloseTo(3, 12);
    expect(flat.scale).toBeCloseTo(9 / 12, 12);
    // Undo the divide and the point is where it started.
    expect(flat.x / flat.scale).toBeCloseTo(1, 12);
    expect(flat.y / flat.scale).toBeCloseTo(2, 12);
  });

  it('gives a node at the focus plane full scale', () => {
    expect(project({ x: 0, y: 0, z: 0 }).scale).toBe(1);
    expect(project({ x: 0, y: 0, z: 0 }).depth).toBe(0);
  });

  it('turns the scene once per 2π of yaw', () => {
    const a = project({ x: 0.7, y: -0.4, z: 1.2 }, { ...CAMERA, yaw: 0.3 });
    const b = project({ x: 0.7, y: -0.4, z: 1.2 }, { ...CAMERA, yaw: 0.3 + 2 * Math.PI });
    expect(b.x).toBeCloseTo(a.x, 9);
    expect(b.y).toBeCloseTo(a.y, 9);
    expect(b.depth).toBeCloseTo(a.depth, 9);
  });

  it('keeps every node inside the square scene box', () => {
    // The client writes these percentages straight into `left`/`top`.
    for (const point of layoutSectionGraph(edges)) {
      const projected = project(point);
      const x = sceneX(projected);
      const y = sceneY(projected);
      expect(x).toBeGreaterThan(12);
      expect(x).toBeLessThan(88);
      expect(y).toBeGreaterThan(12);
      expect(y).toBeLessThan(88);
    }
  });
});
