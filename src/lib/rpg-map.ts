/**
 * The RPG map — the homepage's second navigation surface (owner's call,
 * 2026-11-28: «навигация по сайту на главной как в RPG играх»).
 *
 * Rendered by `src/components/HomeRpgMap.astro`. This module owns the flat
 * board: `col`/`row` are the explicit `grid-column`/`grid-row` cells. The 3D
 * state is no longer an isometric view of these cells — it is a graph, and its
 * geometry lives in `src/lib/rpg-graph.ts`. `tests/lib/rpg-map.test.ts` binds the
 * invariants (unique cells, every registry section accounted for, both locales
 * named).
 *
 * Two sections are deliberately absent:
 *   - `home` — the reader is standing on it;
 *   - `hire` — it is a `<slot>` supplied by `HomeNewTab`, because the one

 *     primary ask keeps its literal `class="nt-hire"` markup and
 *     `tests/built/homepage-gate.test.ts` greps for exactly that attribute.
 *     `MAPPED_KEYS` lists both as accounted so `everySectionMapped()` stays an
 *     honest check rather than a list of excuses.
 *
 * Names are RPG-flavoured on purpose («Город кейсов», «Башня связей»), but the
 * `key` is the registry key: the card's `href`, icon and count all resolve from
 * `src/lib/sections.ts`, so a renamed route moves here for free.
 */
import type { Locale } from './i18n';
import { SECTIONS, type SectionKey } from './sections';

export const MAP_COLS = 4;
export const MAP_ROWS = 4;

/** Which honest figure a tile may print. `null`/absent = no number: a made-up
 *  count is worse than no count (`claim-mechanism.md`). */
export type MapMetric = 'projects' | 'posts' | 'terms';

export interface MapLocation {
  /** Registry key — the card's href, icon and label source. */
  key: SectionKey;
  /** Flat-mode cell, 1-based. The graph state ignores it: a node's place there
   *  comes from `layoutSectionGraph()` in `rpg-graph.ts`. */
  col: number;
  row: number;
  /** RPG name, per locale. Not the drawer label — this is the place, not the page. */
  name: Record<Locale, string>;
  /** The button's tooltip, per locale — one line of flavour. It used to print
   *  under the tile name; the flat board is compact buttons now, so it rides on
   *  the anchor's `title` and keeps the meaning without a second row. */
  flavour: Record<Locale, string>;
  metric?: MapMetric;
}

/**
 * Row-major on purpose: DOM order is what a keyboard and a screen reader walk,
 * and matching it to the flat grid's reading order keeps Tab from jumping
 * around the board. Placement is explicit (`col`/`row`), so the two can only
 * stay in agreement if this array is written in that order.
 */
