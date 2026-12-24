// The site's locale model. One type, one list, one prefix rule.
//
// Before this module every locale decision was a boolean: `const isEn =
// lang === 'en'`, 524 call sites of it, and 169 `lang === 'en'` branches. A
// third locale cannot be expressed that way — with `isEn` alone a French page
// silently renders the English string, which is a failure with no error in it.
// So the shape is a closed union, and `pick` is the only way a component is
// allowed to carry per-locale copy: an omitted `fr` is a type error, not a
// silent English fallback.
//
// Deliberately no runtime dictionary here. Component copy stays next to the
// markup that uses it (a lookup table three files away is how the drawer, the
// board and the case page drift apart), and this module carries only what more
// than one surface has to agree on: the locale list, the URL prefix, the
// hreflang/og tags and the date/number conventions.

export type Locale = 'ru' | 'en' | 'fr';

/** Drawer/switch order: the default locale first, then the mirrors. */
export const LOCALES: readonly Locale[] = ['ru', 'en', 'fr'] as const;
export const DEFAULT_LOCALE: Locale = 'ru';

/** Per-locale copy. `pick` refuses a record that misses one of the three. */
export type LocaleCopy<T> = Record<Locale, T>;

/**
 * Pick the value for `lang`. Absent (undefined) means the default locale — some
 * components are rendered from a client module whose prop is optional.
 *
 * Kept as a plain function so it runs identically in a build and in the browser
 * (`src/lib/projects.ts` and friends are shared by both sides).
 */
export function pick<T>(lang: Locale | string | undefined, copy: LocaleCopy<T>): T {
  return copy[asLocale(lang)];
}

/** Narrow an arbitrary string (e.g. `<html lang>`) to a known locale. */
export function asLocale(value: string | undefined | null): Locale {
  return value === 'en' || value === 'fr' ? value : DEFAULT_LOCALE;
}

/** URL prefix for a locale — empty for the default locale (`prefixDefaultLocale: false`). */
export function localePrefix(lang: Locale): string {
  return lang === 'ru' ? '' : `${lang}/`;
}

/** The locale a site-relative pathname belongs to (`/en/projects/` → `en`). */
export function localeOfPath(pathname: string): Locale {
  if (/^\/en(?:\/|$)/.test(pathname)) return 'en';
  if (/^\/fr(?:\/|$)/.test(pathname)) return 'fr';
  return 'ru';
}

/** `og:locale` per language — the `xx_YY` form social crawlers expect. */
export const OG_LOCALE: LocaleCopy<string> = {
  ru: 'ru_RU',
  en: 'en_US',
  fr: 'fr_FR',
};

/** BCP 47 tags for `hreflang`, the sitemap and `<html lang>`. */
export const HREFLANG: LocaleCopy<string> = {
  ru: 'ru',
  en: 'en',
  fr: 'fr',
};

/** `Intl` tag for date formatting. */
export const INTL_TAG: LocaleCopy<string> = {
  ru: 'ru-RU',
  en: 'en-US',
  fr: 'fr-FR',
};

/**
 * Decimal separator. French uses the same comma as Russian — the number is
 * grouped with spaces in both (`+5,72`), so `formatNumber` needs no third branch
 * beyond this table.
 */
export const DECIMAL_SEPARATOR: LocaleCopy<string> = {
  ru: ',',
  en: '.',
  fr: ',',
};

/** Alternates for `<link rel="alternate" hreflang>` — only the ones that exist. */
export type Alternates = Partial<Record<Locale, string>>;
