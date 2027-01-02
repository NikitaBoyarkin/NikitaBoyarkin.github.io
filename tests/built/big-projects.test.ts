// `/big-projects/` — the standalone GitHub Pages sites, as built.
//
// The section is driven by `src/lib/big-projects.ts` and `src/lib/sections.ts`;
// this pins what a visitor and a crawler actually get in all three locales:
// the drawer row, the section heading, every live site URL with a safe new-tab
// link, and the internal case-study link back into the catalogue.
import { describe, it, expect, beforeAll } from 'bun:test';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const DIST = resolve(__dirname, '../../dist');
const PAGES = [
  { path: 'big-projects/index.html', title: 'Большие проекты', prefix: '' },
  { path: 'en/big-projects/index.html', title: 'Big projects', prefix: 'en/' },
  { path: 'fr/big-projects/index.html', title: 'Grands projets', prefix: 'fr/' },
] as const;

const SITES = [
  'https://nikitaboyarkin.github.io/vacancy-map/',
  'https://nikitaboyarkin.github.io/mm-program-page/',
  'https://nikitaboyarkin.github.io/delivery-control-tower/',
] as const;

const html = new Map<string, string>();

beforeAll(() => {
  if (!existsSync(resolve(DIST, 'index.html'))) {
    throw new Error('dist/ missing — run `bun run build` first');
  }
  for (const { path } of PAGES) {
    const file = resolve(DIST, path);
    if (!existsSync(file)) throw new Error(`built page missing: ${path}`);
    html.set(path, readFileSync(file, 'utf8'));
  }
});

describe('/big-projects/ — standalone GitHub Pages sites', () => {
  for (const { path, title, prefix } of PAGES) {
    it(`${path} renders the section, its drawer row and all three live sites`, () => {
      const source = html.get(path)!;
      expect(source).toContain('class="big-projects-page"');
      expect(source).toContain(`aria-current="page">${title}</span>`);
      expect(source).toContain(`href="/${prefix}big-projects/"`);
      expect(source).toContain('favicon-big-projects.svg');
      expect(source).toContain('section-big-projects');

      for (const url of SITES) {
        expect(
          source.includes(`href="${url}" target="_blank" rel="noopener noreferrer"`),
          `${path}: missing ${url}`,
        ).toBe(true);
      }
      for (const slug of ['vacancy-map', 'mm-program-page', 'delivery']) {
        expect(
          source.includes(`href="/${prefix}projects/${slug}/"`),
          `${path}: missing case link ${slug}`,
        ).toBe(true);
      }
    });
  }

  it('publishes the route in sitemap and llms.txt', () => {
    const sitemap = readFileSync(resolve(DIST, 'sitemap-0.xml'), 'utf8');
    const llms = readFileSync(resolve(DIST, 'llms.txt'), 'utf8');
    for (const path of PAGES) {
      const url = `https://nikitaboyarkin.github.io/${path.path.replace(/index\.html$/, '')}`;
      expect(sitemap).toContain(`<loc>${url}</loc>`);
      expect(llms).toContain(url);
    }
  });
});
