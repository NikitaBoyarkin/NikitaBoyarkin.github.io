/**
 * The RPG map — the homepage's second navigation surface (owner's call,
 * 2026-11-28: «навигация по сайту на главной как в RPG играх»).
 *
 * Rendered by `src/components/HomeRpgMap.astro`. This module owns the ONLY
 * layout authority for it: the flat mode places a location with
 * `grid-column`/`grid-row` from `col`/`row`, and the isometric mode derives its
 * `translate3d` offset from the same pair, so the two layouts cannot disagree
 * about where a section lives. `tests/lib/rpg-map.test.ts` binds the invariants
 * (unique cells, every registry section accounted for, both locales named).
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
import { SECTIONS, type SectionKey } from './sections';

export const MAP_COLS = 4;
export const MAP_ROWS = 4;

/** One step of the isometric plane, in `rem`.
 *
 *  Measured in the *projected* plane, not the world one: after
 *  `rotateZ(-45deg) rotateX(56deg)` a world step of `s` lands on screen as
 *  `(0.707s, 0.416s)`, so the earlier "X must exceed the tile width" reading
 *  was optimistic by √2 and the tiles overlapped on the real board (10 pairs,
 *  verified in Chromium at 1440/1280/1100/1024/900/768). The pair must clear
 *  `0.707·x ≥ half-width·(s_A+s_B)` and `0.416·y ≥ half-height·(s_A+s_B)`.
 *  At 10rem tiles (6.5rem tall) and `perspective: 2800px`, 17/19 is the
 *  smallest pair with zero collisions; `tests/lib/rpg-map.test.ts` binds the
 *  per-cell step, the browser measurement lives in the plan, not a unit test. */
export const SCENE_STEP = { x: 18, y: 21 } as const;

/** Which honest figure a tile may print. `null`/absent = no number: a made-up
 *  count is worse than no count (`claim-mechanism.md`). */
export type MapMetric = 'projects' | 'posts' | 'terms';

export interface MapLocation {
  /** Registry key — the card's href, icon and label source. */
  key: SectionKey;
  /** Flat-mode cell, 1-based. Also the isometric origin: see `sceneOffset`. */
  col: number;
  row: number;
  /** RPG name, per locale. Not the drawer label — this is the place, not the page. */
  name: { ru: string; en: string };
  /** One line of flavour, per locale. */
  flavour: { ru: string; en: string };
  metric?: MapMetric;
}

/**
 * Row-major on purpose: DOM order is what a keyboard and a screen reader walk,
 * and matching it to the flat grid's reading order keeps Tab from jumping
 * around the board. Placement is explicit (`col`/`row`), so the two can only
 * stay in agreement if this array is written in that order.
 */
export const MAP_LOCATIONS: readonly MapLocation[] = [
  {
    key: 'navigation',
    col: 1,
    row: 1,
    name: { ru: 'Карта земель', en: 'Realm map' },
    flavour: { ru: 'Все разделы одной лентой', en: 'Every section in one row' },
  },
  {
    key: 'about',
    col: 2,
    row: 1,
    name: { ru: 'Таверна', en: 'The tavern' },
    flavour: { ru: 'Опыт, стек, как сотрудничать', en: 'Experience, stack, how to work together' },
  },
  {
    key: 'projects',
    col: 3,
    row: 1,
    name: { ru: 'Город кейсов', en: 'Case city' },
    flavour: { ru: 'A/B, retention, дашборды', en: 'A/B, retention, dashboards' },
    metric: 'projects',
  },
  {
    key: 'glossary',
    col: 1,
    row: 2,
    name: { ru: 'Словарь', en: 'Lexicon' },
    flavour: { ru: 'Термины и их связи', en: 'Terms and their links' },
    metric: 'terms',
  },
  {
    key: 'graph',
    col: 2,
    row: 2,
    name: { ru: 'Башня связей', en: 'Link tower' },
    flavour: { ru: 'Как понятия собираются в петлю', en: 'How concepts compose into a loop' },
  },
  {
    key: 'demos',
    col: 3,
    row: 2,
    name: { ru: 'Арена демо', en: 'Demo arena' },
    flavour: { ru: 'Доски на данных проектов', en: 'Boards on each project’s own data' },
  },
  {
    key: 'talks',
    col: 4,
    row: 2,
    name: { ru: 'Зал докладов', en: 'Talks hall' },
    flavour: { ru: 'Программа Матемаркетинг 2026', en: 'Matemarketing 2026 programme' },
  },
  {
    key: 'writing',
    col: 1,
    row: 3,
    name: { ru: 'Полка статей', en: 'Article shelf' },
    flavour: { ru: 'Метрики, эксперименты, данные', en: 'Metrics, experiments, data' },
    metric: 'posts',
  },
  {
    key: 'library',
    col: 2,
    row: 3,
    name: { ru: 'Библиотека', en: 'Library' },
    flavour: { ru: 'Книги и курсы методологии', en: 'Books and courses behind the method' },
  },
  {
    key: 'explorer',
    col: 3,
    row: 3,
    name: { ru: 'Обозреватель', en: 'Explorer' },
    flavour: { ru: 'Всё в одном фильтре', en: 'Everything in one filter' },
  },
  {
    key: 'topics',
    col: 1,
    row: 4,
    name: { ru: 'Темы', en: 'Topics' },
    flavour: { ru: 'Подборки по темам', en: 'Collections by topic' },
  },
  {
    key: 'repo-audit',
    col: 2,
    row: 4,
    name: { ru: 'Аудит репозиториев', en: 'Repo audit' },
    flavour: { ru: 'Что держится, а что ломается', en: 'What holds, what breaks' },
  },
] as const;

/** Cells the slot-rendered «Найм» tile occupies (the gate of the map). */
export const HIRE_CELL = { col: 3, row: 4, cols: 2 } as const;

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

/**
 * `translate3d` offsets from the board's centre, in `rem`.
 *
 * Centre is the middle of the declared grid (`(MAP_COLS + 1) / 2`), so the
 * board stays centred whatever its size and a new column shifts the whole plan
 * evenly instead of pushing one edge out.
 */
export function sceneOffset(location: Pick<MapLocation, 'col' | 'row'>) {
  const x = (location.col - (MAP_COLS + 1) / 2) * SCENE_STEP.x;
  const y = (location.row - (MAP_ROWS + 1) / 2) * SCENE_STEP.y;
  return { x: `${x}rem`, y: `${y}rem` };
}

/** Sections in the registry that the map does not place and does not slot. */
export function everySectionMapped(): { missing: SectionKey[] } {
  const accounted = new Set(MAPPED_KEYS);
  const missing = SECTIONS.filter((section) => !accounted.has(section.key)).map(
    (section) => section.key,
  );
  return { missing };
}
