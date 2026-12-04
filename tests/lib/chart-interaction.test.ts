// Behaviour of the client chart controller (`src/lib/chart-interaction.ts`).
//
// tests/built/charts-interactive.test.ts only proves the attributes survived the
// build. What fails silently until someone hovers, tabs or drags the slider:
//   - the crosshair index stalls because `data-count` is gone or the arrows clamp
//     on the wrong edge;
//   - Escape leaves the tooltip pinned over the chart;
//   - the range filter re-renders a different slice than the slider promises, or
//     forgets to tell the keyboard handler how many marks now exist.
//
// The module boots at import time (`for (const host of ...) init(host)`), so the
// fixtures are appended first and the module is imported inside `beforeAll`.
// The SVG itself comes from the same builder the server uses — a hand-written
// fixture would test a chart shape that never ships.
import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { buildChartSvg } from '../../src/lib/chart-svg-build';
import type { ChartObject } from '../../src/lib/charts';

const CATEGORIES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];

const bar = (series: { name: string; values: number[] }[]): ChartObject => ({
  id: 'sales',
  title: { ru: 'Продажи', en: 'Sales' },
  description: { ru: 'Выручка по месяцам', en: 'Monthly revenue' },
  conclusions: [{ ru: 'Июнь — 6', en: 'June — 6' }],
  type: 'bar',
  data: { categories: CATEGORIES, series },
});

const SINGLE = bar([{ name: 'Revenue', values: [10, 20, 30, 40, 50, 60] }]);
const DOUBLE = bar([
  { name: 'Revenue', values: [10, 20, 30, 40, 50, 60] },
  { name: 'Cost', values: [1, 2, 3, 4, 5, 6] },
]);

const META = { type: 'bar', lang: 'ru', title: 'Sales', description: 'Monthly revenue' } as const;

let container: HTMLElement;
let keyboardHost: HTMLElement;
let rangeHost: HTMLElement;
let escapeHost: HTMLElement;

function makeHost(svg: string, max: number | null): HTMLElement {
  const host = document.createElement('div');
  host.setAttribute('data-chart-host', '');
  host.dataset.chartMeta = JSON.stringify(META);
  const frame = document.createElement('div');
  frame.className = 'chart-frame';
  frame.innerHTML = svg;
  host.appendChild(frame);
  if (max !== null) {
    const range = document.createElement('input');
    range.type = 'range';
    range.min = '3';
    range.max = String(max);
    range.value = String(max);
    range.setAttribute('data-chart-window', '');
    host.appendChild(range);
    const reset = document.createElement('button');
    reset.type = 'button';
    reset.setAttribute('data-chart-window-reset', '');
    host.appendChild(reset);
  }
  container.appendChild(host);
  return host;
}

const svgOf = (host: HTMLElement): SVGSVGElement => {
  const svg = host.querySelector<SVGSVGElement>('svg.chart-svg');
  if (!svg) throw new Error('fixture lost its svg');
  return svg;
};

const tipOf = (host: HTMLElement): HTMLElement => {
  const tip = host.querySelector<HTMLElement>('.chart-tip');
  if (!tip) throw new Error('controller did not mount a tooltip');
  return tip;
};

const press = (svg: SVGSVGElement, key: string): KeyboardEvent => {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
  svg.dispatchEvent(event);
  return event;
};

const windowOf = (): HTMLInputElement => {
  const range = rangeHost.querySelector<HTMLInputElement>('[data-chart-window]');
  if (!range) throw new Error('fixture lost its range input');
  return range;
};

const applyWindow = (value: number): SVGSVGElement => {
  const range = windowOf();
  range.value = String(value);
  range.dispatchEvent(new Event('input', { bubbles: true }));
  return svgOf(rangeHost);
};

