// Built-output invariants for the French locale. Requires `bun run build`.
//
// The French tree is a third rendering of the same site, and every one of its
// failures is invisible in a green build:
//
//   1. `<html lang>` left at `ru` — a French page announced as Russian to a
//      screen reader, to the hyphenation engine and to a crawler.
//   2. `og:locale` missing `fr_FR` — social crawlers pick the preview language
//      from it, so a French link would preview as English or Russian.
//   3. The language switcher rendering two chips — a reader on `/fr/` loses the
//      route back, and only a human clicking the page would ever notice.
//   4. The sitemap omitting the French URLs — the tree is built, reachable by
//      link, and invisible to search.
//
// Read from `dist/`, not from source: the questions are about what a crawler
// receives.

import { describe, it, expect, beforeAll } from 'bun:test';
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { resolve, join } from 'node:path';

const DIST = resolve(__dirname, '../../dist');
const FR = join(DIST, 'fr');

/** Every `index.html` under `dist/fr`, as site-relative paths. */
function frenchPages(dir = FR, prefix = '/fr'): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) {
      out.push(...frenchPages(full, `${prefix}/${name}`));
    } else if (name === 'index.html') {
      // Legacy aliases are Astro `<meta http-equiv="refresh">` stubs, not
      // French pages: they carry no `<html lang>` or OG tags by design.
      if (/<meta http-equiv="refresh"/i.test(readFileSync(full, 'utf8'))) continue;
      out.push(`${prefix}/`);
    }
  }
  return out.sort();
}

const read = (page: string) =>
  readFileSync(join(DIST, page.replace(/^\//, ''), 'index.html'), 'utf8');

let pages: string[] = [];

beforeAll(() => {
  if (!existsSync(FR)) throw new Error('dist/fr/ missing — run `bun run build` first');
  pages = frenchPages();
});

describe('French pages', () => {
  it('exist', () => {
    expect(pages.length).toBeGreaterThan(15);
  });

  it('declare lang="fr" on <html>', () => {
    const bad = pages.filter((page) => !/<html[^>]*\slang="fr"/.test(read(page)));
    expect(bad).toEqual([]);
  });

  it('advertise og:locale fr_FR', () => {
    const bad = pages.filter(
      (page) => !/<meta property="og:locale" content="fr_FR"/.test(read(page)),
    );
    expect(bad).toEqual([]);
  });

  it('link all three language alternates on the front page', () => {
    const home = read('/fr/');
    for (const lang of ['ru', 'en', 'fr']) {
      expect(home).toContain(`hreflang="${lang}"`);
    }
  });

  it('render a language picker button with all three locales in its menu', () => {
    const home = read('/fr/');
    const picker = /<div class="lang-picker"[^>]*>[\s\S]*?<\/noscript>\s*<\/div>/.exec(home)?.[0] ?? '';
    expect(picker.length).toBeGreaterThan(0);
    // The trigger is a button, not a bare chip row, and announces the menu it
    // controls. The three options are real <a> links (server-rendered HTML, so
    // the destinations exist before any script runs).
    expect(picker).toContain('aria-haspopup="menu"');
    expect(picker).toContain('aria-controls="lang-menu"');
    const menu = /<ul id="lang-menu"[^>]*>[\s\S]*?<\/ul>/.exec(picker)?.[0] ?? '';
    expect(menu).toContain('role="menu"');
    for (const lang of ['ru', 'en', 'fr']) {
      expect(menu).toContain(`hreflang="${lang}"`);
      expect(menu).toContain(`data-analytics="lang_switch_${lang}"`);
    }
    expect(menu.match(/role="menuitemradio"/g)?.length ?? 0).toBe(3);
    expect(menu).toContain('aria-checked="true"');
  });
});

describe('Language picker on Russian pages', () => {
  it('offers French on every RU page whose French twin is built', () => {
    const ruPages: string[] = [];
    const walk = (dir: string, prefix: string) => {
      for (const name of readdirSync(dir)) {
        const full = join(dir, name);
        if (statSync(full).isDirectory()) {
          if (name !== 'fr' && name !== 'en') walk(full, `${prefix}/${name}`);
        } else if (name === 'index.html') {
          if (/<meta http-equiv="refresh"/i.test(readFileSync(full, 'utf8'))) continue;
          ruPages.push(prefix === '' ? '/' : `${prefix}/`);
        }
      }
    };
    walk(DIST, '');

    const missing: string[] = [];
    for (const page of ruPages) {
      const frTwin = join(DIST, 'fr', page.replace(/^\//, ''), 'index.html');
      if (!existsSync(frTwin)) continue;
      const html = read(page);
      const menu = /<ul id="lang-menu"[^>]*>[\s\S]*?<\/ul>/.exec(html)?.[0] ?? '';
      if (!menu.includes('hreflang="fr"')) missing.push(page);
    }
    expect(missing).toEqual([]);
  });
});

describe('French sitemap', () => {
  it('lists the French URLs', () => {
    const sitemap = readFileSync(join(DIST, 'sitemap-0.xml'), 'utf8');
    const french = sitemap.match(/<loc>[^<]*\/fr\/[^<]*<\/loc>/g) ?? [];
    expect(french.length).toBeGreaterThan(15);
  });

  it('emits hreflang alternates for a French URL', () => {
    // The sitemap integration writes the `xx-YY` form of each locale (the same
    // tag `<html lang>` uses is `fr`, but the sitemap's `i18n.locales` map is a
    // region map), so the assertion follows the artifact rather than the
    // `<link>` convention used in the HTML head.
    const sitemap = readFileSync(join(DIST, 'sitemap-0.xml'), 'utf8');
    const block = /<url>[\s\S]*?<loc>[^<]*\/fr\/projects\/<\/loc>[\s\S]*?<\/url>/.exec(sitemap)?.[0];
    expect(block).toBeDefined();
    expect(block).toContain('hreflang="fr-FR"');
    expect(block).toContain('hreflang="ru-RU"');
    expect(block).toContain('hreflang="en-US"');
  });
});
