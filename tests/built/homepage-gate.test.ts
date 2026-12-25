// The homepage after the new-tab rework (2026-10-24).
//
// History: the canvas hero was retired on 2026-10-18 for `HeroGate` (three
// persona cards), and the gate was retired on 2026-10-24 in favour of a
// new-tab surface — a clock and a search field (the shortcut chips left on
// 2026-11-08 on the owner's call). Each time this
// file moved with the surface rather than being deleted, because the homepage's
// real contract survived every rework: an `<h1>`, the persona landings still
// reachable, no one-screen lock, every internal link resolving. Deleting the
// file would have left all four unguarded.
//
// The bug the original file guarded still applies: the canvas fitted its world
// with a synchronous pre-paint `el.clientHeight` read, which returned 0 on this
// page and pushed the primary route above the fold. Built-HTML assertions cannot
// see computed layout, so this file guards the structural property instead — the
// hero is plain in-flow markup, not a canvas, and no dashboard band needs a
// measured fit.
//
// Requires `bun run build` first (reads dist/*.html).
import { describe, it, expect, beforeAll } from 'bun:test';
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { resolve, join } from 'node:path';

import { SECTIONS } from '../../src/lib/sections';

const DIST = resolve(__dirname, '../../dist');

const PAGES = [
  { file: 'index.html', lang: 'ru', h1: 'Продуктовый аналитик' },
  { file: 'en/index.html', lang: 'en', h1: 'Product Analyst' },
  { file: 'fr/index.html', lang: 'fr', h1: 'Analyste produit' },
] as const;

const html = new Map<string, string>();

beforeAll(() => {
  if (!existsSync(resolve(DIST, 'index.html'))) {
    throw new Error('dist/ missing — run `bun run build` first');
  }
  for (const p of PAGES) {
    const path = resolve(DIST, p.file);
    if (!existsSync(path)) throw new Error(`built page missing: ${p.file}`);
    html.set(p.file, readFileSync(path, 'utf8'));
  }
});

/**
 * The header contract for `/` and `/en/`: the two inline links, and the drawer's
 * full row set.
 *
 * The inline pair is pinned literally — it is the top bar's own choice, not a
 * section list. The drawer is computed from `src/lib/sections.ts`, the ONE
 * section registry: a 15th section is one registry entry, and this file follows
 * it instead of going red on a stale copy. What stays asserted is the equality
 * itself — the built drawer must carry exactly the registry's rows, in order.
 *
 * `/topics/` is mirrored in all three locales; `/repo-audit/` is a shared
 * standalone static page, so all three drawers point at the one RU URL.
 */
const asPath = (href: string) => {
  const rel = href.replace(/^\/+|\/+$/g, '');
  return rel ? `/${rel}/` : '/';
};

const drawerFor = (lang: 'ru' | 'en' | 'fr') =>
  SECTIONS.map((section) => ({ href: asPath(section.href[lang]), label: section.label[lang] }));

const NAV = {
  ru: {
    inline: [
      { href: '/', label: 'Главная' },
      { href: '/navigation/', label: 'Навигация' },
    ],
    drawer: drawerFor('ru'),
  },
  en: {
    inline: [
      { href: '/en/', label: 'Home' },
      { href: '/en/navigation/', label: 'Navigation' },
    ],
    drawer: drawerFor('en'),
  },
  fr: {
    inline: [
      { href: '/fr/', label: 'Accueil' },
      { href: '/fr/navigation/', label: 'Navigation' },
    ],
    drawer: drawerFor('fr'),
  },
} as const;

