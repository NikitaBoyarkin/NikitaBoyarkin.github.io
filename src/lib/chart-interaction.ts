// Client controller for every chart on a project page.
//
// Progressive enhancement only: the server-rendered SVG is the complete chart
// (a `<title>` per mark) and the data table in `<details>` is the accessible
// copy. This file adds hover, chips, keyboard and the range filter on top; with
// JS off nothing here runs and nothing is missing.
//
// One delegated listener per host, and the `<svg>` is re-queried after every
// re-render, so replacing it (range filter) cannot leave a stale binding.
import { buildChartSvg } from './chart-svg-build';
import type { ChartWindow, Lang } from './chart-svg-build';
import type { ChartObject } from './charts';

interface Meta {
  type: ChartObject['type'];
  lang: Lang;
  title: string;
  description: string;
  xLabel?: string;
  yLabel?: string;
  labelEvery?: number;
}

const svgOf = (host: HTMLElement): SVGSVGElement | null =>
  host.querySelector<SVGSVGElement>('svg.chart-svg');

const xCenter = (m: Element): number =>
  m instanceof SVGRectElement
    ? m.x.baseVal.value + m.width.baseVal.value / 2
    : (m as SVGCircleElement).cx.baseVal.value;

const yTop = (m: Element): number =>
  m instanceof SVGRectElement ? m.y.baseVal.value : (m as SVGCircleElement).cy.baseVal.value;

/** The chart object the server had, rebuilt from what it left in the DOM:
 *  categories in hit-band order, one value list per series group. */
function chartFromDom(host: HTMLElement, meta: Meta): ChartObject | null {
  const svg = svgOf(host);
  if (!svg) return null;
  const categories = [...svg.querySelectorAll('.hits [data-cat]')].map((n) => n.getAttribute('data-cat') ?? '');
  const series = [...svg.querySelectorAll('.series[data-series]')].map((g) => {
    const marks = [...g.querySelectorAll('[data-v]')];
    return {
      name: marks[0]?.getAttribute('data-name') ?? '',
      values: marks.map((m) => Number(m.getAttribute('data-v'))),
    };
  });
  if (categories.length === 0 || series.length === 0) return null;

  return {
    id: '',
    title: { ru: meta.title, en: meta.title },
    description: { ru: meta.description, en: meta.description },
    xLabel: meta.xLabel ? { ru: meta.xLabel, en: meta.xLabel } : undefined,
    yLabel: meta.yLabel ? { ru: meta.yLabel, en: meta.yLabel } : undefined,
    labelEvery: meta.labelEvery,
    conclusions: [{ ru: '1', en: '1' }],
    type: meta.type,
    data: { categories, series },
  } as unknown as ChartObject;
}

