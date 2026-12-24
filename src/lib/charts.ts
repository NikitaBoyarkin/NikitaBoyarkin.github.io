import { z } from 'astro/zod';
import type { Locale } from './i18n';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';

// Contract for src/data/charts/<slug>.json — the payload subagents produce per
// project page. Every chart card renders as: title → description (above the
// SVG) → chart → conclusions (below). All text fields are bilingual {ru, en}.
// Business rules enforced here: conclusions must cite concrete numbers, series
// lengths must align with categories, cohort matrices must be rectangular.

export const CHART_TYPES = ['bar', 'line', 'cohort-heatmap', 'funnel', 'scatter', 'histogram'] as const;
export type ChartType = (typeof CHART_TYPES)[number];

/**
 * A chart label, in every locale the site ships. `fr` is optional on purpose:
 * a chart added for a RU/EN page still renders on a French project page, and
 * `localizedText` falls back to the EN wording rather than to an empty string.
 * Data labels (categories, series, stages, points) get French wording from
 * `DATA_LABEL_FR` in `chartForLocale`.
 */
const localized = z.object({
  ru: z.string().min(1),
  en: z.string().min(1),
  fr: z.string().min(1).optional(),
});
export type LocalizedText = z.infer<typeof localized>;

/**
 * French wording for the DATA labels inside a chart — the x-axis categories, the
 * series legend, funnel stages and scatter point labels.
 *
 * Why a map and not a schema change: those fields are a plain `string`
 * (`barData.categories`, `series[].name`, `funnelData.stages[].label`), because
 * a chart's data is data — the shape a reader scans, not prose. Making every one
 * of them a `{ru,en,fr}` object would double the artifact for 32 distinct
 * strings across 4 of the 11 chart files, and a category that is a date or a
 * number has nothing to translate.
 *
 * `chartsForLocale` applies the map for French and leaves RU and EN exactly as
 * they were (EN pages have always shown the authored RU data labels; that is a
 * pre-existing gap, not one this file introduces). `tests/lib/charts.test.ts`
 * fails when a Cyrillic data label has no entry here, so the map cannot go stale
 * while the artifacts grow.
 */
