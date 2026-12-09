// Project dashboard contract against the REAL built HTML (dist/).
//
// Every project page used to be one long scroll; it is now a tabbed dashboard
// (components/SectionTabs.astro + SectionPanel.astro). The failure modes this
// suite catches are all silent:
//   1. a panel/tab id drifts, so aria-controls points at nothing;
//   2. a second panel is left visible, so two sections stack under the tabs;
//   3. the case-study panel loses `data-owns-rail`, so the fixed #inner-toc rail
//      stays on screen (over the section that replaced the case study) or, once
//      hidden, never comes back;
//   4. the <noscript> reveal rule is dropped, so a no-JS visitor sees the tablist
//      and the first panel only — every other section is invisible.
//
// Requires `bun run build` first (reads dist/).
//
// Follows tests/built/about.test.ts: the /about dashboard. This one is the same
// contract for the projects routes (RU + EN, hub + Volta sub-project).

import { describe, it, expect, beforeAll } from 'bun:test';
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

const DIST = resolve(__dirname, '../../dist');

// One page per template the dashboard lands on. Counts differ per page (a
// project without charts has no "charts" panel), so assertions below are
// structural, not fixed counts.
const PAGES = [
  { label: 'RU project (charts + connections)', path: '/projects/cohort/index.html', nested: true },
  { label: 'RU project (connections only)', path: '/projects/site/index.html', nested: true },
  { label: 'EN project (charts + connections)', path: '/en/projects/cohort/index.html', nested: true },
  { label: 'EN project (connections only)', path: '/en/projects/site/index.html', nested: true },
  // A Volta part renders its own body, not a `projects` entry, so it has the
  // page-level dashboard only.
  { label: 'RU Volta part', path: '/projects/volta/ab/index.html', nested: false },
  { label: 'EN Volta part', path: '/en/projects/volta/ab/index.html', nested: false },
];

function readOrSkip(path: string): string | null {
  const file = resolve(DIST, `.${path}`);
  return existsSync(file) ? readFileSync(file, 'utf8') : null;
}

