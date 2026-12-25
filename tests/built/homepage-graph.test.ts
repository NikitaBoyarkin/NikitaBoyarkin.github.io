// The homepage's RPG board (section buttons + 3D graph) left `/` on the
// owner's call, 2026-12-25 («убери кнопки разделов с главной»). The guard moves
// with the surface rather than being deleted: it now pins the removal and the
// fact that every section still has a real link in the header drawer.
//
// `HomeRpgMap.astro`, `src/lib/rpg-*` and their unit tests stay in the repo,
// unwired from the built pages. `scripts/verify-home-graph.mjs` covers the
// retired board's runtime behaviour and is no longer run against `/`.
//
// Requires `bun run build` first (reads dist/*.html).
import { describe, it, expect, beforeAll } from 'bun:test';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { SECTIONS } from '../../src/lib/sections';

const DIST = resolve(__dirname, '../../dist');

const PAGES = [
  { file: 'index.html', lang: 'ru' },
  { file: 'en/index.html', lang: 'en' },
  { file: 'fr/index.html', lang: 'fr' },
] as const;

const html = new Map<string, string>();

const asPath = (href: string) => {
  const rel = href.replace(/^\/+|\/+$/g, '');
  return rel ? `/${rel}/` : '/';
};

beforeAll(() => {
  for (const page of PAGES) {
    html.set(page.file, readFileSync(resolve(DIST, page.file), 'utf8'));
  }
});

describe('homepage graph — retired board', () => {
  it('does not ship the RPG board or its 3D payload', () => {
    for (const page of PAGES) {
      const source = html.get(page.file)!;
      expect(source, `${page.file}: the RPG board returned`).not.toContain('data-rpg-map');
      expect(source, `${page.file}: RPG section buttons returned`).not.toContain('class="rpg-card"');
      expect(source, `${page.file}: the 3D payload returned`).not.toContain('data-rpg-graph');
    }
  });

  it('keeps every section a real link in the header drawer', () => {
    // The board was the homepage's navigation; after its removal the drawer is
    // the single navigation surface, so a section missing from it is a dead end.
    for (const page of PAGES) {
      const source = html.get(page.file)!;
      const from = source.indexOf('id="nav-links"');
      expect(from, `${page.file}: the drawer is missing`).toBeGreaterThan(-1);
      const block = source.slice(from, source.indexOf('</ul>', from));
      const hrefs = new Set([...block.matchAll(/href="([^"]+)"/g)].map((m) => m[1]));
      const expected = SECTIONS.map((section) => asPath(section.href[page.lang]));
      expect(expected.filter((href) => !hrefs.has(href)), `${page.file}: sections off the drawer`).toEqual([]);
    }
  });
});
