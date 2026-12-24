// Aggregates over the Matemarketing 2026 programme: everything the talks board
// and its method note print as a number. They live here because TalksBoard.astro
// is under a 20 KB file budget and counting is not view logic — the board should
// render what this module computed, not compute it inline.
import {
  talkTitle,
  talksOfTrack,
  trackName,
  TRACK_LABEL,
  UNTRACKED,
  type TalksData,
  type TalksOverlay,
  type TalksTalk,
} from './talks-graph';
import type { Locale } from './i18n';

type Day = TalksData['days'][number];
type Hall = TalksData['halls'][number];
type Theme = TalksData['themes'][number];

export type TrackGroup = { slug: string; name: string; talks: TalksTalk[] };
export type ThemeGroup = Theme & { talks: TalksTalk[] };
export type HallCount = Hall & { n: number };
export type DayGroup = Day & { talks: TalksTalk[] };
export type DayCount = Day & { n: number };

export interface TalksStats {
  trackGroups: TrackGroup[];
  themeGroups: ThemeGroup[];
  /** Breadth of the widest theme — why the theme layer sits below the track layer. */
  widestTheme: number;
  lectorCount: number;
  repeatLectors: number;
  talksWithLector: number;
  talksWithoutLector: number;
  hallCounts: HallCount[];
  dayCounts: DayCount[];
  untrackedCount: number;
  /** Symmetric `relatedTalks` links divided by two. */
  relatedPairs: number;
  dayGroups: DayGroup[];
  unassignedTalks: TalksTalk[];
}

/**
 * @param ordered - `programmeOrder(data)`; one sort for the whole page, so the
 *   theme tables, the day panels and the talk card's prev/next cannot disagree.
 * @param related - `relatedTalks(data)`; only its size is read here.
 * @param lang - only the synthetic «Без трека» bucket label is locale-bound.
 */
export function talksStats(
  data: TalksData,
  ordered: TalksTalk[],
  related: ReadonlyMap<number, readonly unknown[]>,
  lang: Locale,
): TalksStats {
  // Anchor is `#t<id>` in both locales, so the untracked bucket is a real part
  // of the conference rather than noise: it gets a stat of its own and is never
  // counted among `data.tracks`.
  const trackGroups: TrackGroup[] = [
    ...data.tracks.map((t) => ({ slug: t.slug, name: t.name })),
    { slug: UNTRACKED, name: TRACK_LABEL[lang] },
  ]
    .map((t) => ({ ...t, talks: talksOfTrack(data, t.slug) }))
    .filter((t) => t.talks.length > 0)
    .sort((a, b) =>
      a.slug === UNTRACKED ? 1 : b.slug === UNTRACKED ? -1 : b.talks.length - a.talks.length,
    );

  const themeGroups: ThemeGroup[] = data.themes
    .map((th) => ({ ...th, talks: ordered.filter((t) => (t.themes ?? []).includes(th.id)) }))
    .filter((th) => th.talks.length > 0)
    .sort((a, b) => b.talks.length - a.talks.length);

  // Speaker multiplicity, computed once: the stats card and the method note both
  // read it, so the page cannot print "0" from one while the prose asserts
  // something else. `data.talks[].lectors` is the only source.
  const lectorTalks = new Map<string, number>();
  for (const t of data.talks) {
    for (const l of t.lectors) lectorTalks.set(l.name, (lectorTalks.get(l.name) ?? 0) + 1);
  }
  const lectorCount = lectorTalks.size;
  const repeatLectors = [...lectorTalks.values()].filter((n) => n >= 2).length;
  const talksWithLector = data.talks.filter((t) => t.lectors.length > 0).length;
  const talksWithoutLector = data.talks.length - talksWithLector;

  const hallCounts: HallCount[] = data.halls
    .map((h) => ({ ...h, n: data.talks.filter((t) => t.hallSlug === h.slug).length }))
    .filter((h) => h.n > 0);

  const dayCounts: DayCount[] = data.days.map((d) => ({
    ...d,
    n: data.talks.filter((t) => t.dayId === d.id).length,
  }));

  // Days keep the source's own order (1 день → 2 день → Онлайн-день): sorting by
  // date would put the online day first, which is not how the conference reads.
  const dayIndex = new Map(data.days.map((d) => [d.id, true]));
  const dayGroups: DayGroup[] = data.days.map((d) => ({
    ...d,
    talks: ordered.filter((t) => t.dayId === d.id),
  }));
  const unassignedTalks = ordered.filter((t) => !dayIndex.has(t.dayId));

  const relatedPairs = [...related.values()].reduce((n, list) => n + list.length, 0) / 2;

  return {
    trackGroups,
    themeGroups,
    widestTheme: themeGroups[0]?.talks.length ?? 0,
    lectorCount,
    repeatLectors,
    talksWithLector,
    talksWithoutLector,
    hallCounts,
    dayCounts,
    untrackedCount: talksOfTrack(data, UNTRACKED).length,
    relatedPairs,
    dayGroups,
    unassignedTalks,
  };
}

/** `#ai` → "Искусственный интеллект" / "AI & agents" / "AI & agents"; unknown
 *  ids fall through unchanged. The source carries RU + EN labels only, so the
 *  FR page reads the EN label rather than a Cyrillic one. */
export function themeLabeler(data: TalksData, lang: Locale): (id: string) => string {
  const themeById = new Map(data.themes.map((th) => [th.id, th]));
  return (id: string) => {
    const th = themeById.get(id);
    return th ? (lang === 'ru' ? th.label : th.labelEn) : id;
  };
}

/**
 * Lowercased haystack the client-side programme filter matches against.
 * `ё` folds to `е` so a query typed without the diaeresis still hits.
 */
export function makeSearchBlob(
  data: TalksData,
  lang: Locale,
  overlay: TalksOverlay,
): (talk: TalksTalk) => string {
  const themeLabel = themeLabeler(data, lang);
  return (talk: TalksTalk) =>
    [
      talkTitle(talk, lang, overlay),
      talk.hall,
      talk.trackName ? trackName(talk.trackName, lang, overlay) : '',
      ...talk.lectors.map((l) => l.name),
      ...(talk.themes ?? []).map(themeLabel),
    ]
      .join(' ')
      .toLowerCase()
      .replace(/ё/g, 'е');
}
