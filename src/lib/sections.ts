/**
 * The site's ONE registry of top-level sections.
 *
 * Why this module exists: before it, the section list lived in four places that
 * had no reason to agree — the drawer array in `Base.astro`, the drawer contract
 * in `tests/built/homepage-gate.test.ts`, the "Core pages" lines in
 * `src/lib/llms-txt.ts`, and the trailing-slash cases in `Breadcrumbs.astro`.
 * Adding a section meant editing all of them and hoping. This is the authority
 * for: the drawer (`src/layouts/Base.astro`), `/navigation/` in both locales,
 * the per-section OG banner path and name (`sectionOgPath`, consumed by
 * `SectionCard.astro` and `scripts/generate-section-og.mjs`), and
 * `sectionForPath`, which resolves the current URL to the section whose banner
 * `Base.astro` emits.
 *
 * It is NOT the sitemap's source: `astro.config.mjs` builds the sitemap from
 * the pages Astro finds on disk and never imports this module. `Breadcrumbs.astro`
 * and `src/lib/llms-txt.ts` also still keep their own labels and page lines.
 *
 * Shape notes:
 *   - `href` is relative and locale-aware. `home` differs between locales
 *     (`/` vs `en/`); `topics` and `repo-audit` are RU-only route pairs, so both
 *     locales carry the same string — an EN visitor crosses to the one page that
 *     exists instead of landing on a 404.
 *   - `description` is one line, used verbatim as the card subtitle on
 *     `/navigation/`. It is NOT painted on the OG banner: `generate-section-og`
 *     draws the pixel identity block, the icon and the label only.
 *   - `icon` is a NAME from `src/lib/icons.ts`, never a path.
 */
import type { IconName } from './icons';
import type { Locale } from './i18n';
import { LOCALES } from './i18n';

export type SectionKey =
  | 'home'
  | 'navigation'
  | 'projects'
  | 'demos'
  | 'hire'
  | 'about'
  | 'achievements'
  | 'networking'
  | 'glossary'
  | 'graph'
  | 'talks'
  | 'library'
  | 'writing'
  | 'explorer'
  | 'topics'
  | 'repo-audit';

export interface SectionDef {
  key: SectionKey;
  href: Record<Locale, string>;
  label: Record<Locale, string>;
  description: Record<Locale, string>;
  icon: IconName;
}