const DATA_LABEL_FR: Record<string, string> = {
  '0 · Без приветствия': '0 · Sans accueil',
  '1 · Приветствие + согласие': '1 · Accueil + consentement',
  '2 · Оффер': '2 · Offre',
  '3 · Встреча': '3 · Rendez-vous',
  '4 · Квалификация': '4 · Qualification',
  'Шаг 1 · Приветствие + согласие': 'Étape 1 · Accueil + consentement',
  'Шаг 2 · Оффер': 'Étape 2 · Offre',
  'Шаг 3 · Встреча': 'Étape 3 · Rendez-vous',
  'Шаг 4 · Квалификация': 'Étape 4 · Qualification',
  Активация: 'Activation',
  'В зоне риска': 'À risque',
  'Доля выручки, %': 'Part du chiffre d\'affaires, %',
  'Дошёл до оффера и дальше': "Jusqu'à l'offre et au-delà",
  Звонки: 'Appels',
  'Звонков в час': 'Appels par heure',
  Клиенты: 'Clients',
  Лояльные: 'Fidèles',
  'Молчание (user: ...)': 'Silence (user: …)',
  Набрано: 'Numérotés',
  'Нет диалога (мгновенный сброс/автоответчик)': 'Pas de dialogue (raccroché aussitôt/répondeur)',
  'Нужно внимание': 'À surveiller',
  'Ответил, но сорвался на шаге 1': "A répondu mais a décroché à l'étape 1",
  'Потенциально лояльные': 'Potentiellement fidèles',
  'Сброс на приветствии (клиент не ответил)': "Raccroché à l'accueil (client sans réponse)",
  Спящие: 'Endormis',
  'Средняя длительность, сек': 'Durée moyenne, s',
  'Средняя ценность': 'Valeur moyenne',
  Чемпионы: 'Champions',
  десерты: 'desserts',
  закуски: 'entrées',
  напитки: 'boissons',
  пицца: 'pizzas',
  // Authored English prose labels (RFM segments, sales-call outcomes, A/B
  // arms) — a French page should not print English category names either.
  // Proper nouns, acronyms, model names and snake_case column identifiers stay
  // as authored.
  'Accept rate': 'Taux d’acceptation',
  'Aggregator X': 'Agrégateur X',
  Anomaly: 'Anomalie',
  'App Install': 'Installation de l’application',
  'Assisted': 'Assisté',
  'At Risk': 'À risque',
  'Avg sample size vs fixed': 'Taille d’échantillon moyenne vs fixe',
  'Best effective cost': 'Meilleur coût effectif',
  'Blended LTV/CAC': 'LTV/CAC global',
  'Card Ordered': 'Carte commandée',
  'Card ordered': 'Carte commandée',
  'Card ordered → First TX': 'Carte commandée → Première TX',
  'Casual': 'Occasionnels',
  'Casual Users': 'Utilisateurs occasionnels',
  'Churn rate': 'Taux de churn',
  'Control': 'Contrôle',
  'Control (automated)': 'Contrôle (automatisé)',
  'Control (generic)': 'Contrôle (générique)',
  'Cumulative revenue': 'Revenu cumulé',
  'Digital Newcomers 45+': 'Nouveaux arrivants numériques 45+',
  'Dormant': 'Endormis',
  'Dormant Users': 'Utilisateurs endormis',
  'False-positive rate': 'Taux de faux positifs',
  'Family Budgeters': 'Budgets familiaux',
  'Fintech Liquidity': 'Liquidité fintech',
  'First TX': 'Première TX',
  'First-touch': 'Premier contact',
  'Free post-fix': 'Gratuit après correctif',
  'Free pre-fix': 'Gratuit avant correctif',
  'Free→Premium': 'Gratuit→Premium',
  'Global FX Desk': 'Desk FX mondial',
  'Growth': 'Croissance',
  'Growth Users': 'Utilisateurs en croissance',
  'Human-assisted': 'Assistance humaine',
  'Injected (truth)': 'Injecté (vérité)',
  'Install → Registration': 'Installation → Inscription',
  'Interbank Prime': 'Prime interbancaire',
  'KYC Complete': 'KYC terminé',
  'KYC Start': 'Début du KYC',
  'KYC complete': 'KYC terminé',
  'KYC complete → Card ordered': 'KYC terminé → Carte commandée',
  'KYC start': 'Début du KYC',
  'KYC start → KYC complete': 'Début du KYC → KYC terminé',
  'Last-touch': 'Dernier contact',
  'Light-touch': 'Contact léger',
  'Lost': 'Perdus',
  'Loyal': 'Fidèles',
  'Naive': 'Naïf',
  'Needs Attention': 'À surveiller',
  'Net margin': 'Marge nette',
  'New': 'Nouveaux',
  'Overall conversion': 'Conversion globale',
  'Paid Social': 'Réseaux sociaux payants',
  'Paid social': 'Réseaux sociaux payants',
  'Potential': 'Potentiels',
  'Post-fix': 'Après correctif',
  'Pre-fix': 'Avant correctif',
  'Premium Status': 'Statut Premium',
  'Premium post-fix': 'Premium après correctif',
  'Premium pre-fix': 'Premium avant correctif',
  'Processing / support': 'Traitement / support',
  'Quoted': 'Devis émis',
  'Recovered (DiD)': 'Récupéré (DiD)',
  'Regional Bank': 'Banque régionale',
  'Registration': 'Inscription',
  'Registration → KYC start': 'Inscription → Début du KYC',
  'Retention-curve': 'Courbe de rétention',
  'Revenue': 'Revenu',
  'Treatment': 'Traitement',
  'Treatment (segment)': 'Traitement (segment)',
  'Travelers': 'Voyageurs',
  'Truth': 'Vérité terrain',
  'Users': 'Utilisateurs',
  'Users lost': 'Utilisateurs perdus',
  'Young Professionals': 'Jeunes professionnels',
  'naive': 'naïf',
};

