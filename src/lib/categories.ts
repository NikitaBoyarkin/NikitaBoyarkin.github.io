// Shared post-category → label mapping for RU/EN locales.
// Used by BlogFilter, BlogCard, MaterialStrip so badges stay consistent.
import type { Locale } from './i18n';

export const CATEGORY_LABELS: Record<string, Record<Locale, string>> = {
  'decision-log': { ru: 'Журнал решений', en: 'Decision Log', fr: 'Journal de décisions' },
  framework: { ru: 'Фреймворки', en: 'Frameworks', fr: 'Cadres' },
  guide: { ru: 'Гайды', en: 'Guides', fr: 'Guides' },
  note: { ru: 'Заметки', en: 'Notes', fr: 'Notes' },
};

export function categoryLabel(category: string, lang: Locale): string {
  const entry = CATEGORY_LABELS[category];
  if (entry) return entry[lang];
  // Fallback: humanize the slug ("decision-log" → "Decision Log").
  return category.replace('-', ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}