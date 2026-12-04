// Geometry invariants for the shared chart builder.
//
// The builder is the single source of pixel positions for both the build-time
// SVG and the client's re-window, so a break here is invisible until someone
// drags the range slider. These assertions fail on exactly that.
import { describe, expect, it } from 'bun:test';
import { buildChartSvg, rangeWindowMax } from '../../src/lib/chart-svg-build';
import { loadAllChartFiles } from '../../src/lib/charts';
import type { ChartObject } from '../../src/lib/charts';

const payloads = loadAllChartFiles();
const everyChart: ChartObject[] = payloads.flatMap((p) => p.charts);

const count = (svg: string, needle: string): number => svg.split(needle).length - 1;

describe('buildChartSvg', () => {
  it('renders a well-formed svg root for every chart in every payload', () => {
    for (const chart of everyChart) {
      const svg = buildChartSvg(chart, 'ru');
      expect(svg.startsWith('<svg ')).toBe(true);
      expect(svg.endsWith('</svg>')).toBe(true);
      expect(svg).toContain('role="img"');
      expect(svg).toContain('class="chart-svg"');
      expect(svg).toContain('data-count=');
      expect(svg).not.toContain('NaN');
      expect(svg).not.toContain('undefined');
    }
  });

  it('draws one value mark per data point', () => {
    for (const chart of everyChart) {
      const svg = buildChartSvg(chart, 'ru');
      const expected =
        chart.type === 'bar' || chart.type === 'histogram' || chart.type === 'line'
          ? chart.data.categories.length * chart.data.series.length
          : chart.type === 'scatter'
            ? chart.data.points.length
            : chart.type === 'funnel'
              ? chart.data.stages.length
              : chart.data.values.flat().length;
      expect(count(svg, 'data-v=')).toBe(expected);
    }
  });

  it('windows bar/line charts to the requested index range', () => {
    for (const chart of everyChart) {
      const max = rangeWindowMax(chart);
      if (max === 0) continue;
      const svg = buildChartSvg(chart, 'ru', { from: max - 3, to: max - 1 });
      const series = 'series' in chart.data ? chart.data.series.length : 1;
      expect(count(svg, 'data-v=')).toBe(3 * series);
      // The window keeps the tail: the last category label survives, the first
      // (when it is outside the window) does not appear as an axis tick.
      const cats = 'categories' in chart.data ? chart.data.categories : [];
      expect(svg).toContain(`data-cat="${cats[cats.length - 1]}"`);
    }
  });

  it('escapes text that would break the markup', () => {
    const chart = everyChart.find((c) => c.type === 'bar');
    if (!chart || chart.type !== 'bar') throw new Error('no bar chart in payloads');
    const hostile: ChartObject = {
      ...chart,
      title: { ru: 'a < b & "c"', en: 'a < b & "c"' },
      data: { ...chart.data, categories: ['<img src=x onerror=alert(1)>', ...chart.data.categories.slice(1)] },
    };
    const svg = buildChartSvg(hostile, 'ru');
    expect(svg).not.toContain('<img');
    expect(svg).toContain('&lt;img');
  });
});
