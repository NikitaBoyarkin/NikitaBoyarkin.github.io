// Single source of geometry AND markup for every project-page chart.
//
// The five chart components used to compute coordinates in their .astro
// frontmatter. A range filter has to re-place every mark in the browser, and a
// second geometry implementation there is exactly the drift
// `.claude/rules/claim-mechanism.md` forbids. So geometry returns markup from
// one function, called by the server at build and by the controller on re-window.
//
// Consequences: the markup is a string, so it carries no `data-astro-cid-*`
// scope hash — chart styles are global in `src/styles/charts.css`; every mark
// carries `data-i`/`data-s`/`data-v` so the controller reads values from the
// DOM instead of a duplicated JSON payload; `<title>` stays, so with JS off
// this is still the whole chart.
import type { ChartObject } from './charts';
import {
  area,
  axisTicks,
  ticksFor,
  linearScale,
  fmt,
  round,
  el,
  text,
  escText,
  palette,
  localizedText,
} from './chart-svg';

import type { Locale } from './i18n';

export type Lang = Locale;

/** Inclusive index window over the x categories. Bar/line only. */
export interface ChartWindow {
  from: number;
  to: number;
}

const ariaOf = (chart: ChartObject, lang: Lang): string =>
  `${localizedText(chart.title, lang)}. ${localizedText(chart.description, lang)}`;

/** Upper bound of the range slider, or 0 when the chart cannot be windowed.
 *  Fewer than six points is not worth a control. */
export function rangeWindowMax(chart: ChartObject): number {
  if (chart.type !== 'bar' && chart.type !== 'histogram' && chart.type !== 'line') return 0;
  const n = chart.data.categories.length;
  return n >= 6 ? n : 0;
}

interface RootMeta {
  type: ChartObject['type'];
  w: number;
  h: number;
  ariaLabel: string;
  /** Marks the keyboard crosshair can walk (`data-count`). */
  count: number;
}

function root(meta: RootMeta, inner: string): string {
  return el(
    'svg',
    {
      viewBox: `0 0 ${meta.w} ${meta.h}`,
      width: meta.w,
      height: meta.h,
      role: 'img',
      'aria-label': meta.ariaLabel,
      preserveAspectRatio: 'xMidYMid meet',
      class: 'chart-svg',
      'data-type': meta.type,
      'data-count': meta.count,
      // Keyboard entry point: the controller moves a crosshair with ←/→.
      tabindex: '0',
    },
    inner,
  );
}

// Legend is drawn inside the SVG for every multi-series chart, but it is only
// clickable through the controller — a `role="img"` subtree is not a control
// surface. The accessible toggle is the chip row `ChartCard` renders in HTML.
function legendBarLine(ml: number, series: { name: string }[], marker: 'rect' | 'line'): string {
  const items = series
    .map((s, j) => {
      const glyph =
        marker === 'rect'
          ? el('rect', { x: 0, y: -7, width: 11, height: 11, rx: 2, fill: palette(j) })
          : el('line', { x1: 0, y1: 0, x2: 13, y2: 0, stroke: palette(j), 'stroke-width': 3 });
      const tx =
        marker === 'rect'
          ? text({ x: 16, y: 1, class: 'legend-label' }, s.name)
          : text({ x: 19, y: 3, class: 'legend-label' }, s.name);
      return el('g', { transform: `translate(${ml + j * 140}, 12)`, 'data-legend': j }, glyph + tx);
    })
    .join('');
  return el('g', { class: 'legend legend-series' }, items);
}

function axisCaptions(
  chart: ChartObject,
  lang: Lang,
  a: { ml: number; pw: number; h: number },
): string {
  const xLabel = chart.xLabel?.[lang];
  const yLabel = chart.yLabel?.[lang];
  let out = '';
  if (xLabel) out += text({ x: a.ml + a.pw / 2, y: a.h - 6, 'text-anchor': 'middle', class: 'axis-caption' }, xLabel);
  if (yLabel) {
    const mid = Math.round(a.h / 2);
    out += text(
      { x: 10, y: mid, class: 'axis-caption', 'text-anchor': 'middle', transform: `rotate(-90 10 ${mid})` },
      yLabel,
    );
  }
  return out;
}

function slice(win: ChartWindow | undefined, len: number): { from: number; to: number } {
  return win
    ? { from: Math.max(0, win.from), to: Math.min(len - 1, win.to) }
    : { from: 0, to: len - 1 };
}

// --------------------------------------------------------------------- bar