function init(host: HTMLElement): void {
  const meta = JSON.parse(host.dataset.chartMeta ?? '{}') as Meta;
  const frame = host.querySelector<HTMLElement>('.chart-frame');
  const wantsCrosshair = meta.type === 'bar' || meta.type === 'histogram' || meta.type === 'line';

  const tip = document.createElement('div');
  tip.className = 'chart-tip';
  tip.setAttribute('aria-hidden', 'true');
  tip.hidden = true;
  host.appendChild(tip);

  const crosshair = document.createElement('div');
  crosshair.className = 'chart-crosshair';
  crosshair.hidden = true;
  host.appendChild(crosshair);

  const marksAt = (i: number): Element[] => [...host.querySelectorAll(`[data-i="${i}"][data-v]`)];

  // The tooltip is `aria-hidden` (it is decoration for the eye), so the numbers
  // a keyboard user walks past must be announced from somewhere live. Written
  // only on keyboard travel — hover would flood the queue.
  const live = host.querySelector<HTMLElement>('[data-chart-live]');
  const hintId = host.id.replace(/^chart-/, 'chart-kbd-');
  const outOf = (n: number, total: number): string =>
    meta.lang === 'en' ? `${n} of ${total}`
      : meta.lang === 'fr' ? `${n} sur ${total}`
      : `${n} из ${total}`;

  // Re-applied after every re-render: `apply()` replaces the whole <svg>.
  function decorate(svg: SVGSVGElement | null): void {
    if (!svg) return;
    svg.setAttribute('aria-describedby', hintId);
  }

  function hide(): void {
    tip.hidden = true;
    crosshair.hidden = true;
    for (const el of host.querySelectorAll('.is-active')) el.classList.remove('is-active');
  }

  function showAt(i: number, announce = false): void {
    const marks = marksAt(i);
    const svg = svgOf(host);
    if (marks.length === 0 || !svg) return;

    for (const el of host.querySelectorAll('.is-active')) el.classList.remove('is-active');
    for (const m of marks) m.classList.add('is-active');

    const cat = marks[0].getAttribute('data-cat') ?? '';
    const rows = marks
      .map(
        (m) =>
          `<span class="chart-tip-row"><span class="chart-tip-name">${m.getAttribute('data-name') ?? ''}</span><span class="chart-tip-val">${m.getAttribute('data-v') ?? ''}</span></span>`,
      )
      .join('');
    tip.innerHTML = `${cat ? `<span class="chart-tip-cat">${cat}</span>` : ''}${rows}`;
    tip.hidden = false;

    if (announce && live) {
      const spoken = marks
        .map((m) => `${m.getAttribute('data-name') ?? ''} ${m.getAttribute('data-v') ?? ''}`.trim())
        .join(', ');
      live.textContent = cat ? `${cat}: ${spoken}` : spoken;
    }

    const scale = svg.getBoundingClientRect().width / (svg.viewBox.baseVal.width || 1);
    const left = xCenter(marks[0]) * scale;
    const top = yTop(marks[0]) * scale;

    if (wantsCrosshair && frame) {
      crosshair.hidden = false;
      crosshair.style.transform = `translate(${left}px, 0)`;
      crosshair.style.height = `${(svg.viewBox.baseVal.height || 0) * scale}px`;
    }

    // Flip to the left of the anchor when the right edge would overflow.
    const flip = (frame?.clientWidth ?? 0) > 0 && left > (frame?.clientWidth ?? 0) - 160;
    const dx = flip ? left - tip.offsetWidth - 12 : left + 12;
    tip.style.transform = `translate(${Math.max(0, dx)}px, ${Math.max(0, top - 8)}px)`;
  }

  host.addEventListener('pointermove', (event) => {
    const hit = (event.target as Element | null)?.closest('[data-i]');
    if (hit) showAt(Number(hit.getAttribute('data-i')));
    else hide();
  });
  host.addEventListener('pointerleave', hide);

  // Delegated: the range filter replaces the <svg>, so a listener bound to the
  // original node would stop firing after the first drag. Re-query per event.
  host.addEventListener('keydown', (event) => {
    const svg = svgOf(host);
    if (!svg || event.target !== svg) return;
    const n = Number(svg.getAttribute('data-count') ?? '0');
    if (!n) return;
    const current = Number(svg.dataset.index ?? '-1');
    let next: number;
    if (event.key === 'ArrowRight') next = Math.min(n - 1, (current < 0 ? -1 : current) + 1);
    else if (event.key === 'ArrowLeft') next = Math.max(0, current < 0 ? 0 : current - 1);
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = n - 1;
    else if (event.key === 'Escape') return hide();
    else return;
    event.preventDefault();
    svg.dataset.index = String(next);
    showAt(next, true);
  });
  // Focus leaves the card (Tab, or the range slider stealing it) — hide. Bound
  // to the host, because the <svg> is replaced on every range change.
  host.addEventListener('focusout', (event) => {
    const to = event.relatedTarget as Node | null;
    if (!to || !host.contains(to)) hide();
  });
  // Escape must work even when the tooltip was opened by the mouse and the
  // focus sits elsewhere on the page.
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !tip.hidden) hide();
  });

  for (const chip of host.querySelectorAll<HTMLButtonElement>('[data-toggle-series]')) {
    chip.addEventListener('click', () => {
      const j = chip.dataset.toggleSeries ?? '0';
      const off = chip.getAttribute('aria-pressed') === 'true';
      chip.setAttribute('aria-pressed', String(!off));
      for (const node of host.querySelectorAll(`[data-series="${j}"], [data-legend="${j}"]`)) {
        node.classList.toggle('is-off', !off);
      }
    });
  }

  // Range filter: re-render through the same builder the server used, so the
  // windowed chart and the full chart cannot disagree.
  const range = host.querySelector<HTMLInputElement>('[data-chart-window]');
  if (range) {
    const total = Number(range.max);
    // Snapshot the full chart before the first replacement: after a drag the
    // DOM holds only the window, and re-reading it would shrink the next one.
    const base = chartFromDom(host, meta);
    const apply = (): void => {
      const current = svgOf(host);
      if (!base || !current) return;
      const keep = Math.min(total, Math.max(1, Number(range.value)));
      const win: ChartWindow = { from: total - keep, to: total - 1 };
      const holder = document.createElement('div');
      holder.innerHTML = buildChartSvg(base, meta.lang, win);
      const next = holder.firstElementChild;
      if (!next) return;
      current.replaceWith(next);
      const swapped = svgOf(host);
      swapped?.setAttribute('data-count', String(keep));
      decorate(swapped);
      // "12" alone is meaningless to a screen reader; say what it counts.
      range.setAttribute('aria-valuetext', outOf(keep, total));
      hide();
    };
    range.setAttribute('aria-valuetext', outOf(Number(range.value), total));
    range.addEventListener('input', apply);
    host.querySelector('[data-chart-window-reset]')?.addEventListener('click', () => {
      range.value = range.max;
      apply();
    });
  }

  // Charts without a range control never re-render, so this is their only pass.
  decorate(svgOf(host));
}

for (const host of document.querySelectorAll<HTMLElement>('[data-chart-host]')) init(host);
