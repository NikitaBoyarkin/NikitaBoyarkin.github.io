import { describe, it, expect } from 'bun:test';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { SECTIONS, type SectionKey } from '../../src/lib/sections';
import {
  CAMERA,
  GRAPH_NODES,
  GRAPH_ROOT,
  LABEL_GAP_PCT,
  LABEL_LINE_REM,
  LABEL_MAX_REM,
  NODE_RADIUS_PCT,
  NODE_REM,
  SCENE_NODE_RATIO,
  SCENE_REM,
  SHELL_RADII,
  edgePairKey,
  labelBox,
  layoutSectionGraph,
  placeLabels,
  project,
  sceneX,
  sceneY,
  sortEdges,
  structuralEdges,
  type GraphNodeView,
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

// Labels used to hang straight under their dot, inside the node's own stacking
// context, so the nearest circle painted over them: six such collisions at the
// default camera on the built page, three label-on-label after a drag
// (measured 2026-11-28). `placeLabels()` now picks a free direction. These
// tests bind the two claims that fix rests on — a placed label touches nothing,
// and the geometry the stylesheet positions from is the geometry computed here.
// The measurement above is a browser fact, so `bun run verify:home-graph` and
// the screenshot pass are what prove the rendered result; this file proves the
// function.

const LANGUAGES = ['ru', 'en'] as const;

const sceneViews = (lang: 'ru' | 'en'): GraphNodeView[] =>
  layoutSectionGraph(edges).map((point) => {
    const projected = project(point, CAMERA);
    return {
      key: point.key,
      x: sceneX(projected),
      y: sceneY(projected),
      scale: projected.scale,
      depth: projected.depth,
    };
  });

/** «Найм» carries its name inside its own circle (the slotted card), so it has
 *  no label box to place — it still blocks everybody else's. */
const labelsFor = (lang: 'ru' | 'en') =>
  new Map(
    SECTIONS.filter((section) => section.key !== 'home' && section.key !== 'hire').map(
      (section) => [section.key as string, section.label[lang]],
    ),
  );

interface LabelBox {
  key: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

const boxOf = (key: string, text: string, x: number, y: number, scale: number): LabelBox => {
  const box = labelBox(text);
  return { key, x, y, w: box.w * scale, h: box.h * scale };
};

const placedBoxes = (lang: 'ru' | 'en'): LabelBox[] => {
  const views = sceneViews(lang);
  const texts = labelsFor(lang);
  const placements = placeLabels(views, texts);
  return views.flatMap((view) => {
    const placement = placements.get(view.key);
    const text = texts.get(view.key);
    if (!placement || text == null) return [];
    return [boxOf(view.key, text, view.x + placement.dx, view.y + placement.dy, view.scale)];
  });
};

/** Every label-on-circle and label-on-label touch. A label is allowed to graze
 *  its own circle only up to zero — the placement reserves `LABEL_GAP_PCT`. */
const collisions = (boxes: readonly LabelBox[], views: readonly GraphNodeView[]): string[] => {
  const found: string[] = [];
  for (const box of boxes) {
    for (const view of views) {
      const r = NODE_RADIUS_PCT * view.scale;
      const nx = Math.min(Math.max(view.x, box.x - box.w / 2), box.x + box.w / 2);
      const ny = Math.min(Math.max(view.y, box.y - box.h / 2), box.y + box.h / 2);
      if (Math.hypot(view.x - nx, view.y - ny) < r) found.push(`${box.key} × ${view.key} circle`);
    }
    for (const other of boxes) {
      if (other.key <= box.key) continue;
      const ox = Math.min(box.x + box.w / 2, other.x + other.w / 2) - Math.max(box.x - box.w / 2, other.x - other.w / 2);
      const oy = Math.min(box.y + box.h / 2, other.y + other.h / 2) - Math.max(box.y - box.h / 2, other.y - other.h / 2);
      if (ox > 0 && oy > 0) found.push(`${box.key} × ${other.key} label`);
    }
  }
  return found;
};

const ruleFor = (source: string, selector: string): string => {
  const start = source.indexOf(selector);
  if (start < 0) throw new Error(`${selector} is not in the stylesheet`);
  return source.slice(start, source.indexOf('}', start));
};

describe('rpg graph — label placement', () => {
  for (const lang of LANGUAGES) {
    it(`places every ${lang} label clear of every circle and every other label`, () => {
      const views = sceneViews(lang);
      const boxes = placedBoxes(lang);
      expect(boxes.length, 'every node with a label got one').toBe(GRAPH_NODES.length - 1);
      expect(collisions(boxes, views)).toEqual([]);
    });
  }

  it('keeps every label inside the square scene, where a corner would clip it', () => {
    for (const box of placedBoxes('ru')) {
      expect(box.x - box.w / 2).toBeGreaterThanOrEqual(0);
      expect(box.x + box.w / 2).toBeLessThanOrEqual(100);
      expect(box.y - box.h / 2).toBeGreaterThanOrEqual(0);
      expect(box.y + box.h / 2).toBeLessThanOrEqual(100);
    }
  });

  it('is a function: the same view places the same labels', () => {
    const views = sceneViews('ru');
    expect([...placeLabels(views, labelsFor('ru'))]).toEqual([...placeLabels(views, labelsFor('ru'))]);
  });

  it('mutation control: «always under the dot» still collides, so the check can go red', () => {
    const views = sceneViews('ru');
    const texts = labelsFor('ru');
    const naive = views.flatMap((view) => {
      const text = texts.get(view.key);
      if (text == null) return [];
      const h = labelBox(text).h * view.scale;
      // What the stylesheet did until 2026-11-28: one gap below the circle.
      const y = view.y + NODE_RADIUS_PCT * view.scale + LABEL_GAP_PCT * view.scale + h / 2;
      return [boxOf(view.key, text, view.x, y, view.scale)];
    });
    expect(collisions(naive, views).length).toBeGreaterThan(0);
  });

  it('reads its geometry from the stylesheet it drives', () => {
    const source = read('src/components/HomeRpgMap.astro');
    const scene = ruleFor(source, '.rpg:has(input:checked) .rpg-scene {');
    expect(scene, 'the scene box the percentages are measured against').toContain(
      `inline-size: min(100%, ${SCENE_REM}rem)`,
    );
    // The node box is what `--gx`/`--gy` centre, what `--ldx` is a percent of,
    // and what the circle is drawn in — one number, three jobs. It was 4.25rem
    // around a 3.75rem card, so every circle landed 4px left of its coordinate
    // and every label offset came out 13% long (the graze, 2026-11-28).
    const node = ruleFor(source, '.rpg:has(input:checked) .rpg-loc {');
    expect(node, 'the box the circle and the label offsets are measured in').toContain(
      `inline-size: ${NODE_REM}rem`,
    );
    const card = ruleFor(source, '.rpg:has(input:checked) .rpg-card {');
    expect(card, 'the node the radius is measured from').toContain(`inline-size: ${NODE_REM}rem`);
    expect(card, 'the node box is square, or the radius is two numbers').toContain(
      `block-size: ${NODE_REM}rem`,
    );
    const label = ruleFor(source, '.rpg:has(input:checked) .rpg-name-graph {');
    expect(label, 'the line height `labelBox()` counts').toContain('font-size: 0.75rem');
    expect(label).toContain('line-height: 1.2');
    const line = ruleFor(source, '.rpg:has(input:checked) .rpg-line {');
    expect(line, 'the width `labelBox()` wraps at').toContain(`max-inline-size: ${LABEL_MAX_REM}rem`);
    expect(line).toContain('var(--ldx)');
    expect(line).toContain('var(--ldy)');
    expect(line).toContain('var(--rpg-node-ratio) / var(--gs)');
    expect(LABEL_LINE_REM).toBeCloseTo(0.75 * 1.2, 9);
    expect(SCENE_NODE_RATIO * NODE_REM).toBeCloseTo(SCENE_REM, 9);
  });
});