function buildBar(chart: ChartObject & { type: 'bar' | 'histogram' }, lang: Lang, win?: ChartWindow): string {
  const all = chart.data;
  const { from, to } = slice(win, all.categories.length);
  const categories = all.categories.slice(from, to + 1);
  const series = all.series.map((s) => ({ name: s.name, values: s.values.slice(from, to + 1) }));

  const n = categories.length;
  const k = series.length;
  const xLabel = chart.xLabel?.[lang];
  const H = n > 1 ? 300 : 240;
  const a = area(640, H, 54, 14, k > 1 ? 34 : 18, xLabel ? 72 : 54);

  // Delta bars can fall below zero; the axis then needs a zero baseline inside
  // the plot, extended downward by whole steps of the same nice increment.
  const values = series.flatMap((s) => s.values);
  const max = Math.max(0, ...values);
  const min = Math.min(0, ...values);
  const { ticks: posTicks, top } = axisTicks(max, 4);
  const step = posTicks.length > 1 ? posTicks[1] - posTicks[0] : top;
  const floor = min < 0 ? -Math.ceil(-min / step) * step : 0;
  const ticks =
    min < 0
      ? Array.from({ length: Math.round((top - floor) / step) + 1 }, (_, i) => round(floor + i * step))
      : posTicks;
  const y = linearScale(floor, top, a.ml + a.ph, a.ml);
  const gw = a.pw / n;
  const bw = Math.min((gw * 0.66) / k, 44);
  const xc = (i: number) => a.ml + gw * i + gw / 2;
  const showValues = n * k <= 16;
  const labelEvery = chart.labelEvery ?? 1;

  const grid = ticks.map((t) => el('line', { x1: a.ml, y1: y(t), x2: a.w - a.mr, y2: y(t), class: 'gridline' })).join('');
  const yAxis = ticks
    .map((t) => text({ x: a.ml - 8, y: y(t) + 3, 'text-anchor': 'end', class: 'axis-label' }, fmt(t)))
    .join('');

  // Hit bands first, so an empty part of a column is hoverable too — the
  // crosshair needs the category under the pointer, not only the bar.
  const hits = categories
    .map((c, i) =>
      el('rect', {
        x: a.ml + gw * i,
        y: a.ml,
        width: gw,
        height: a.ph,
        fill: 'transparent',
        class: 'hit',
        'data-i': i,
        'data-cat': c,
      }),
    )
    .join('');

  const bars = series
    .map((s, j) =>
      el(
        'g',
        { class: 'series', 'data-series': j },
        s.values
          .map((v, i) => {
            const bx = xc(i) - (k * bw) / 2 + j * bw;
            const y0 = y(0);
            return el('g', {}, [
              el('title', {}, escText(`${categories[i]} — ${s.name}: ${fmt(v)}`)),
              el('rect', {
                x: bx,
                y: v >= 0 ? y(v) : y0,
                width: bw,
                height: Math.abs(y0 - y(v)),
                rx: 3,
                fill: palette(j),
                class: 'bar',
                'data-i': i,
                'data-s': j,
                'data-v': v,
                'data-cat': categories[i],
                'data-name': s.name,
              }),
              showValues
                ? text(
                    { x: bx + bw / 2, y: v >= 0 ? y(v) - 4 : y(v) + 12, 'text-anchor': 'middle', class: 'value-label' },
                    fmt(v),
                  )
                : '',
            ].join(''));
          })
          .join(''),
      ),
    )
    .join('');

  const xAxis = categories
    .map((c, i) =>
      i % labelEvery === 0
        ? text({ x: xc(i), y: a.ml + a.ph + 18, 'text-anchor': 'middle', class: 'axis-label' }, c)
        : '',
    )
    .join('');

  return root(
    { type: chart.type, w: a.w, h: a.h, ariaLabel: ariaOf(chart, lang), count: n },
    [
      el('g', { class: 'grid' }, grid),
      el('g', { class: 'y-axis' }, yAxis),
      el('g', { class: 'hits' }, hits),
      el('g', { class: 'bars' }, bars),
      el('g', { class: 'x-axis' }, xAxis),
      axisCaptions(chart, lang, a),
      k > 1 ? legendBarLine(a.ml, series, 'rect') : '',
    ].join(''),
  );
}

// -------------------------------------------------------------------- line

