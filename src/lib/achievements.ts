/**
 * One place for every achievement path. RU/EN route wrappers, the index board
 * and the detail pages all call these, so a locale prefix cannot be authored
 * twice and land on the wrong branch.
 */
import { getCollection } from 'astro:content';
import { withBase } from './path';

export type Lang = 'ru' | 'en';

export const slugOf = (id: string) => id.replace(/\.md$/, '');

export const achievementsHref = (lang: Lang) =>
  withBase(`${lang === 'en' ? 'en/' : ''}achievements/`);

export const achievementHref = (lang: Lang, slug: string) =>
  withBase(`${lang === 'en' ? 'en/' : ''}achievements/${slug}/`);

/** A site-relative path under `public/`; PDFs are binaries, so no astro:assets. */
export const certificateHref = (path: string) => withBase(path);

/** The first page rendered to PNG — browsers do not reliably show a PDF inline. */
export const certificatePreviewHref = (certificate: string) =>
  certificateHref(certificate.replace(/\.pdf$/i, '.png'));

export async function loadAchievements(lang: Lang) {
  const entries = await getCollection(
    lang === 'en' ? 'achievements-en' : 'achievements',
    (a) => !a.data.draft,
  );
  return entries.sort(
    (a, b) => a.data.order - b.data.order || b.data.date.valueOf() - a.data.date.valueOf(),
  );
}

export function otherLocaleSlugs(slugs: string[]): Set<string> {
  return new Set(slugs.map(slugOf));
}
