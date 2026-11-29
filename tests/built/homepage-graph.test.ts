// The homepage's 3D state, read from `dist/` (owner's call, 2026-11-28: the
// «Включить 3D» view is a graph of sections).
//
// What unit tests cannot see and this file does:
//   · every section is still a real link in the built HTML — the 3D state must
//     never be the only place a destination lives;
//   · the JSON payload the drag module rotates is the same graph the server drew,
//     so SSR and client cannot disagree;
//   · the rotation module stays out of the page's initial JS.
//
// Requires `bun run build` first (reads dist/*.html and dist/_astro/).
import { describe, it, expect, beforeAll } from 'bun:test';
import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';

import { SECTIONS } from '../../src/lib/sections';
import { GRAPH_NODES } from '../../src/lib/rpg-graph';

const DIST = resolve(__dirname, '../../dist');

const PAGES = [
  { file: 'index.html', lang: 'ru' },
  { file: 'en/index.html', lang: 'en' },
] as const;

const html = new Map<string, string>();

interface Payload {
  nodes: { key: string; x: number; y: number; z: number }[];
  edges: { from: string; to: string; kind: 'link' | 'composition' | 'navigation' }[];
}

const payload = (source: string): Payload => {
  const match = source.match(/<script type="application\/json" data-rpg-graph>([\s\S]*?)<\/script>/);
  if (!match) throw new Error('no data-rpg-graph payload in the homepage');
  return JSON.parse(match[1]) as Payload;
};

beforeAll(() => {
  for (const page of PAGES) {
    html.set(page.file, readFileSync(resolve(DIST, page.file), 'utf8'));
  }
});

describe('homepage graph — the built board', () => {
  it('draws every section as a node and an edge between them', () => {
    for (const page of PAGES) {
      const source = html.get(page.file)!;
      const data = payload(source);
      expect(data.nodes.map((node) => node.key).sort()).toEqual([...GRAPH_NODES].sort());

      const drawn = [...source.matchAll(/class="rpg-edge rpg-edge--(\w+)" data-from="([^"]+)" data-to="([^"]+)"/g)];
      expect(drawn.length, 'edge lines in the markup').toBe(data.edges.length);
      for (const [, , from, to] of drawn) {
        const edge = data.edges.find((candidate) => candidate.from === from && candidate.to === to);
        expect(edge, `${from}→${to} is drawn but not in the payload`).toBeDefined();
      }
    }
  });

  it('explains the three edge kinds with counted chips', () => {
    // The graph answers «how are sections connected» only if a reader can tell a
    // counted cross-link from a navigation spoke without hovering. The counts
    // are computed from the payload's own edges, so a chip cannot drift from the
    // lines it explains.
    for (const page of PAGES) {
      const source = html.get(page.file)!;
      const data = payload(source);
      const list = source.match(/<ul class="rpg-legend"[^>]*data-rpg-legend[^>]*>([\s\S]*?)<\/ul>/);
      expect(list, 'the legend is in the markup').not.toBeNull();

      const chips = [...list![1].matchAll(/<li class="rpg-legend-item"[^>]*>([\s\S]*?)<\/li>/g)];
      expect(chips, 'one chip per edge kind').toHaveLength(3);

      const counted: Record<string, number> = { link: 0, composition: 0, navigation: 0 };
      for (const edge of data.edges) counted[edge.kind] += 1;

      const shown = chips.map((chip) =>
        Number(chip[1].match(/rpg-legend-count"[^>]*>(\d+)</)![1]),
      );
      expect(shown).toEqual([counted.link, counted.composition, counted.navigation]);
      expect(shown.reduce((sum, count) => sum + count, 0)).toBe(data.edges.length);
    }
  });

  it('keeps every node a real link to its own section', () => {
    // The 3D state is decoration; a JS-off reader must reach the same places
    // through the flat grid, which shares this markup.
    for (const page of PAGES) {
      const source = html.get(page.file)!;
      for (const key of GRAPH_NODES) {
        const section = SECTIONS.find((candidate) => candidate.key === key)!;
        const href = section.href[page.lang];
        const slot = source.match(
          new RegExp(`<li class="rpg-loc[^"]*" data-key="${key}"[\\s\\S]*?</li>`),
        );
        expect(slot, `${key} is missing from the board`).not.toBeNull();
        expect(slot![0]).toContain(`href="/${href}"`);
      }
    }
  });

  it('serves the rotation module as its own chunk, not the homepage bundle', () => {
    const source = html.get('index.html')!;
    const chunk = readdirSync(resolve(DIST, '_astro')).find((file) =>
      file.startsWith('rpg-graph-client.'),
    );
    expect(chunk, 'the drag module was not emitted').toBeDefined();
    expect(source, 'the drag module is on the critical path').not.toContain(chunk!);
  });
});