/** Drawer order. Personas (`/hire/*`) sit with the sections, not beside them. */
export const SECTIONS: readonly SectionDef[] = [
  {
    key: 'home',
    href: { ru: '/', en: 'en/', fr: 'fr/' },
    label: { ru: 'Главная', en: 'Home', fr: 'Accueil' },
    description: {
      ru: 'Кто я и три версии портфолио под задачу читателя.',
      en: 'Who I am, and three versions of the portfolio for three readers.',
      fr: 'Qui je suis, et trois versions du portfolio selon le lecteur.',
    },
    icon: 'home',
  },
  {
    key: 'navigation',
    href: { ru: 'navigation/', en: 'en/navigation/', fr: 'fr/navigation/' },
    label: { ru: 'Навигация', en: 'Navigation', fr: 'Navigation' },
    description: {
      ru: 'Все разделы сайта одной лентой: что где лежит.',
      en: 'Every section of the site in one row: what lives where.',
      fr: 'Toutes les sections du site en une ligne : qui se trouve où.',
    },
    // Reuses the existing 2x2 `grid` glyph: `/navigation/` is a grid of section
    // cards, and a second near-identical drawing would only drift from it.
    icon: 'grid',
  },
  {
    key: 'projects',
    href: { ru: 'projects/', en: 'en/projects/', fr: 'fr/projects/' },
    label: { ru: 'Проекты', en: 'Projects', fr: 'Projets' },
    description: {
      ru: 'Каталог кейсов: A/B-тесты, retention, дашборды — четыре вида.',
      en: 'Case catalogue: A/B tests, retention, dashboards — four views.',
      fr: 'Catalogue d\'études de cas : tests A/B, rétention, tableaux de bord — quatre vues.',
    },
    icon: 'projects',
  },
  {
    key: 'demos',
    href: { ru: 'demos/', en: 'en/demos/', fr: 'fr/demos/' },
    label: { ru: 'Демо', en: 'Demos', fr: 'Démos' },
    description: {
      ru: 'Демо-доски с данными проектов: часть интерактивна, часть статична.',
      en: "Demo boards on each project's own data: some interactive, some static.",
      fr: 'Tableaux de bord sur les données de chaque projet : certains interactifs, d\'autres statiques.',
    },
    icon: 'demos',
  },
  {
    key: 'hire',
    href: { ru: 'hire/', en: 'en/hire/', fr: 'fr/hire/' },
    label: { ru: 'Найм', en: 'Hire', fr: 'Recrutement' },
    description: {
      ru: 'Три входа в портфолио: HR, менеджер, коллега.',
      en: 'Three ways in: HR, manager, colleague.',
      fr: 'Trois entrées dans le portfolio : RH, manager, collègue.',
    },
    icon: 'users',
  },
  {
    key: 'about',
    href: { ru: 'about/', en: 'en/about/', fr: 'fr/about/' },
    label: { ru: 'Обо мне', en: 'About', fr: 'À propos' },
    description: {
      ru: 'Опыт, стек, что сейчас в работе и как со мной сотрудничать.',
      en: 'Experience, stack, what I am working on, and how to collaborate.',
      fr: 'Parcours, stack, ce sur quoi je travaille, et comment collaborer.',
    },
    icon: 'about',
  },
  {
    key: 'achievements',
    href: { ru: 'achievements/', en: 'en/achievements/', fr: 'fr/achievements/' },
    label: { ru: 'Достижения', en: 'Achievements', fr: 'Distinctions' },
    description: {
      ru: 'Сертификаты и интенсивы: у каждого свой разбор и страница.',
      en: 'Certificates and intensives: each with its own write-up and page.',
      fr: 'Certificats et programmes intensifs : chacun avec son analyse et sa page.',
    },
    icon: 'award',
  },
  {
    key: 'networking',
    href: { ru: 'networking/', en: 'en/networking/', fr: 'fr/networking/' },
    label: { ru: 'Нетворкинг', en: 'Networking', fr: 'Réseau' },
    description: {
      ru: 'Фотографии и краткие заметки со встреч и мероприятий.',
      en: 'Photos and short notes from meetups and events.',
      fr: 'Photos et notes courtes prises lors de rencontres et d\'événements.',
    },
    // Linked nodes, not `users` — the Hire tile already owns that drawing and
    // `tests/lib/icons.test.ts` rejects two tabs with the same glyph.
    icon: 'network',
  },
  {
    key: 'glossary',
    href: { ru: 'glossary/', en: 'en/glossary/', fr: 'fr/glossary/' },
    label: { ru: 'Словарь', en: 'Glossary', fr: 'Glossaire' },
    description: {
      ru: 'Термины продуктовой аналитики: определения и связи между ними.',
      en: 'Product analytics terms: short definitions and their connections.',
      fr: 'Termes de l\'analytique produit : définitions courtes et liens entre eux.',
    },
    icon: 'glossary',
  },
  {
    key: 'graph',
    href: { ru: 'graph/', en: 'en/graph/', fr: 'fr/graph/' },
    label: { ru: 'Граф', en: 'Graph', fr: 'Graphe' },
    description: {
      ru: 'Граф понятий: как A/B, retention и SQL собираются в петлю.',
      en: 'The concept graph: how A/B testing, retention and SQL compose.',
      fr: 'Le graphe de concepts : comment A/B, rétention et SQL forment une boucle.',
    },
    icon: 'graph',
  },
  {
    key: 'talks',
    href: { ru: 'talks/', en: 'en/talks/', fr: 'fr/talks/' },
    label: { ru: 'Граф докладов', en: 'Talks graph', fr: 'Graphe des conférences' },
    description: {
      ru: '91 доклад программы Матемаркетинг 2026 и связи между ними.',
      en: '91 talks of the Matemarketing 2026 programme, and how they connect.',
      fr: '91 talks du programme Matemarketing 2026, et les liens entre eux.',
    },
    icon: 'talks',
  },
  {
    key: 'library',
    href: { ru: 'library/', en: 'en/library/', fr: 'fr/library/' },
    label: { ru: 'Библиотека', en: 'Library', fr: 'Bibliothèque' },
    description: {
      ru: 'Книги, курсы и статьи, на которых стоит методология.',
      en: 'The books, courses and papers the methodology stands on.',
      fr: 'Les livres, cours et articles sur lesquels repose la méthodologie.',
    },
    icon: 'library',
  },
  {
    key: 'writing',
    href: { ru: 'writing/', en: 'en/writing/', fr: 'fr/writing/' },
    label: { ru: 'Статьи', en: 'Writing', fr: 'Articles' },
    description: {
      ru: 'Статьи о метриках, экспериментах и работе с данными.',
      en: 'Articles on metrics, experiments and working with data.',
      fr: 'Articles sur les métriques, les expérimentations et le travail des données.',
    },
    icon: 'writing',
  },
  {
    key: 'explorer',
    href: { ru: 'explorer/', en: 'en/explorer/', fr: 'fr/explorer/' },
    label: { ru: 'Обозреватель', en: 'Explorer', fr: 'Explorateur' },
    description: {
      ru: 'Проекты, статьи, словарь и полка в одном фильтруемом списке.',
      en: 'Projects, articles, glossary and shelf in one filterable list.',
      fr: 'Projets, articles, glossaire et étagère dans une seule liste filtrable.',
    },
    icon: 'explorer',
  },
  // RU-only pair: no /en/topics/ exists, so both locales point at the one page.
  {
    key: 'topics',
    href: { ru: 'topics/', en: 'topics/', fr: 'topics/' },
    label: { ru: 'Темы', en: 'Topics', fr: 'Thèmes' },
    description: {
      ru: 'Тематические подборки: A/B, retention, сегментация, SQL, карьера.',
      en: 'Topic collections: A/B, retention, segmentation, SQL, career.',
      fr: 'Sélections thématiques : A/B, rétention, segmentation, SQL, carrière.',
    },
    icon: 'topics',
  },
  // RU-only pair, same reasoning as `topics`.
  {
    key: 'repo-audit',
    href: { ru: 'repo-audit/', en: 'repo-audit/', fr: 'repo-audit/' },
    label: { ru: 'Аудит репозиториев', en: 'Repo audit', fr: 'Audit de dépôts' },
    description: {
      ru: 'Разборы чужих репозиториев: что в них держится, а что ломается.',
      en: "Audits of other people's repositories: what holds, what breaks.",
      fr: 'Analyses de dépôts d\'autres personnes : ce qui tient, ce qui casse.',
    },
    icon: 'repo-audit',
  },
] as const;

