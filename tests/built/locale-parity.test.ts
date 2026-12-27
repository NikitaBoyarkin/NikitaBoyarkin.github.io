// Built-output contract for full three-locale parity (RU, EN, FR).
//
// Goal: switching language translates *every* displayable page. A regression in
// either direction is silent in a green build — a new RU route with no /en/ or
// /fr/ twin, a French page whose canonical still points at Russian, or a picker
// that offers fewer than three locales. Read from `dist/`, not source.
//
// Excluded by design: literal redirects (`r/`, legacy aliases from
// `astro.config.mjs` redirects), standalone HTML shipped from `public/`
// (`repo-audit/`, `games/`, `demos/<slug>/`, `diagrams/`), and the dev-only
// `dev/break-catalogue/` harness which production rewrites to 404.

import { describe, it, expect, beforeAll } from 'bun:test';
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { resolve, join } from 'node:path';

const DIST = resolve(__dirname, '../../dist');
const PUBLIC = resolve(__dirname, '../../public');
const SITE = 'https://nikitaboyarkin.github.io';
const SHARED = ['/repo-audit/', '/games/'];
const ASSET_PATH = /^\/(?:rss\.xml|robots\.txt|llms\.txt|search-index\.json|explorer-index\.json|graph(?:-en|-fr)?\.json|demos\/nav\.json|assets\/|images\/|icons\/|fonts\/|_astro\/|pagefind\/|diagrams\/|certificates\/|cv\/|demos\/(?!$)|favicon\.svg|apple-touch-icon\.png|r\/|api\/|repo-audit\/|games\/)/;

function walk(dir: string, fn: (rel: string, full: string) => void, prefix = ''): void {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    const rel = prefix ? `${prefix}/${name}` : name;
    if (statSync(full).isDirectory()) walk(full, fn, rel);
    else fn(rel, full);
  }
}

const asUrl = (rel: string): string => {
  const clean = rel.replace(/(?:^|\/)index\.html$/, '').replace(/\.html$/, '');
  if (!clean) return '/';
  return `/${clean.replace(/^\/+|\/+$/g, '')}/`;
};

function publicPages(): Set<string> {
  const out = new Set<string>();
  if (!existsSync(PUBLIC)) return out;
  walk(PUBLIC, (rel) => {
    if (rel.endsWith('.html')) out.add(asUrl(rel));
  });
  return out;
}

function astroPages(): string[] {
  const staticPages = publicPages();
  const out: string[] = [];
  walk(DIST, (rel, full) => {
    if (rel !== 'index.html' && !rel.endsWith('/index.html')) return;
    const url = asUrl(rel);
    if (url.startsWith('/r/') || url.includes('/dev/') || staticPages.has(url) || SHARED.includes(url)) return;
    // Astro emits `<meta http-equiv="refresh">` stubs for legacy redirects.
    const html = readFileSync(full, 'utf8');
    if (/<meta http-equiv="refresh"/i.test(html)) return;
    out.push(url);
  });
  return [...new Set(out)].sort();
}