beforeAll(async () => {
  container = document.createElement('div');
  container.id = 'chart-interaction-fixture';
  document.body.appendChild(container);
  keyboardHost = makeHost(buildChartSvg(SINGLE, 'ru'), null);
  rangeHost = makeHost(buildChartSvg(DOUBLE, 'ru'), CATEGORIES.length);
  escapeHost = makeHost(buildChartSvg(SINGLE, 'ru'), null);
  // Side-effect import: `init` walks every `[data-chart-host]` on evaluation.
  await import('../../src/lib/chart-interaction');
});

afterAll(() => {
  container.remove();
});

describe('crosshair keyboard', () => {
  it('moves with the arrows, starting from "nothing selected", and clamps', () => {
    const svg = svgOf(keyboardHost);
    expect(svg.getAttribute('data-count')).toBe('6');

    press(svg, 'ArrowRight');
    expect(svg.dataset.index).toBe('0');

    press(svg, 'ArrowRight');
    expect(svg.dataset.index).toBe('1');

    press(svg, 'ArrowLeft');
    expect(svg.dataset.index).toBe('0');

    // Left edge holds, right edge holds: index 5 is the last of six marks.
    press(svg, 'ArrowLeft');
    expect(svg.dataset.index).toBe('0');
    svg.dataset.index = '5';
    press(svg, 'ArrowRight');
    expect(svg.dataset.index).toBe('5');
  });

  it('jumps to the ends with Home and End', () => {
    const svg = svgOf(keyboardHost);

    svg.dataset.index = '3';
    press(svg, 'Home');
    expect(svg.dataset.index).toBe('0');

    press(svg, 'End');
    expect(svg.dataset.index).toBe('5');
  });

  it('shows the tooltip and marks the active point', () => {
    const svg = svgOf(keyboardHost);
    svg.dataset.index = '-1';
    press(svg, 'ArrowRight');

    const tip = tipOf(keyboardHost);
    expect(tip.hidden).toBe(false);
    expect(tip.textContent).toContain('Jan');
    expect(tip.textContent).toContain('Revenue');
    expect(tip.textContent).toContain('10');
    expect(keyboardHost.querySelectorAll('.is-active').length).toBe(1);
  });
});

describe('Escape', () => {
  it('hides the tooltip, crosshair and active mark', () => {
    const svg = svgOf(escapeHost);
    svg.dataset.index = '-1';
    press(svg, 'ArrowRight');

    const tip = tipOf(escapeHost);
    const crosshair = escapeHost.querySelector<HTMLElement>('.chart-crosshair');
    expect(tip.hidden).toBe(false);
    expect(crosshair?.hidden).toBe(false);

    press(svg, 'Escape');
    expect(tip.hidden).toBe(true);
    expect(crosshair?.hidden).toBe(true);
    expect(escapeHost.querySelectorAll('.is-active').length).toBe(0);
  });
});

describe('range window', () => {
  it('re-renders the last N categories and rebuilds every series from the DOM', () => {
    const svg = applyWindow(3);

    const categories = [...svg.querySelectorAll('.hits [data-cat]')].map((n) => n.getAttribute('data-cat'));
    expect(categories).toEqual(['Apr', 'May', 'Jun']);

    const groups = [...svg.querySelectorAll('.series[data-series]')];
    expect(groups.length).toBe(2);
    expect(groups.map((g) => g.querySelector('[data-v]')?.getAttribute('data-name'))).toEqual([
      'Revenue',
      'Cost',
    ]);
    expect(groups.map((g) => [...g.querySelectorAll('[data-v]')].map((m) => Number(m.getAttribute('data-v'))))).toEqual([
      [40, 50, 60],
      [4, 5, 6],
    ]);
  });

  it('updates data-count so the keyboard walks only the windowed marks', () => {
    // A second drag, over the already-windowed DOM: the window must still be
    // computed from all six categories, not from the three left by the first.
    const svg = applyWindow(4);
    expect(svg.getAttribute('data-count')).toBe('4');

    press(svg, 'End');
    expect(svg.dataset.index).toBe('3');
  });
});
