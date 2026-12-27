// Shared SVG geometry helpers for the hand-built chart components.
// Browser-safe on purpose: no node:*, no zod, no astro imports.
import type { Locale } from './i18n';

export interface LocalizedText {
  ru: string;
  en: string;
  fr?: string;
}

/** The label in `lang`, falling back to EN when a chart has no French wording. */
export function localizedText(value: LocalizedText, lang: Locale): string {
  if (lang === 'ru') return value.ru;
  if (lang === 'fr') return value.fr ?? value.en;
  return value.en;
}

export function round(x: number): number {
  return Math.round(x * 100) / 100;
}

export function fmt(v: number): string {
  return Number.isInteger(v) ? String(v) : String(Math.round(v * 100) / 100);
}

export function niceMax(v: number): number {
  if (v <= 0) return 1;
  const exp = Math.floor(Math.log10(v));
  const base = Math.pow(10, exp);
  const f = v / base;
  const nice = f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10;
  return nice * base;
}

// Returns tick values 0 → max (inclusive), at a "nice" step.
export function ticksFor(max: number, count = 4): number[] {
  const raw = max / Math.max(1, count);
  const exp = Math.floor(Math.log10(Math.max(raw, 1e-9)));
  const base = Math.pow(10, exp);
  const f = raw / base;
  const step = (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * base;
  const out: number[] = [];
  for (let t = 0; t <= max + 1e-9; t += step) out.push(round(t));
  return out;
}

// Ticks plus an axis top that is always >= maxValue. The last "nice" tick can
// fall below the data (e.g. 331 → …,300), which would render bars/points above
// the axis; when that happens, extend the axis by one step so nothing overflows.
export function axisTicks(maxValue: number, count = 4): { ticks: number[]; top: number } {
  const ticks = ticksFor(maxValue, count);
  let top = ticks[ticks.length - 1] || 1;
  if (maxValue > top) {
    const step = ticks.length > 1 ? ticks[1] - ticks[0] : top;
    top = round(Math.ceil(maxValue / step) * step);
    ticks.push(top);
  }
  return { ticks, top };
}

// Compact coordinate helper so components don't repeat the margin/scale math.
export interface ChartArea {
  w: number;
  h: number;
  ml: number;
  mr: number;
  mt: number;
  mb: number;
  pw: number;
  ph: number;
}

export function area(w: number, h: number, ml: number, mr: number, mt: number, mb: number): ChartArea {
  return { w, h, ml, mr, mt, mb, pw: w - ml - mr, ph: h - mt - mb };
}

export function linearScale(domainMin: number, domainMax: number, pxMin: number, pxMax: number) {
  const span = domainMax - domainMin || 1;
  return (v: number) => pxMin + ((v - domainMin) / span) * (pxMax - pxMin);
}

// Series palette — dataviz teal first (the site's dedicated chart accent), then
// the coral action accent and neutrals. CSS variables resolve per theme.
// Lives here, not in charts.ts, so the client bundle never pulls node:fs in.
export const CHART_PALETTE = [
  'var(--text-accent-dataviz)',
  'var(--text-accent)',
  'var(--text-muted)',
  'var(--text-normal)',
];

export const palette = (j: number): string => CHART_PALETTE[j % CHART_PALETTE.length] as string;

// --- markup helpers shared by the build-time and client-side chart renderer ---

const esc = (s: string): string =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export type AttrVal = string | number | undefined | null | false;
export type Attrs = Record<string, AttrVal>;

function attrs(a: Attrs): string {
  let out = '';
  for (const [k, v] of Object.entries(a)) {
    if (v === undefined || v === null || v === false) continue;
    out += ` ${k}="${typeof v === 'number' ? String(v) : esc(String(v))}"`;
  }
  return out;
}

/** Explicit close tag, matching Astro's SVG serialisation so a built-page diff
 *  stays readable. */
export function el(tag: string, a: Attrs, children?: string): string {
  return children === undefined || children === ''
    ? `<${tag}${attrs(a)}></${tag}>`
    : `<${tag}${attrs(a)}>${children}</${tag}>`;
}

export const text = (a: Attrs, s: string): string => el('text', a, esc(s));
export const escText = esc;