function buildLine(chart: ChartObject & { type: 'line' }, lang: Lang, win?: ChartWindow): string {
  const all = chart.data;
  const { from, to } = slice(win, all.categories.length);
  const categories = all.categories.slice(from, to + 1);
  const series = all.series.map((s) => ({ name: s.name, values: s.values.slice(from, to + 1) }));

  const n = categories.length;
  const k = series.length;
  const xLabel = chart.xLabel?.[lang];
  const a = area(640, 300, 54, 14, k > 1 ? 34 : 18, xLabel ? 72 : 54);

  const allVals = series.flatMap((s) => s.values);
  const dataMin = Math.min(0, ...allVals);
  const dataMax = Math.max(...allVals);
  const negTicks = ticksFor(-dataMin, 4);
  const min = dataMin < 0 ? -negTicks[negTicks.length - 1] : 0;
  const { ticks: relTicks, top: relTop } = axisTicks(dataMax - min, 4);
  const max = min + relTop;
  const ticks = relTicks.map((t) => min + t);
  const y = linearScale(min, max, a.ml + a.ph, a.ml);
  const gw = a.pw / n;
  const xc = (i: number) => a.ml + gw * i + gw / 2;
  const labelEvery = chart.labelEvery ?? 1;
  const poly = (values: number[]) => values.map((v, i) => `${i === 0 ? 'M' : 'L'} ${xc(i)} ${y(v)}`).join(' ');

  const grid = ticks.map((t) => el('line', { x1: a.ml, y1: y(t), x2: a.w - a.mr, y2: y(t), class: 'gridline' })).join('');
  const yAxis = ticks
    .map((t) => text({ x: a.ml - 8, y: y(t) + 3, 'text-anchor': 'end', class: 'axis-label' }, fmt(t)))
    .join('');

  const hits = categories
    .map((c, i) =>
      el('rect', {
        x: a.ml + gw * i,
        y: a.ml,
        width: gw,
        height: a.ph,
        fill: 'transparent',
        class: 'hit',
        'data-i': i,
        'data-cat': c,
      }),
    )
    .join('');

  const lines = series
    .map((s, j) =>
      el(
        'g',
        { class: 'series', 'data-series': j },
        [
          el('title', {}, escText(s.name)),
          el('path', {
            d: poly(s.values),
            fill: 'none',
            stroke: palette(j),
            'stroke-width': 2.5,
            'stroke-linejoin': 'round',
            'stroke-linecap': 'round',
          }),
          s.values
            .map((v, i) =>
              el('g', {}, [
                el('title', {}, escText(`${categories[i]} — ${s.name}: ${fmt(v)}`)),
                el('circle', {
                  cx: xc(i),
                  cy: y(v),
                  r: 3.2,
                  fill: palette(j),
                  class: 'dot',
                  'data-i': i,
                  'data-s': j,
                  'data-v': v,
                  'data-cat': categories[i],
                  'data-name': s.name,
                }),
              ].join('')),
            )
            .join(''),
        ].join(''),
      ),
    )
    .join('');

  const xAxis = categories
    .map((c, i) =>
      i % labelEvery === 0 ? text({ x: xc(i), y: a.ml + a.ph + 18, 'text-anchor': 'middle', class: 'axis-label' }, c) : '',
    )
    .join('');

  return root(
    { type: 'line', w: a.w, h: a.h, ariaLabel: ariaOf(chart, lang), count: n },
    [
      el('g', { class: 'grid' }, grid),
      el('g', { class: 'y-axis' }, yAxis),
      min < 0 ? el('line', { x1: a.ml, y1: y(0), x2: a.w - a.mr, y2: y(0), class: 'zero-line' }) : '',
      el('g', { class: 'hits' }, hits),
      el('g', { class: 'lines' }, lines),
      el('g', { class: 'x-axis' }, xAxis),
      axisCaptions(chart, lang, a),
      k > 1 ? legendBarLine(a.ml, series, 'line') : '',
    ].join(''),
  );
}

// ------------------------------------------------------------ cohort matrix