/** Authored Russian data labels in English, for the /en/ chart tree. */
const DATA_LABEL_EN: Record<string, string> = {
  '0 · Без приветствия': '0 · No greeting',
  '1 · Приветствие + согласие': '1 · Greeting + consent',
  '2 · Оффер': '2 · Offer',
  '3 · Встреча': '3 · Meeting',
  '4 · Квалификация': '4 · Qualification',
  'Шаг 1 · Приветствие + согласие': 'Step 1 · Greeting + consent',
  'Шаг 2 · Оффер': 'Step 2 · Offer',
  'Шаг 3 · Встреча': 'Step 3 · Meeting',
  'Шаг 4 · Квалификация': 'Step 4 · Qualification',
  Активация: 'Activation',
  'В зоне риска': 'At risk',
  'Доля выручки, %': 'Revenue share, %',
  'Дошёл до оффера и дальше': 'Reached the offer and beyond',
  Звонки: 'Calls',
  'Звонков в час': 'Calls per hour',
  Клиенты: 'Customers',
  Лояльные: 'Loyal',
  'Молчание (user: ...)': 'Silence (user: …)',
  Набрано: 'Dialled',
  'Нет диалога (мгновенный сброс/автоответчик)': 'No dialogue (instant hang-up/voicemail)',
  'Нужно внимание': 'Needs attention',
  'Ответил, но сорвался на шаге 1': 'Answered but dropped at step 1',
  'Потенциально лояльные': 'Potentially loyal',
  'Сброс на приветствии (клиент не ответил)': 'Hung up at greeting (no answer)',
  Спящие: 'Dormant',
  'Средняя длительность, сек': 'Average duration, s',
  'Средняя ценность': 'Average value',
  Чемпионы: 'Champions',
  десерты: 'desserts',
  закуски: 'starters',
  напитки: 'drinks',
  пицца: 'pizzas',
};

/** A chart's data label in the reader's language. */
export function dataLabel(value: string, lang: Locale): string {
  if (lang === 'fr') return DATA_LABEL_FR[value] ?? value;
  if (lang === 'en') return DATA_LABEL_EN[value] ?? value;
  return value;
}

/** The chart with its data labels in `lang`. Shallow: titles and descriptions
 *  are already `LocalizedText` and stay untouched. */
export function chartForLocale(chart: ChartObject, lang: Locale): ChartObject {
  if (lang === 'ru') return chart;
  const data = chart.data as Record<string, unknown>;
  const localize = (list: unknown) =>
    Array.isArray(list) ? list.map((v) => (typeof v === 'string' ? dataLabel(v, lang) : v)) : list;

  const next: Record<string, unknown> = { ...data };
  if ('categories' in next) next.categories = localize(next.categories);
  if ('stages' in next && Array.isArray(next.stages)) {
    next.stages = (next.stages as { label: string; value: number }[]).map((s) => ({
      ...s,
      label: dataLabel(s.label, lang),
    }));
  }
  if ('points' in next && Array.isArray(next.points)) {
    next.points = (next.points as { x: number; y: number; label?: string }[]).map((p) =>
      p.label ? { ...p, label: dataLabel(p.label, lang) } : p,
    );
  }
  if ('series' in next && Array.isArray(next.series)) {
    next.series = (next.series as { name: string; values: number[] }[]).map((s) => ({
      ...s,
      name: dataLabel(s.name, lang),
    }));
  }
  return { ...chart, data: next } as ChartObject;
}

/** The label in `lang`, falling back to EN when a chart has no French wording. */
export function localizedText(value: LocalizedText, lang: Locale): string {
  if (lang === 'ru') return value.ru;
  if (lang === 'fr') return value.fr ?? value.en;
  return value.en;
}

const barData = z.object({
  categories: z.array(z.string()).min(1),
  series: z.array(z.object({ name: z.string(), values: z.array(z.number()) })).min(1),
});

const cohortData = z.object({
  cohorts: z.array(z.string()).min(1),
  periods: z.array(z.string()).min(1),
  values: z.array(z.array(z.number())).min(1),
  unit: z.enum(['percent', 'count']).default('percent'),
});