const read = (page: string) =>
  readFileSync(join(DIST, page.replace(/^\//, ''), 'index.html'), 'utf8');

const twin = (page: string, locale: 'en' | 'fr') =>
  page === '/' ? `/${locale}/` : `/${locale}${page}`;

const localeOf = (page: string) => (page.startsWith('/fr/') ? 'fr' : page.startsWith('/en/') ? 'en' : 'ru');

/** Visible `<a href>` values: strips JSON/JS/template payloads before scanning.
 *  The language switcher is the one anchor set that intentionally crosses
 *  locales, and it tags every link `data-analytics="lang_switch_*"`. */
function visibleHrefs(html: string): string[] {
  const body = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<template\b[^>]*>[\s\S]*?<\/template>/gi, '');
  return [...body.matchAll(/<a\b[^>]*>/g)]
    .filter((m) => !/data-analytics="lang_switch_/.test(m[0]))
    .map((m) => /\shref="(\/[^"]*)"/.exec(m[0])?.[1])
    .filter((href): href is string => Boolean(href));
}

let pages: string[] = [];
let pageSet = new Set<string>();

beforeAll(() => {
  if (!existsSync(DIST)) throw new Error('dist/ missing — run `bun run build` first');
  pages = astroPages();
  pageSet = new Set(pages);
});

describe('three-locale route parity (registry ↔ disk)', () => {
  it('builds RU, EN and FR pages', () => {
    expect(pages.filter((p) => localeOf(p) === 'ru').length).toBeGreaterThan(100);
    expect(pages.filter((p) => localeOf(p) === 'en').length).toBeGreaterThan(100);
    expect(pages.filter((p) => localeOf(p) === 'fr').length).toBeGreaterThan(100);
  });

  it('has an EN and FR twin for every RU page', () => {
    const ru = pages.filter((p) => localeOf(p) === 'ru');
    const missing = ru.flatMap((p) =>
      (['en', 'fr'] as const).filter((l) => !pageSet.has(twin(p, l))).map((l) => `${p} → ${twin(p, l)}`),
    );
    expect(missing).toEqual([]);
  });

  it('has an RU twin for every EN and FR page', () => {
    const mirrored = pages.filter((p) => localeOf(p) !== 'ru');
    const missing = mirrored.filter((p) => {
      const bare = p.replace(/^\/(en|fr)(?=\/)/, '') || '/';
      // RU's error page is emitted as `dist/404.html`, not `/404/index.html`.
      if (bare === '/404/') return !existsSync(join(DIST, '404.html'));
      return !pageSet.has(bare);
    });
    expect(missing).toEqual([]);
  });
});

describe('locale identity on every built page', () => {
  it('declares the <html lang> matching its URL prefix', () => {
    const bad = pages.filter((page) => !new RegExp(`<html[^>]*\\slang="${localeOf(page)}"`).test(read(page)));
    expect(bad).toEqual([]);
  });

  it('keeps canonical inside its own locale', () => {
    const bad: string[] = [];
    for (const page of pages) {
      const html = read(page);
      const match = /<link rel="canonical" href="([^"]+)"/.exec(html);
      if (!match) continue;
      const locale = localeOf(page);
      const prefix = locale === 'ru' ? '/' : `/${locale}/`;
      // Pagination pages intentionally canonicalise to page 1 of their locale.
      if (!match[1].startsWith(`${SITE}${prefix}`)) bad.push(`${page}: ${match[1]} outside /${locale}/`);
    }
    expect(bad).toEqual([]);
  });

  it('offers all three locales in hreflang and in the language menu', () => {
    const bad: string[] = [];
    for (const page of pages) {
      const html = read(page);
      for (const lang of ['ru', 'en', 'fr']) {
        if (!html.includes(`hreflang="${lang}"`)) bad.push(`${page}: missing hreflang="${lang}"`);
      }
      const menu = /<ul id="lang-menu"[^>]*>[\s\S]*?<\/ul>/.exec(html)?.[0] ?? '';
      if ((menu.match(/role="menuitemradio"/g)?.length ?? 0) !== 3) {
        bad.push(`${page}: language menu does not offer 3 locales`);
      }
    }
    expect(bad).toEqual([]);
  });

  it('keeps internal navigation links inside the page locale', () => {
    const bad: string[] = [];
    for (const page of pages) {
      // Explorer is explicitly a cross-locale lens: its no-JS shell links to
      // RU/EN records in their own language, not to the surrounding chrome.
      if (page.startsWith('/explorer/') || page.startsWith('/en/explorer/') || page.startsWith('/fr/explorer/')) continue;
      const locale = localeOf(page);
      const prefix = locale === 'ru' ? '' : `/${locale}/`;
      for (const href of visibleHrefs(read(page))) {
        if (href.startsWith('//') || ASSET_PATH.test(href)) continue;
        if (href === prefix || href.startsWith(prefix)) continue;
        bad.push(`${page} → ${href}`);
      }
    }
    expect(bad.slice(0, 60)).toEqual([]);
  });
});