/** The `<a>` rows of the list opened by `marker`, in document order. */
function rowsIn(source: string, marker: string) {
  const from = source.indexOf(marker);
  if (from < 0) return [];
  const block = source.slice(from, source.indexOf('</ul>', from));
  return [...block.matchAll(/<a[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)].map((m) => ({
    href: m[1],
    label: m[2]
      .replace(/<[^>]+>/g, '')
      .replace(/\s+/g, ' ')
      .trim(),
    icon: /<svg/.test(m[2]),
  }));
}

/**
 * Internal hrefs on the page that do not resolve to a file in `dist/`.
 *
 * External (`https:`, `mailto:`) and same-page (`#…`) links are out of scope:
 * the first needs a network, the second is the browser's job. `/` resolves to
 * the page itself, so it is skipped rather than looked up.
 */
function unresolved(source: string): string[] {
  const out: string[] = [];
  for (const href of new Set([...source.matchAll(/href="([^"]+)"/g)].map((m) => m[1]))) {
    if (/^(https?:|mailto:|tel:|data:|#)/.test(href)) continue;
    const rel = href.split('#')[0].split('?')[0].replace(/^\//, '');
    if (!rel) continue;
    const candidates = rel.endsWith('/')
      ? [join(DIST, rel, 'index.html')]
      : [join(DIST, rel), join(DIST, rel, 'index.html'), join(DIST, `${rel}.html`)];
    if (!candidates.some((p) => existsSync(p) && statSync(p).isFile())) out.push(href);
  }
  return out;
}

describe('homepage new tab (built HTML)', () => {
  for (const { file, lang, h1 } of PAGES) {
    const doc = () => html.get(file)!;

    it(`${file}: is not a canvas any more`, () => {
      const d = doc();
      expect(d, `${lang}: the canvas stage is back on the homepage`).not.toContain(
        'canvas-viewport',
      );
      expect(d, `${lang}: canvas layout nodes are back`).not.toContain('data-node="');
      // The 100dvh lock the canvas hero needed. Without the prop it cannot
      // apply, so the page scrolls and the dashboard is reachable.
      expect(d, `${lang}: the one-screen canvas lock is back`).not.toContain('canvas-fullbleed');
      // The fit artefacts: the inline transform vars and the zoom controls.
      expect(d, `${lang}: the canvas transform vars are back`).not.toContain('--vp-k');
      expect(d, `${lang}: the canvas zoom controls are back`).not.toContain('data-canvas-zoom');
    });

    it(`${file}: renders the new-tab surface, not the retired gate`, () => {
      const d = doc();
      expect(d, `${lang}: the new-tab section is missing`).toContain('class="newtab"');
      expect(d, `${lang}: the clock is missing`).toContain('id="nt-clock"');
      expect(d, `${lang}: the hero search field is missing`).toContain('id="nt-input"');
      expect(d, `${lang}: the gate section is back`).not.toContain('class="hero-gate"');
      expect(d, `${lang}: the gate cards are back`).not.toContain('data-source="gate"');
      expect(d, `${lang}: still rendering persona-gate`).not.toContain('class="persona-gate"');
      // The surface that actually left on 2026-11-08 was the new-tab persona
      // block: a `<ul class="nt-personas">` of three `<a class="nt-persona">`
      // cards. Restoring it leaves all three negatives above green (it carries
      // none of those class names), so the container and card classes are
      // pinned themselves — the removal is what this test is about.
      expect(d, `${lang}: the persona cards are back`).not.toContain('class="nt-personas"');
      expect(d, `${lang}: a persona card is back`).not.toContain('nt-persona');
    });

    it(`${file}: carries one proposition in <main>, outside the nav landmark`, () => {
      // Added 2026-11-29 with the GEO strip. `/` had been cut back three times
      // (04.11, 08.11, 28.11 — history in HomeNewTab.astro) and by 2026-11-28
      // was 3 357 characters of text, ~92% navigation chrome: no proposition a
      // JS-less crawler could read. This pins the property that makes the
      // proposition worth having — OUTSIDE `<nav data-rpg-map>` (extraction
      // drops nav text as boilerplate), INSIDE `<main>` — plus identity and a
      // receipt.
      //
      // 2026-12-01: the strip itself (`.nt-lede`) left on the owner's call; the
      // AJTBD bento's «Кто я» cell carries the same answer, so this retargets
      // onto it rather than dropping the guard. The figure check is gone with
      // the strip — `METRICS` still binds the numbers through
      // `tests/lib/metrics.test.ts`, and the bento reads them from the same
      // single source.
      const d = doc();
      const bento = d.indexOf('class="home-bento"');
      expect(bento, `${lang}: the proposition bento is gone`).toBeGreaterThan(-1);

      const navAt = d.indexOf('data-rpg-map');
      expect(
        bento > navAt && bento < d.indexOf('</nav>', navAt),
        `${lang}: proposition inside nav`,
      ).toBe(false);
      const mainAt = d.indexOf('id="main"');
      expect(
        bento > mainAt && bento < d.indexOf('</main>', mainAt),
        `${lang}: proposition outside main`,
      ).toBe(true);

      const block = d.slice(bento, d.indexOf('</section>', bento));
      expect(block, `${lang}: proposition lost the identity`).toContain(
        lang === 'en' ? 'Nikita Boyarkin — product analyst'
          : lang === 'fr' ? 'Nikita Boyarkin — analyste produit'
          : 'Никита Бояркин — продуктовый аналитик',
      );
      expect(block, `${lang}: proposition has no receipt`).toContain(
        `href="${lang === 'ru' ? '/about/' : `/${lang}/about/`}"`,
      );
    });

    it(`${file}: the RPG board carries every registry section`, () => {
      // Added 2026-11-28 with the RPG map (owner's call). The board is the
      // page's navigation now, so a section missing from it is a dead end —
      // unless the drawer still carries it, which is exactly what this makes
      // unnecessary to check by eye. `home` is absent by design: the reader is
      // standing on it.
      const d = doc();
      const from = d.indexOf('data-rpg-map');
      expect(from, `${lang}: the RPG board is missing from the homepage`).toBeGreaterThan(-1);
      expect(d, `${lang}: the 3D switch is missing`).toContain('id="rpg-3d"');
      // The switch is labelled «Граф» / «Graph» (owner's call, 2026-11-28): it
      // used to read «Включить 3D», which named the technique instead of the
      // view. Pinned so a later pass cannot rename it back by accident.
      const switchOn = d.match(/class="rpg-switch-on"[^>]*>([^<]*)</);
      expect(switchOn, `${lang}: the switch has no label`).not.toBeNull();
      expect(switchOn![1].trim()).toBe(lang === 'en' ? 'Graph' : lang === 'fr' ? 'Graphe' : 'Граф');

      const block = d.slice(from, d.indexOf('</nav>', from));
      const hrefs = new Set([...block.matchAll(/href="([^"]+)"/g)].map((m) => m[1]));
      const expected = SECTIONS.filter((section) => section.key !== 'home').map((section) =>
        asPath(section.href[lang]),
      );
      expect(
        expected.filter((href) => !hrefs.has(href)),
        `${lang}: sections off the board`,
      ).toEqual([]);
    });

    it(`${file}: carries the heading as real text`, () => {
      const match = doc().match(/<h1[^>]*>([\s\S]*?)<\/h1>/);
      expect(match, `${file}: no <h1>`).not.toBeNull();
      expect(match![1]).toContain(h1);
    });

    it(`${file}: carries the hiring route in the markup, not injected by script`, () => {
      const d = doc();
      const hireHref = lang === 'ru' ? '/hire/' : `/${lang}/hire/`;
      const eyebrow = lang === 'en' ? 'Hiring' : lang === 'fr' ? 'Recrutement' : 'Найм';
      // Scoped to the strip itself: «Найм» is also the drawer's label for the
      // same page, so a page-wide `toContain` would pass with the strip gone.
      // 2026-12-16: the bar is a Base UI Menu island now. Its server HTML still
      // carries the anchor and the eyebrow, and the trigger advertises the menu
      // through ARIA — assert that too so the island cannot silently become a
      // plain link again without the gate noticing.
      const strip = d.match(/<a[^>]*class="[^"]*\bnt-hire\b[^"]*"[^>]*>([\s\S]*?)<\/a>/);
      expect(strip, `${lang}: the hiring strip is gone from the homepage`).not.toBeNull();
      expect(strip![0], `${lang}: the strip does not link the hiring hub`).toContain(
        `href="${hireHref}"`,
      );
      expect(strip![0], `${lang}: the bar is not a menu trigger`).toContain('aria-haspopup="menu"');
      expect(strip![1], `${lang}: the strip lost its eyebrow`).toContain(eyebrow);
      // The three persona cards once pointed at the pre-`/hire/` top-level routes and
      // the test still passed on the header's role links alone, so it greps for a
      // link that leaves `/hire/` entirely rather than for the presence of the suffix.
      expect(d, `${lang}: a retired top-level persona route is linked`).not.toMatch(
        /href="\/(?:en\/|fr\/)?(?:hr|manager|colleague)\//,
      );
      expect(d, `${lang}: the retired booking button is back on the homepage`).not.toContain(
        'data-analytics="booking_click"',
      );
    });

    it(`${file}: the heading, the clock and the search all live in the top bar`, () => {
      const d = doc();
      const barAt = d.indexOf('<header class="nav-mobile"');
      const barEnd = d.indexOf('</header>', barAt);
      expect(barAt, `${lang}: no top bar`).toBeGreaterThan(-1);
      expect(barEnd, `${lang}: the top bar is not closed`).toBeGreaterThan(barAt);

      // The identity left the body on the owner's call (2026-11-28): «убери из
      // body Никита Бояркин / Продуктовый аналитик / Telegram». The `<h1>` moved
      // into the bar (visually hidden, so the page still has one), the clock and
      // the search with it. Ids stay, so the analytics series and
      // `search-quality.test.ts` keep working; the position moved.
      const bar = d.slice(barAt, barEnd);
      expect(bar, `${lang}: no <h1> in the bar`).toContain('<h1');
      expect(bar, `${lang}: the clock left the bar`).toContain('id="nt-clock"');
      expect(bar, `${lang}: the search field left the bar`).toContain('id="nt-input"');
      expect(bar, `${lang}: the portrait left the bar`).toContain('class="nav-portrait"');
      // The outbound chips left the bar for the footer on the owner's call
      // (2026-12-21): the row spends its width on navigation again, and the
      // event names keep their `_footer` suffix, so the PostHog series continues.
      expect(bar, `${lang}: the social chips came back to the bar`).not.toContain('class="nav-chips"');

      // …and the body keeps none of them: a second heading, field or CTA below
      // the bar is the duplication this asserts against.
      const body = d.slice(barEnd);
      expect(body, `${lang}: the hero clock is back`).not.toContain('id="nt-clock"');
      expect(body, `${lang}: the hero search is back`).not.toContain('id="nt-input"');
      expect(body, `${lang}: the hero Telegram CTA is back`).not.toContain('telegram_hero');
      expect(body, `${lang}: a second <h1> is back in the body`).not.toContain('<h1');

      // The footer carries the five outbound chips, one row with the contact
      // button. The drawer's phone copy lives inside <nav id="site-nav"> —
      // outside this slice — so `foot` is exactly the footer row.
      const footAt = d.indexOf('<footer');
      const footEnd = d.indexOf('</footer>', footAt);
      expect(footAt, `${lang}: no footer`).toBeGreaterThan(barEnd);
      expect(footEnd, `${lang}: the footer is not closed`).toBeGreaterThan(footAt);
      const foot = d.slice(footAt, footEnd);
      expect(foot, `${lang}: the social chips left the page`).toContain('class="nav-chips"');
      for (const event of ['github_footer', 'linkedin_footer', 'telegram_footer', 'huggingface_footer', 'community_footer']) {
        expect(foot, `${lang}: ${event} is not in the footer`).toContain(`data-analytics="${event}"`);
      }
      expect(d.slice(barEnd, footAt), `${lang}: a second chip row is back in the body`).not.toContain(
        'class="nav-chips"',
      );

      // The shortcut chips («Проекты · Статьи · Словарь …») left the homepage on
      // 2026-11-08; the drawer is the one navigation surface, so their return
      // would be a second, unaccounted pathway.
      expect(d, `${lang}: the shortcut chips are back`).not.toContain('class="nt-shortcuts"');

      // The opened-pages rail and its tab hotkeys are dev-only: a built page
      // must carry neither the rail markup nor its session-storage boot.
      expect(d, `${lang}: the dev tab rail leaked into the build`).not.toContain(
        'id="site-tabs"',
      );
      expect(d, `${lang}: the dev tab storage key leaked into the build`).not.toContain(
        'site-tabs:v1',
      );
    });

    it(`${file}: the inline bar is «Главная»/«Home» then «Навигация»/«Navigation», each with an icon`, () => {
      // `NAV` is `as const`, so the two locales' tuples are distinct types —
      // widen to one shape first, or the union of array types is not callable.
      const expected = (NAV[lang].inline as readonly { href: string; label: string }[]).map(
        (row) => ({ ...row, icon: true }),
      );
      expect(rowsIn(doc(), 'class="nav-inline"')).toEqual(expected);
    });

    it(`${file}: the drawer carries every destination, each with an icon`, () => {
      const rows = rowsIn(doc(), 'id="nav-links"');
      // The expected rows come from the registry, but the count check survives:
      // built HTML and `src/lib/sections.ts` must agree row for row, so a
      // drawer that silently drops or invents an entry still fails here.
      expect(
        rows.length,
        `${lang}: the drawer row count disagrees with src/lib/sections.ts`,
      ).toBe(SECTIONS.length);
      expect(rows.map(({ href, label }) => ({ href, label }))).toEqual([...NAV[lang].drawer]);
      expect(rows.filter((row) => !row.icon), `${lang}: drawer rows without an icon`).toEqual([]);
    });

    it(`${file}: every internal link on the page resolves to a page in dist/`, () => {
      expect(unresolved(doc()), `${lang}: links pointing nowhere`).toEqual([]);
    });

    it(`${file}: carries no dashboard band any more`, () => {
      const d = doc();
      // The dashboard summary moved off `/` with the gate on 2026-10-24; the
      // Explorer surface is the browsable replacement. Guard the removal so the
      // band cannot quietly return without a scroll cue and its own contract.
      expect(d, `${lang}: the dashboard band is back`).not.toContain('id="dash"');
      expect(d, `${lang}: the scroll cue is back`).not.toContain('class="dash-cue"');
    });
  }
});

// Same Astro pitfall the retired canvas file guarded, and unrelated to the
// canvas itself: `:global()` is meaningful only inside a scoped component's
// <style>. In a directly-imported stylesheet the emitted selector is the literal
// `:global(…)`, which browsers drop as unparseable — so a theme override written
// that way never applies and no HTML assertion can see it. This reads the
// emitted CSS from disk and fails on the literal, naming the offending file.
it('emits no :global( left in any built stylesheet', () => {
  const astro = resolve(DIST, '_astro');
  expect(existsSync(astro), `${astro} missing — run \`bun run build\` first`).toBe(true);
  const cssFiles = readdirSync(astro).filter((f) => f.endsWith('.css'));
  expect(cssFiles.length, 'no CSS emitted under dist/_astro').toBeGreaterThan(0);
  const offenders = cssFiles.filter((f) => readFileSync(resolve(astro, f), 'utf8').includes(':global('));
  expect(
    offenders,
    `:global( survives into built CSS in: ${offenders.join(', ') || '(none)'}`,
  ).toEqual([]);
});