/**
 * `public/` path of a section's OG banner; the generator writes exactly this,
 * one file per locale that has a banner. The banner paints the label and
 * description as text, so it is locale-specific: an EN or FR page would
 * otherwise preview RU words in a social card.
 *
 * Only RU and EN banners are generated (`scripts/generate-section-og.mjs`);
 * FR pages reuse the EN card rather than shipping a link to a 404 image.
 */
export const sectionOgPath = (key: SectionKey, lang: Locale = 'ru') =>
  `/images/og/section-${key}${lang === 'ru' ? '' : '-en'}.png`;

const stripSlashes = (path: string) => path.replace(/^\/+/, '').replace(/\/+$/, '');

/**
 * The section a URL belongs to, or `null` for a route outside the registry.
 *
 * Longest prefix wins, and `home` never wins by prefix: `/` is a prefix of
 * every URL, so it is only returned on an exact match. Both locales are
 * candidates — an EN visitor on `/en/projects/` must resolve to `projects`,
 * which is what makes one banner serve both twins.
 */
export function sectionForPath(pathname: string): SectionKey | null {
  const target = stripSlashes(pathname);
  let best: { key: SectionKey; length: number } | null = null;
  for (const section of SECTIONS) {
    for (const locale of LOCALES) {
      const href = stripSlashes(section.href[locale]);
      /* `home` is exact-match only, in BOTH locales. The RU href is the empty
         string and the EN one is `en`, so a prefix rule would let `en` claim
         every EN route the registry does not name (`/en/contact/`, `/en/search/`,
         `/en/posts/<slug>/`) and hand them the home banner and the home tab
         icon. A section that answers for routes it does not own is worse than
         no match at all. */
      const matches =
        section.key === 'home'
          ? target === href
          : href === ''
            ? target === ''
            : target === href || target.startsWith(`${href}/`);
      if (!matches) continue;
      if (!best || href.length > best.length) best = { key: section.key, length: href.length };
    }
  }
  return best?.key ?? null;
}