describe.each(PAGES)('project dashboard contract ($label)', ({ path, nested }) => {
  let html = '';

  beforeAll(() => {
    html = readOrSkip(path) ?? '';
  });

  it('has not been built yet if dist is missing', () => {
    // Guard so a missing `bun run build` fails loudly here, not with a
    // confusing empty-string assertion later.
    if (!html) throw new Error(`dist${path} missing — run \`bun run build\` first`);
  });

  it('mounts one page-level dashboard root plus the nested case-sections one', () => {
    // The bare `data-section-tabs` string also appears in the inlined
    // controller (`querySelector('[data-section-tabs]')`), so count the wrapper
    // element, not the token.
    const roots = [...html.matchAll(/<div class="section-tabs[^"]*"[^>]*>/g)].map((m) => m[0]);
    expect(roots.length).toBe(nested ? 2 : 1);
    // The rail sync is driven from the page-level root, not the nested one.
    const pageRoots = roots.filter((r) => /data-rail-id="inner-toc"/.test(r));
    expect(pageRoots.length).toBe(1);
    const nestedRoots = roots.filter((r) => !/data-rail-id=/.test(r));
    expect(nestedRoots.length).toBe(nested ? 1 : 0);
    if (nested) expect(/section-tabs--sm/.test(nestedRoots[0])).toBe(true);

    // The page-level dashboard is the page's navigation, so it ships opted into
    // the vertical rail (`SectionTabs` `layout="rail"`, CSS in the component);
    // the nested case dashboard stays a chip strip inside the case panel.
    expect(pageRoots[0]).toContain('data-layout="rail"');
    if (nested) expect(nestedRoots[0]).not.toContain('data-layout');

    const tablists = [...html.matchAll(/<[a-z][^>]*\brole="tablist"[^>]*>/g)].map((m) => m[0]);
    expect(tablists.length).toBe(nested ? 2 : 1);
    for (const tablist of tablists) {
      expect(/(?:^|\s)aria-label="[^"]+"/.test(tablist)).toBe(true);
    }
  });

  it('wires every page-level tab to a real panel', () => {
    const tabs = [...html.matchAll(/<button\b[^>]*\brole="tab"[^>]*>/g)]
      .map((m) => m[0])
      // Nested case-sections tabs are `case-*`; this block is about the page
      // dashboard (case / dashboard / analytics / connections).
      .filter((tab) => !/(?:^|\s)data-tab="case-/.test(tab));
    expect(tabs.length).toBeGreaterThanOrEqual(2);

    const ids: string[] = [];
    for (const tab of tabs) {
      const dataTab = /(?:^|\s)data-tab="([^"]+)"/.exec(tab)?.[1] ?? '';
      const id = /(?:^|\s)id="([^"]+)"/.exec(tab)?.[1] ?? '';
      const controls = /(?:^|\s)aria-controls="([^"]+)"/.exec(tab)?.[1] ?? '';
      expect(dataTab).not.toBe('');
      expect(id).toBe(`tab-${dataTab}`);
      expect(controls).toBe(`panel-${dataTab}`);
      expect(html).toContain(`id="${controls}"`);
      ids.push(dataTab);
    }
    // The case study is always the first tab; charts (optional) precedes
    // connections.
    expect(ids[0]).toBe('case');
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('renders one panel per page-level tab, with only the case study revealed', () => {
    const panels = [...html.matchAll(/<section\b[^>]*\brole="tabpanel"[^>]*>/g)]
      .map((m) => m[0])
      .filter((panel) => !/(?:^|\s)data-panel="case-/.test(panel));
    expect(panels.length).toBeGreaterThanOrEqual(2);

    const tabIds = [...html.matchAll(/<button\b[^>]*data-tab="([^"]+)"/g)]
      .map((m) => m[1])
      .filter((id) => !id.startsWith('case-'));
    expect(panels.length).toBe(tabIds.length);

    let visible = 0;
    let visibleId = '';
    for (const panel of panels) {
      const dataPanel = /(?:^|\s)data-panel="([^"]+)"/.exec(panel)?.[1] ?? '';
      const labelledby = /(?:^|\s)aria-labelledby="([^"]+)"/.exec(panel)?.[1] ?? '';
      expect(dataPanel).not.toBe('');
      expect(labelledby).toBe(`tab-${dataPanel}`);
      expect(html).toContain(`id="${labelledby}"`);
      expect(html).toContain(`id="panel-${dataPanel}"`);
      expect(panel).toContain('tabindex="0"');
      if (!/(?:^|\s)hidden(?:[\s=>]|$)/.test(panel)) {
        visible++;
        visibleId = dataPanel;
      }
    }
    expect(visible).toBe(1);
    expect(visibleId).toBe('case');
  });

  it('cuts the case body into case-sections panels behind their own tablist', () => {
    if (!nested) return;
    const nestedRoot = html.indexOf('class="section-tabs section-tabs--sm"');
    const casePanel = html.indexOf('data-panel="case"');
    expect(nestedRoot).toBeGreaterThan(casePanel);
    expect(html.indexOf('data-panel="case-context"')).toBeGreaterThan(nestedRoot);

    const nestedTabs = [...html.matchAll(/<button\b[^>]*data-tab="(case-[a-z]+)"/g)].map((m) => m[1]);
    const nestedPanels = [...html.matchAll(/<section\b[^>]*data-panel="(case-[a-z]+)"[^>]*>/g)].map(
      (m) => m[1],
    );
    expect(nestedTabs.length).toBeGreaterThanOrEqual(4);
    // Same order on both sides, and one panel per group: a group the body
    // returns to later (`volta`'s `Ограничения` … `Документация`) must not emit
    // its panel twice.
    expect(nestedPanels).toEqual(nestedTabs);
    expect(new Set(nestedTabs).size).toBe(nestedTabs.length);
    expect(nestedTabs[0]).toBe('case-context');

    // Only the first section is revealed server-side; the rest are `hidden`, and
    // the noscript rule re-reveals them for a reader without JS.
    for (const id of nestedPanels) {
      const tag = new RegExp(`<section\\b[^>]*data-panel="${id}"[^>]*>`).exec(html)?.[0] ?? '';
      expect(/(?:^|\s)aria-labelledby="tab-/.test(tag)).toBe(true);
      expect(tag.includes(' hidden')).toBe(id !== 'case-context');
    }
  });

  it('marks only the case-study panel as owning the TOC rail', () => {
    const owners = [...html.matchAll(/<section\b[^>]*data-panel="([^"]+)"[^>]*data-owns-rail[^>]*>/g)].map(
      (m) => m[1],
    );
    expect(owners).toEqual(['case']);
  });

  it('keeps the case-study prose (and its TOC anchor) inside the case panel', () => {
    // Match the open tag as a prefix: pages whose route has its own <style>
    // block get a `data-astro-cid-*` appended to the <article>, so the exact
    // `>`-terminated string is not stable.
    const article = html.search(/<article id="project-content" class="prose"/);
    expect(article).toBeGreaterThan(-1);

    const casePanel = html.indexOf('data-panel="case"');
    expect(casePanel).toBeGreaterThan(-1);
    expect(casePanel).toBeLessThan(article);

    // The next panel opens after the prose — so the article sits inside `case`,
    // not after the dashboard.
    const nextPanel = html.indexOf('data-panel="charts"', article);
    const connections = html.indexOf('data-panel="connections"', article);
    const map = html.indexOf('data-panel="map"', article);
    const nearestNext = [nextPanel, connections, map].filter((i) => i > -1).sort((a, b) => a - b)[0];
    expect(nearestNext).toBeGreaterThan(article);
  });

  it('keeps the noscript reveal rules for no-JS visitors', () => {
    const rootIdx = html.indexOf('data-section-tabs');
    const noscripts = [...html.matchAll(/<noscript\b[^>]*>([\s\S]*?)<\/noscript>/g)];
    const reveal = noscripts.find(
      (m) =>
        (m.index ?? -1) > rootIdx &&
        m[1].includes('.section-panel[hidden]') &&
        m[1].includes('.section-tablist'),
    );
    expect(reveal).toBeDefined();
  });

  it('does not opt these pages into the talks instrumentation', () => {
    // `tab_selected` and `graph_node_click` are opt-in through attributes the
    // talks page adds. A shared component gaining them by default would make
    // every project page emit the talks series too.
    expect(html).not.toContain('data-analytics-group');
    expect(html).not.toContain('data-analytics-graph');
  });
});