function buildCohort(chart: ChartObject & { type: 'cohort-heatmap' }, lang: Lang): string {
  const { cohorts, periods, values, unit } = chart.data;
  const rows = cohorts.length;
  const cols = periods.length;

  const ml = 110;
  const mr = 10;
  const mt = 52;
  const mb = 42;
  const W = 640;
  const cellW = (W - ml - mr) / cols;
  const cellH = Math.min(48, (300 - mt - mb) / rows);
  const H = Math.max(240, mt + mb + rows * cellH);

  const maxVal = Math.max(0, ...values.flatMap((r) => r));
  const denom = unit === 'percent' ? 100 : maxVal || 1;
  const intensity = (v: number) => Math.min(1, Math.max(0, v / denom));
  const cx = (c: number) => ml + cellW * c + cellW / 2;
  const cy = (r: number) => mt + cellH * r + cellH / 2;
  const showText = cellW >= 32 && cellH >= 24;
  const suffix = unit === 'percent' ? '%' : '';

  const rowLabels = cohorts
    .map((c, r) => text({ x: ml - 10, y: cy(r) + 4, 'text-anchor': 'end', class: 'row-label' }, c))
    .join('');
  const colLabels = periods
    .map((p, c) => {
      const rot = cellW < p.length * 6.5;
      return text(
        {
          x: cx(c),
          y: mt - 10,
          'text-anchor': rot ? 'end' : 'middle',
          transform: rot ? `rotate(-40 ${cx(c)} ${mt - 10})` : undefined,
          class: 'col-label',
        },
        p,
      );
    })
    .join('');

  const cells = values
    .map((row, r) =>
      row
        .map((v, c) =>
          el('g', {}, [
            el('title', {}, escText(`${cohorts[r]} · ${periods[c]}: ${fmt(v)}${suffix}`)),
            el('rect', {
              x: ml + cellW * c + 1.5,
              y: mt + cellH * r + 1.5,
              width: cellW - 3,
              height: cellH - 3,
              rx: 4,
              fill: 'var(--text-accent-dataviz)',
              'fill-opacity': 0.1 + 0.9 * intensity(v),
              class: 'cell',
              'data-i': r,
              'data-s': c,
              'data-v': v,
              'data-cat': `${cohorts[r]} · ${periods[c]}`,
              'data-name': cohorts[r],
            }),
            showText
              ? text({ x: cx(c), y: cy(r) + 4, 'text-anchor': 'middle', class: 'cell-value' }, `${fmt(v)}${suffix}`)
              : '',
          ].join('')),
        )
        .join(''),
    )
    .join('');

  const scale = el('g', { class: 'legend' }, [
    el('rect', { x: ml, y: H - 24, width: 130, height: 8, rx: 4, fill: 'var(--text-accent-dataviz)', 'fill-opacity': 0.12 }),
    el('rect', { x: ml + 43, y: H - 24, width: 44, height: 8, rx: 4, fill: 'var(--text-accent-dataviz)', 'fill-opacity': 0.5 }),
    el('rect', { x: ml + 87, y: H - 24, width: 43, height: 8, rx: 4, fill: 'var(--text-accent-dataviz)', 'fill-opacity': 1 }),
    text({ x: ml, y: H - 8, class: 'legend-label' }, '0'),
    text({ x: ml + 130, y: H - 8, 'text-anchor': 'end', class: 'legend-label' }, `${fmt(denom)}${suffix}`),
  ].join(''));

  return root(
    { type: 'cohort-heatmap', w: W, h: H, ariaLabel: ariaOf(chart, lang), count: rows },
    [
      el('g', { class: 'rows' }, rowLabels),
      el('g', { class: 'cols' }, colLabels),
      el('g', { class: 'cells' }, cells),
      scale,
    ].join(''),
  );
}

// ------------------------------------------------------------------- funnel

function buildFunnel(chart: ChartObject & { type: 'funnel' }, lang: Lang): string {
  const stages = chart.data.stages;
  const top = Math.max(0, ...stages.map((s) => s.value)) || 1;

  const W = 640;
  const ml = 16;
  const mr = 84;
  const rowH = 56;
  const H = 26 + stages.length * rowH + 14;
  const pw = W - ml - mr;
  const barW = (v: number) => Math.max(pw * 0.22, (pw * 0.86 * v) / top);
  const barX = (w: number) => ml + (pw - w) / 2;
  const rowY = (i: number) => 26 + i * rowH;
  const barH = 26;

  const rows = stages
    .map((s, i) => {
      const w = barW(s.value);
      const x = barX(w);
      const yy = rowY(i);
      const pct = Math.round((s.value / top) * 1000) / 10;
      return el('g', {}, [
        // The tooltip on each funnel bar. `% of max` used to be a hard-coded
        // Russian fragment inside an otherwise localised chart, so a French
        // funnel announced itself in Russian to a screen reader.
        el(
          'title',
          {},
          escText(
            `${s.label}: ${fmt(s.value)} (${fmt(pct)}${localizedText(
              { ru: '% от макс.', en: '% of max', fr: '% du max' },
              lang,
            )})`,
          ),
        ),
        el('rect', {
          x,
          y: yy,
          width: w,
          height: barH,
          rx: 5,
          fill: 'var(--text-accent-dataviz)',
          class: 'bar',
          'data-i': i,
          'data-v': s.value,
          'data-cat': s.label,
          'data-name': s.label,
        }),
        text({ x: x + 10, y: yy + barH / 2 + 4, class: 'stage-label' }, s.label),
        text({ x: x + w + 10, y: yy + barH / 2 + 4, class: 'stage-value' }, fmt(s.value)),
      ].join(''));
    })
    .join('');

  return root(
    { type: 'funnel', w: W, h: H, ariaLabel: ariaOf(chart, lang), count: stages.length },
    el('g', { class: 'stages' }, rows),
  );
}

