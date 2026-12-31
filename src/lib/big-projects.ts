/**
 * Standalone sites deployed on GitHub Pages — one source for the `/big-projects/`
 * section in all three locales.
 *
 * The case catalogue (`src/content/projects/`) describes the work; this is the
 * shortlist of sites that live at their own `nikitaboyarkin.github.io/<repo>/`
 * address. Each entry carries the live URL, its repository, and — where the work
 * also has a case study — the locale-neutral case slug, so the section links out
 * to the deployed site and back into the portfolio without duplicating titles
 * or descriptions across three page files.
 */
import type { LocaleCopy } from './i18n';

export interface BigProject {
  slug: string;
  /** Live GitHub Pages URL (external, opens in a new tab). */
  url: string;
  github: string;
  /** Slug under `projects/`, when a full case study exists. */
  caseSlug?: string;
  title: LocaleCopy<string>;
  summary: LocaleCopy<string>;
}

export const BIG_PROJECTS: readonly BigProject[] = [
  {
    slug: 'vacancy-map',
    url: 'https://nikitaboyarkin.github.io/vacancy-map/',
    github: 'https://github.com/NikitaBoyarkin/vacancy-map',
    caseSlug: 'vacancy-map',
    title: {
      ru: 'vacancy-map — карта рынка аналитики России',
      en: 'vacancy-map — Russia analytics job market map',
      fr: 'vacancy-map — carte du marché russe de l’analytique',
    },
    summary: {
      ru: '729 вакансий в 81 городе на своей SVG-подложке без тайлов: карта плотности и вилок, дашборд рынка, граф связей и 1635 страниц на двух языках.',
      en: '729 vacancies in 81 cities on a tile-free SVG base: density and salary-band map, market dashboard, link graph and 1,635 pages in two languages.',
      fr: '729 offres dans 81 villes sur un fond SVG sans tuiles : carte de densité et de fourchettes, tableau de bord, graphe de liens et 1 635 pages en deux langues.',
    },
  },
  {
    slug: 'mm-program-page',
    url: 'https://nikitaboyarkin.github.io/mm-program-page/',
    github: 'https://github.com/NikitaBoyarkin/mm-program-page',
    caseSlug: 'mm-program-page',
    title: {
      ru: 'Программа Матемаркетинг 2026 — статическая копия',
      en: 'Matemarketing 2026 programme — static replica',
      fr: 'Programme Matemarketing 2026 — copie statique',
    },
    summary: {
      ru: '91 доклад, сетка «время × залы» по замерам оригинала, фильтр 11 треков и экспорт в .ics. Работает без сборки, бэкенда и npm.',
      en: '91 talks, a time × hall grid measured against the original, an 11-track filter and .ics export. Runs with no build, backend or npm.',
      fr: '91 conférences, une grille temps × salles mesurée sur l’original, un filtre à 11 pistes et l’export .ics. Sans build, backend ni npm.',
    },
  },
  {
    slug: 'delivery-control-tower',
    url: 'https://nikitaboyarkin.github.io/delivery-control-tower/',
    github: 'https://github.com/NikitaBoyarkin/delivery-control-tower',
    caseSlug: 'delivery',
    title: {
      ru: 'Delivery Control Tower — операционный дашборд',
      en: 'Delivery Control Tower — operations dashboard',
      fr: 'Delivery Control Tower — tableau de bord opérationnel',
    },
    summary: {
      ru: 'Агрегат 550 710 строк: star-schema в DuckDB, бэктест прогноза заказов, узкие места доставки, 14 оконных SQL-запросов и дашборд по трём ролям.',
      en: '550,710 rows aggregated: DuckDB star schema, order-forecast backtest, delivery bottlenecks, 14 window SQL queries and a three-role dashboard.',
      fr: '550 710 lignes agrégées : star schema DuckDB, backtest de prévision, goulets d’étranglement, 14 requêtes SQL fenêtrées et un tableau à trois rôles.',
    },
  },
];
