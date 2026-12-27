// Interactive-chart contract against the REAL built HTML (dist/).
//
// The failure modes here are all silent: the controller script is dropped, the
// host loses `data-chart-meta` (JSON.parse throws on every page load), the
// server stops reserving the controls row (CLS on first interaction), or the
// data table disappears and the numbers become unreachable to a screen reader.
//
// Requires `bun run build` first.
import { describe, expect, it } from 'bun:test';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const DIST = resolve(__dirname, '../../dist');

const PAGES = [
  '/projects/cohort/index.html',
  '/en/projects/cohort/index.html',
  '/projects/posthog/index.html',
  '/projects/rfm/index.html',
  '/projects/sql/index.html',
];

const read = (p: string): string | null => {
  const file = resolve(DIST, `.${p}`);
  return existsSync(file) ? readFileSync(file, 'utf8') : null;
};

describe('chart client bundle', () => {
  it('ships without node:fs, zod or a process reference that breaks in the browser', () => {
    const html = read('/projects/cohort/index.html') ?? '';
    if (!html) throw new Error('dist/projects/cohort/index.html missing — run `bun run build` first');
    const match = html.match(/src="(\/_astro\/ChartCard[^"]+\.js)"/);
    expect(match, 'the ChartCard client script is missing from the built page').not.toBeNull();
    const file = resolve(DIST, `.${match![1]}`);
    expect(existsSync(file), `chunk missing: ${match![1]}`).toBe(true);
    const js = readFileSync(file, 'utf8');
    expect(js).not.toMatch(/\bprocess\.[A-Za-z_]/);
    expect(js).not.toMatch(/node:(?:fs|path)/);
    expect(js).not.toMatch(/astro\/zod/);
  });
});

describe.each(PAGES)('interactive charts (%s)', (path) => {
  const html = read(path) ?? '';

  it('has been built', () => {
    if (!html) throw new Error(`dist${path} missing — run \`bun run build\` first`);
  });

  it('mounts one host per chart, each carrying its meta payload', () => {
    const hosts = html.split('data-chart-host').length - 1;
    expect(hosts).toBeGreaterThan(0);
    expect(html.split('data-chart-meta=').length - 1).toBe(hosts);
  });

  it('server-renders the chart SVG, not an empty frame', () => {
    expect(html).toContain('class="chart-svg"');
    expect(html).toContain('data-count=');
  });

  it('ships the data table and hides controls without JS', () => {
    expect(html).toContain('class="chart-table"');
    expect(html).toContain('.chart-controls{display:none}');
  });

  it('reserves the range control server-side where the chart can be windowed', () => {
    // A page with at least one >5-point series must ship the slider, so its
    // space is laid out at build time rather than injected on load.
    expect(html).toContain('data-chart-window');
  });
});
