// Playwright gate for the language switcher across every built page.
//
// The built-output contract (`tests/built/locale-parity.test.ts`) proves that
// twins exist and markup is well-formed. This drives a real browser: on each
// Astro-rendered page it opens the menu, clicks every other locale, and checks
// that the resulting URL, `<html lang>` and visible body actually switched.
//
// Run against a served build:
//   bun run serve-dist &                       # http://localhost:4321
//   bun run verify:lang-switch
// Optional: BASE_URL=http://localhost:4330/ LIMIT=40 bun run verify:lang-switch
import { chromium } from 'playwright';
import { readdirSync, readFileSync, statSync, existsSync } from 'node:fs';
import { resolve, join } from 'node:path';

const ROOT = resolve(import.meta.dirname, '..');
const DIST = join(ROOT, 'dist');
const PUBLIC = join(ROOT, 'public');
const BASE = (process.env.BASE_URL || 'http://localhost:4321/').replace(/\/$/, '');
const LIMIT = Number(process.env.LIMIT || 0);

function walk(dir, fn, prefix = '') {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    const rel = prefix ? `${prefix}/${name}` : name;
    if (statSync(full).isDirectory()) walk(full, fn, rel);
    else fn(rel, full);
  }
}

const asUrl = (rel) => {
  const clean = rel.replace(/(?:^|\/)index\.html$/, '').replace(/\.html$/, '');
  if (!clean) return '/';
  return `/${clean.replace(/^\/+|\/+$/g, '')}/`;
};

const staticPages = new Set();
if (existsSync(PUBLIC)) {
  walk(PUBLIC, (rel) => {
    if (rel.endsWith('.html')) staticPages.add(asUrl(rel));
  });
}

const pages = [];
walk(DIST, (rel, full) => {
  if (rel !== 'index.html' && !rel.endsWith('/index.html')) return;
  const url = asUrl(rel);
  if (url.startsWith('/r/') || url.includes('/dev/') || staticPages.has(url) || url.startsWith('/repo-audit/') || url.startsWith('/games/')) return;
  // Astro redirect stubs have no locale or switcher by design.
  const html = readFileSync(full, 'utf8');
  if (/<meta http-equiv="refresh"/i.test(html)) return;
  pages.push(url);
});
const selected = [...new Set(pages)].sort();
const ONLY = (process.env.ONLY || '').split(',').map((s) => s.trim()).filter(Boolean);
const limited = ONLY.length ? selected.filter((p) => ONLY.includes(p)) : LIMIT > 0 ? selected.slice(0, LIMIT) : selected;

const localeOf = (path) => (path.startsWith('/fr/') ? 'fr' : path.startsWith('/en/') ? 'en' : 'ru');
const twinOf = (path, locale) => {
  const bare = path.replace(/^\/(?:en|fr)(?=\/)/, '') || '/';
  if (locale === 'ru') return bare === '/404/' ? '/404.html' : bare;
  return `/${locale}${bare === '/' ? '/' : bare}`;
};

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
const failures = [];
let checked = 0;

async function gotoSafe(url, label) {
  try {
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
    return true;
  } catch (err) {
    failures.push(`${label}: navigation failed (${err?.message?.split('\n')[0] ?? err})`);
    return false;
  }
}

for (const start of limited) {
  const from = localeOf(start);
  if (!(await gotoSafe(`${BASE}${start}`, start))) continue;
  const htmlLang = await page.evaluate(() => document.documentElement.lang);
  if (htmlLang !== from) failures.push(`${start}: <html lang>="${htmlLang}", expected "${from}"`);

  const toggle = page.locator('#lang-toggle');
  if ((await toggle.count()) === 0) {
    failures.push(`${start}: language switcher missing`);
    continue;
  }
  // The picker lives in the mobile drawer, so its button can be outside the
  // viewport at desktop widths. Dispatching a real DOM click still exercises
  // LangSwitch's open/close handler without depending on drawer CSS.
  await toggle.evaluate((el) => el instanceof HTMLElement && el.click());
  const menu = page.locator('#lang-menu [role="menuitemradio"]');
  const count = await menu.count();
  if (count !== 3) failures.push(`${start}: switcher offers ${count} locales, expected 3`);

  const targets = [];
  for (const to of ['ru', 'en', 'fr']) {
    if (to === from) continue;
    const link = page.locator(`#lang-menu [hreflang="${to}"]`);
    if ((await link.count()) === 0) {
      failures.push(`${start}: no switcher link for ${to}`);
      continue;
    }
    const href = await link.getAttribute('href');
    if (!href) {
      failures.push(`${start}: switcher link for ${to} has no href`);
      continue;
    }
    // Alternates are absolute production URLs; re-point them at the local
    // dist server so the test never depends on GitHub Pages being up to date.
    targets.push([to, href.replace(/^https:\/\/nikitaboyarkin\.github\.io/, BASE)]);
  }

  for (const [to, localHref] of targets) {
    {
    if (!(await gotoSafe(new URL(localHref, `${BASE}${start}`).toString(), `${start} → ${to}`))) continue;
    const url = new URL(page.url());
    const expected = twinOf(start, to);
    // Pagination: a locale with fewer pages canonicalises its extra page to
    // the first page rather than emitting a dead twin.
    const pageOneFallback = expected.replace(/\/writing\/\d+\/$/, '/writing/');
    if (url.pathname !== expected && url.pathname !== pageOneFallback) {
      failures.push(`${start} → ${to}: landed on ${url.pathname}, expected ${expected}`);
    }
    const landedLang = await page.evaluate(() => document.documentElement.lang);
    if (landedLang !== to) {
      failures.push(`${start} → ${to}: <html lang>="${landedLang}"`);
    }
    // External third-party artifacts keep their original-language titles and
    // tags (CONTEXT.md / ADR-0004): library books, search over those records,
    // the cross-locale Explorer lens, and the conference programme.
    const EXTERNAL_ORIGINAL = /^\/(?:en|fr)?\/?(?:explorer|library|search|talks)(?:\/|$)/;
    if (to !== 'ru' && !EXTERNAL_ORIGINAL.test(expected)) {
      const cyrillic = await page.locator('main').evaluate((el) => {
        const clone = el.cloneNode(true);
        clone.querySelectorAll('script, style, code, pre, svg').forEach((n) => n.remove());
        // Proper nouns (Russian place names, the Матемаркетинг conference brand)
        // stay in their original spelling in every locale.
        const text = (clone.innerText || '')
          .replace(/Усолье-Сибирское|Матемаркетинг|Грозный|Магадан/g, '');
        return (text.match(/[А-Яа-яЁё]{3,}/g) || []).slice(0, 5);
      });
      if (cyrillic.length) failures.push(`${expected}: Russian prose in <main>: ${cyrillic.join(', ')}`);
    }
    checked++;
    }
  }
}

await browser.close();
console.log(`Checked ${limited.length} page(s), ${checked} language switches, ${failures.length} failure(s).`);
for (const failure of failures) console.log(`  FAIL  ${failure}`);
if (failures.length) process.exit(1);