const funnelData = z.object({
  stages: z.array(z.object({ label: z.string(), value: z.number() })).min(1),
});

const scatterData = z.object({
  points: z.array(z.object({ x: z.number(), y: z.number(), label: z.string().optional() })).min(1),
});

const chartBody = z.discriminatedUnion('type', [
  z.object({ type: z.literal('bar'), data: barData }),
  z.object({ type: z.literal('histogram'), data: barData }),
  z.object({ type: z.literal('line'), data: barData }),
  z.object({ type: z.literal('cohort-heatmap'), data: cohortData }),
  z.object({ type: z.literal('funnel'), data: funnelData }),
  z.object({ type: z.literal('scatter'), data: scatterData }),
]);

const chartObject = z
  .object({
    id: z.string().min(1),
    title: localized,
    description: localized,
    xLabel: localized.optional(),
    yLabel: localized.optional(),
    // Print every Nth x-axis label (bar/line only). Long series (30-day, weekly)
    // would otherwise overlap; the default prints every category.
    labelEvery: z.number().int().min(1).optional(),
    conclusions: z.array(localized).min(1),
  })
  .and(chartBody);
export type ChartObject = z.infer<typeof chartObject>;

export const chartFileSchema = z
  .object({
    slug: z.string().min(1),
    source: z.string().min(1),
    charts: z.array(chartObject).min(1),
  })
  .superRefine((file, ctx) => {
    file.charts.forEach((c, ci) => {
      c.conclusions.forEach((concl, k) => {
        if (!/\d/.test(concl.ru) || !/\d/.test(concl.en)) {
          ctx.addIssue({
            code: 'custom',
            path: ['charts', ci, 'conclusions', k],
            message: `conclusion must contain a concrete number in both locales (ru=${JSON.stringify(concl.ru)}, en=${JSON.stringify(concl.en)})`,
          });
        }
      });
      if (c.type === 'bar' || c.type === 'line' || c.type === 'histogram') {
        const n = c.data.categories.length;
        c.data.series.forEach((s, si) => {
          if (s.values.length !== n) {
            ctx.addIssue({
              code: 'custom',
              path: ['charts', ci, 'data', 'series', si],
              message: `series "${s.name}" has ${s.values.length} values but ${n} categories`,
            });
          }
        });
      }
      if (c.type === 'cohort-heatmap') {
        const cols = c.data.periods.length;
        c.data.values.forEach((row, ri) => {
          if (row.length !== cols) {
            ctx.addIssue({
              code: 'custom',
              path: ['charts', ci, 'data', 'values', ri],
              message: `row ${ri} has ${row.length} values but ${cols} periods`,
            });
          }
        });
      }
    });
    const ids = file.charts.map((c) => c.id);
    if (new Set(ids).size !== ids.length) {
      ctx.addIssue({ code: 'custom', path: ['charts'], message: 'chart ids must be unique' });
    }
  });
export type ChartPayload = z.infer<typeof chartFileSchema>;

const CHARTS_DIR = path.join(process.cwd(), 'src', 'data', 'charts');

export function loadChartFile(slug: string): ChartPayload | null {
  const file = path.join(CHARTS_DIR, `${slug}.json`);
  if (!existsSync(file)) return null;
  const parsed = JSON.parse(readFileSync(file, 'utf-8'));
  const result = chartFileSchema.safeParse(parsed);
  if (!result.success) {
    const details = result.error.issues.map((i) => `  - ${i.path.join('.')}: ${i.message}`).join('\n');
    throw new Error(`charts/${slug}.json failed validation:\n${details}`);
  }
  return result.data;
}

export function loadAllChartFiles(): ChartPayload[] {
  return readdirSync(CHARTS_DIR)
    .filter((f) => f.endsWith('.json'))
    .sort()
    .map((f) => loadChartFile(f.replace(/\.json$/, '')))
    .filter((p): p is ChartPayload => p !== null);
}

// Series palette — re-exported so existing importers keep working; defined in
// chart-svg.ts, which has no node imports and is safe in the client bundle.
export { CHART_PALETTE } from './chart-svg';