export const MAP_LOCATIONS: readonly MapLocation[] = [
  // The hire bar opens row 1 over its first two cells; achievements and
  // networking take the other two, so the 4×4 board closes with no holes
  // (2 + 14 = 16). Найм is still the first control a keyboard reaches.
  {
    key: 'achievements',
    col: 3,
    row: 1,
    name: { ru: 'Зал наград', en: 'Trophy hall', fr: 'Salle des trophées' },
    flavour: {
      ru: 'Сертификаты и что за ними стоит',
      en: 'Certificates and the work behind them',
      fr: 'Certificats et le travail derrière',
    },
  },
  {
    key: 'networking',
    col: 4,
    row: 1,
    name: { ru: 'Места встреч', en: 'Meeting grounds', fr: 'Lieux de rencontre' },
    flavour: {
      ru: 'Фото и заметки со встреч',
      en: 'Photos and notes from meetups',
      fr: 'Photos et notes des rencontres',
    },
  },
  {
    key: 'navigation',
    col: 1,
    row: 2,
    name: { ru: 'Карта земель', en: 'Realm map', fr: 'Carte du royaume' },
    flavour: {
      ru: 'Все разделы одной лентой',
      en: 'Every section in one row',
      fr: 'Toutes les sections sur une ligne',
    },
  },
  {
    key: 'about',
    col: 2,
    row: 2,
    name: { ru: 'Таверна', en: 'The tavern', fr: 'La taverne' },
    flavour: {
      ru: 'Опыт, стек, как сотрудничать',
      en: 'Experience, stack, how to work together',
      fr: 'Expérience, stack, comment collaborer',
    },
  },
  {
    key: 'projects',
    col: 3,
    row: 2,
    name: { ru: 'Город кейсов', en: 'Case city', fr: 'Cité des cas' },
    flavour: {
      ru: 'A/B, retention, дашборды',
      en: 'A/B, retention, dashboards',
      fr: 'A/B, rétention, tableaux de bord',
    },
    metric: 'projects',
  },
  {
    key: 'glossary',
    col: 4,
    row: 2,
    name: { ru: 'Словарь', en: 'Lexicon', fr: 'Lexique' },
    flavour: { ru: 'Термины и их связи', en: 'Terms and their links', fr: 'Termes et leurs liens' },
    metric: 'terms',
  },
  {
    key: 'graph',
    col: 1,
    row: 3,
    name: { ru: 'Башня связей', en: 'Link tower', fr: 'Tour des liens' },
    flavour: {
      ru: 'Как понятия собираются в петлю',
      en: 'How concepts compose into a loop',
      fr: 'Comment les concepts forment une boucle',
    },
  },
  {
    key: 'demos',
    col: 2,
    row: 3,
    name: { ru: 'Арена демо', en: 'Demo arena', fr: 'Arène des démos' },
    flavour: {
      ru: 'Доски на данных проектов',
      en: 'Boards on each project’s own data',
      fr: 'Tableaux sur les données de chaque projet',
    },
  },
  {
    key: 'talks',
    col: 3,
    row: 3,
    name: { ru: 'Зал докладов', en: 'Talks hall', fr: 'Salle des conférences' },
    flavour: {
      ru: 'Программа Матемаркетинг 2026',
      en: 'Matemarketing 2026 programme',
      fr: 'Programme Matemarketing 2026',
    },
  },
  {
    key: 'writing',
    col: 4,
    row: 3,
    name: { ru: 'Полка статей', en: 'Article shelf', fr: 'Rayon des articles' },
    flavour: {
      ru: 'Метрики, эксперименты, данные',
      en: 'Metrics, experiments, data',
      fr: 'Métriques, expériences, données',
    },
    metric: 'posts',
  },
  {
    key: 'library',
    col: 1,
    row: 4,
    name: { ru: 'Библиотека', en: 'Library', fr: 'Bibliothèque' },
    flavour: {
      ru: 'Книги и курсы методологии',
      en: 'Books and courses behind the method',
      fr: 'Livres et cours derrière la méthode',
    },
  },
  {
    key: 'explorer',
    col: 2,
    row: 4,
    name: { ru: 'Обозреватель', en: 'Explorer', fr: 'Explorateur' },
    flavour: {
      ru: 'Всё в одном фильтре',
      en: 'Everything in one filter',
      fr: 'Tout dans un seul filtre',
    },
  },
  {
    key: 'topics',
    col: 3,
    row: 4,
    name: { ru: 'Темы', en: 'Topics', fr: 'Thèmes' },
    flavour: { ru: 'Подборки по темам', en: 'Collections by topic', fr: 'Collections par thème' },
  },
  {
    key: 'repo-audit',
    col: 4,
    row: 4,
    name: { ru: 'Аудит репозиториев', en: 'Repo audit', fr: 'Audit de dépôts' },
    flavour: { ru: 'Что держится, а что ломается', en: 'What holds, what breaks', fr: 'Ce qui tient, ce qui casse' },
  },
] as const;

/**
 * Cells the slot-rendered «Найм» bar occupies. Since 2026-11-29 it is the
 * board's first row and spans its first columns (owner's call: «в body кнопка
 * найм должна быть первой») — one CTA before the equal pills, and the grid is
 * exactly full: 2 hire cells + 14 locations = `MAP_COLS × MAP_ROWS`.
 * `HomeRpgMap` renders it before the locations so DOM order follows the plan;
 * `tests/lib/rpg-map.test.ts` binds both the order and the full grid.
 */
export const HIRE_CELL = { col: 1, row: 1, cols: 2 } as const;

/**
 * Sections the map accounts for without a `MAP_LOCATIONS` entry. Kept as an
 * explicit list so `everySectionMapped()` reports a real gap instead of
 * silently passing on a section nobody remembered to place.
 */
export const SLOT_KEYS: readonly SectionKey[] = ['home', 'hire'];

export const MAPPED_KEYS: readonly SectionKey[] = [
  ...MAP_LOCATIONS.map((location) => location.key),
  ...SLOT_KEYS,
];

export function sectionDef(key: SectionKey) {
  return SECTIONS.find((section) => section.key === key)!;
}

/** Sections in the registry that the map does not place and does not slot. */
export function everySectionMapped(): { missing: SectionKey[] } {
  const accounted = new Set(MAPPED_KEYS);
  const missing = SECTIONS.filter((section) => !accounted.has(section.key)).map(
    (section) => section.key,
  );
  return { missing };
}