// ------------------------------------------------------------------ scatter

function buildScatter(chart: ChartObject & { type: 'scatter' }, lang: Lang): string {
  const points = chart.data.points;
  const groups = [...new Set(points.map((p) => p.label).filter((l): l is string => Boolean(l)))];
  const hasLegend = groups.length > 1;

  const a = area(640, 300, 54, 14, hasLegend ? 34 : 18, 54);
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const padX = (Math.max(...xs) - Math.min(...xs)) * 0.08 || 1;
  const padY = (Math.max(...ys) - Math.min(...ys)) * 0.08 || 1;
  const xMin = Math.min(...xs) - padX;
  const xMax = Math.max(...xs) + padX;
  const yMin = Math.min(...ys) - padY;
  const yMax = Math.max(...ys) + padY;

  const xTicks = ticksFor(xMax - xMin, 4).map((t) => xMin + t);
  const yTicks = ticksFor(yMax - yMin, 4).map((t) => yMin + t);
  const sx = linearScale(xMin, xMax, a.ml, a.ml + a.pw);
  const sy = linearScale(yMin, yMax, a.ml + a.ph, a.ml);
  const colorFor = (label?: string) =>
    hasLegend && label ? palette(groups.indexOf(label)) : 'var(--text-accent-dataviz)';

  const vGrid = xTicks.map((t) => el('line', { x1: sx(t), y1: a.ml, x2: sx(t), y2: a.ml + a.ph, class: 'gridline' })).join('');
  const hGrid = yTicks.map((t) => el('line', { x1: a.ml, y1: sy(t), x2: a.ml + a.pw, y2: sy(t), class: 'gridline' })).join('');
  const xAxis = xTicks.map((t) => text({ x: sx(t), y: a.ml + a.ph + 18, 'text-anchor': 'middle', class: 'axis-label' }, fmt(t))).join('');
  const yAxis = yTicks.map((t) => text({ x: a.ml - 8, y: sy(t) + 3, 'text-anchor': 'end', class: 'axis-label' }, fmt(t))).join('');

  const dots = points
    .map((p, i) =>
      el('g', {}, [
        el('title', {}, escText(`${p.label ?? ''} x=${fmt(p.x)}, y=${fmt(p.y)}`)),
        el('circle', {
          cx: sx(p.x),
          cy: sy(p.y),
          r: 4.5,
          fill: colorFor(p.label),
          class: 'dot',
          'data-i': i,
          'data-s': p.label ? groups.indexOf(p.label) : 0,
          // Scatter has no single y to read, so the tooltip cell carries both.
          'data-v': `${fmt(p.x)} × ${fmt(p.y)}`,
          'data-x': p.x,
          'data-y': p.y,
          'data-cat': p.label ?? '',
          'data-name': p.label ?? '',
        }),
      ].join('')),
    )
    .join('');

  const legend = hasLegend
    ? el(
        'g',
        { class: 'legend' },
        groups
          .map((g, j) =>
            el('g', { transform: `translate(${a.ml + j * 150}, 12)`, 'data-legend': j }, [
              el('circle', { cx: 6, cy: -2, r: 5, fill: palette(j) }),
              text({ x: 16, y: 2, class: 'legend-label' }, g),
            ].join('')),
          )
          .join(''),
      )
    : '';

  return root(
    { type: 'scatter', w: a.w, h: a.h, ariaLabel: ariaOf(chart, lang), count: points.length },
    [
      el('g', { class: 'v-grid' }, vGrid),
      el('g', { class: 'h-grid' }, hGrid),
      el('g', { class: 'x-axis' }, xAxis),
      el('g', { class: 'y-axis' }, yAxis),
      el('g', { class: 'points' }, dots),
      axisCaptions(chart, lang, a),
      legend,
    ].join(''),
  );
}

// -------------------------------------------------------------------- entry

export function buildChartSvg(chart: ChartObject, lang: Lang, win?: ChartWindow): string {
  switch (chart.type) {
    case 'bar':
    case 'histogram':
      return buildBar(chart, lang, win);
    case 'line':
      return buildLine(chart, lang, win);
    case 'cohort-heatmap':
      return buildCohort(chart, lang);
    case 'funnel':
      return buildFunnel(chart, lang);
    case 'scatter':
      return buildScatter(chart, lang);
  }
}
