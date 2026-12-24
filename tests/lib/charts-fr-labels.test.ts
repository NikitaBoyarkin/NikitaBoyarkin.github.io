import { describe, it, expect } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { dataLabel } from '../../src/lib/charts';

/**
 * A chart's *data* labels — x-axis categories, series names, funnel stages,
 * scatter points — are a plain `string`, not `{ru,en}` like the chart's title
 * and description. That is deliberate (a category is often a date or a number),
 * but it means a French project page would print the authored Russian words
 * under a French heading.
 *
 * `dataLabel` maps them for `fr` and leaves RU/EN untouched. This test is the
 * mechanism that keeps the map honest: every Cyrillic data label that exists in
 * `src/data/charts/*.json` must have a French entry, so adding a chart in
 * Russian fails here instead of shipping a bilingual page.
 *
 * It reads the artifacts, not the map: a map entry nobody uses is caught by the
 * second assertion.
 */

const CHARTS_DIR = join(import.meta.dir, '..', '..', 'src', 'data', 'charts');
const CYRILLIC = /[\u0400-\u04ff]/;

interface ChartFile {
  charts: {
    data?: {
      categories?: string[];
      series?: { name: string }[];
      stages?: { label: string }[];
      points?: { label?: string }[];
      cohorts?: string[];
      periods?: string[];
    };
  }[];
}

/** Every authored data label that contains Cyrillic. */
function cyrillicLabels(): string[] {
  const out = new Set<string>();
  for (const file of readdirSync(CHARTS_DIR).filter((f) => f.endsWith('.json'))) {
    const payload = JSON.parse(readFileSync(join(CHARTS_DIR, file), 'utf8')) as ChartFile;
    for (const chart of payload.charts) {
      const data = chart.data ?? {};
      const labels: (string | undefined)[] = [
        ...(data.categories ?? []),
        ...(data.series ?? []).map((s) => s.name),
        ...(data.stages ?? []).map((s) => s.label),
        ...(data.points ?? []).map((p) => p.label),
        ...(data.cohorts ?? []),
        ...(data.periods ?? []),
      ];
      for (const label of labels) {
        if (typeof label === 'string' && CYRILLIC.test(label)) out.add(label);
      }
    }
  }
  return [...out].sort();
}

describe('chart data labels carry a French wording', () => {
  it('every Cyrillic data label has an fr entry', () => {
    const missing = cyrillicLabels().filter((label) => dataLabel(label, 'fr') === label);
    expect(missing).toEqual([]);
  });

  it('every Cyrillic data label has an en entry too', () => {
    const missing = cyrillicLabels().filter((label) => dataLabel(label, 'en') === label);
    expect(missing).toEqual([]);
  });

  it('a mapped label really changes under fr and en and stays put under ru', () => {
    const sample = cyrillicLabels()[0];
    expect(sample).toBeDefined();
    expect(dataLabel(sample, 'fr')).not.toBe(sample);
    expect(dataLabel(sample, 'en')).not.toBe(sample);
    expect(dataLabel(sample, 'ru')).toBe(sample);
  });
});
