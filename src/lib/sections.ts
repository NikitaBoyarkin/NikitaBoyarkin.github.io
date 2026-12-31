/**
 * The site's ONE registry of top-level sections.
 *
 * Why this module exists: before it, the section list lived in four places that
 * had no reason to agree — the drawer array in `Base.astro`, the drawer contract
 * in `tests/built/homepage-gate.test.ts`, the "Core pages" lines in
 * `src/lib/llms-txt.ts`, and the trailing-slash cases in `Breadcrumbs.astro`.
 * Adding a section meant editing all of them and hoping. This is the authority
 * for: the drawer (`src/layouts/Base.astro`), the per-section OG banner path
 * and name (`sectionOgPath`, consumed by `SectionCard.astro` and
 * `scripts/generate-section-og.mjs`), and `sectionForPath`, which resolves the
 * current URL to the section whose banner `Base.astro` emits.
 *
 * It is NOT the sitemap's source: `astro.config.mjs` builds the sitemap from
 * the pages Astro finds on disk and never imports this module. `Breadcrumbs.astro`
 * and `src/lib/llms-txt.ts` also still keep their own labels and page lines.
 *
 * Shape notes:
 *   - `href` is relative and locale-aware. `home` differs between locales
 *     (`/` vs `en/` vs `fr/`); `repo-audit` is a static RU-only page under
 *     `public/`, so all three locales still carry the same string.
 *   - `description` is one line, used verbatim as the section card subtitle.
 *     It is NOT painted on the OG banner: `generate-section-og`
 *     draws the pixel identity block, the icon and the label only.
 *   - `icon` is a NAME from `src/lib/icons.ts`, never a path.
 */
import type { IconName } from './icons';
import type { Locale } from './i18n';
import { LOCALES } from './i18n';

export type SectionKey =
  | 'home'
  | 'projects'
  | 'big-projects'
  | 'demos'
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

/** Drawer order. */
export const SECTIONS: readonly SectionDef[] = [
  {
    key: 'home',
    href: { ru: '/', en: 'en/', fr: 'fr/' },
    label: { ru: 'Главная', en: 'Home', fr: 'Accueil' },
    description: {
      ru: 'Кто я, кейсы, демо и граф знаний.',
      en: 'Who I am, plus cases, demos and the knowledge graph.',
      fr: 'Qui je suis, avec les cas, démos et le graphe de connaissances.',
    },
    icon: 'home',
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
    key: 'big-projects',
    href: { ru: 'big-projects/', en: 'en/big-projects/', fr: 'fr/big-projects/' },
    label: { ru: 'Большие проекты', en: 'Big projects', fr: 'Grands projets' },
    description: {
      ru: 'Отдельные сайты на GitHub Pages: живые приложения со своим адресом.',
      en: 'Standalone sites on GitHub Pages: live apps at their own address.',
      fr: 'Sites autonomes sur GitHub Pages : des applications en ligne à leur propre adresse.',
    },
    icon: 'big-projects',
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
    // Linked nodes, not `users` — one tab glyph per section
    // (`tests/lib/icons.test.ts` rejects two tabs with the same glyph).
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
      ru: 'Книги, на которых стоит методология, и то, как устроены организации.',
      en: 'The books the methodology rests on, and how organisations work.',
      fr: 'Les livres sur lesquels repose la méthodologie, et le fonctionnement des organisations.',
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
  // Mirrored in all three locales (`/topics/`, `/en/topics/`, `/fr/topics/`).
  {
    key: 'topics',
    href: { ru: 'topics/', en: 'en/topics/', fr: 'fr/topics/' },
    label: { ru: 'Темы', en: 'Topics', fr: 'Thèmes' },
    description: {
      ru: 'Тематические подборки: A/B, retention, сегментация, SQL, карьера.',
      en: 'Topic collections: A/B, retention, segmentation, SQL, career.',
      fr: 'Sélections thématiques : A/B, rétention, segmentation, SQL, carrière.',
    },
    icon: 'topics',
  },
  // Static RU-only page under `public/repo-audit/` — no locale twin exists, so
  // all three locales point at the one page rather than at a 404.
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
 * The side rail's captions. The rail groups the SAME registry rows by subject,
 * in registry order: a caption is structure, not a destination, and a section
 * missing from every group (or listed twice) is caught by the rail's own test.
 * `keys` order matches `SECTIONS` — the built drawer contract checks the row
 * order, and a group must never reshuffle it.
 */
export interface SectionGroup {
  title: Record<Locale, string>;
  keys: readonly SectionKey[];
}

export const SECTION_GROUPS: readonly SectionGroup[] = [
  {
    title: { ru: 'Кейсы и опыт', en: 'Work & profile', fr: 'Travaux et profil' },
    keys: ['home', 'projects', 'big-projects', 'demos', 'about', 'achievements', 'networking'],
  },
  {
    title: { ru: 'База знаний', en: 'Knowledge', fr: 'Base de connaissances' },
    keys: ['glossary', 'graph', 'talks', 'library', 'writing', 'explorer', 'topics'],
  },
  {
    title: { ru: 'Служебное', en: 'Utilities', fr: 'Utilitaires' },
    keys: ['repo-audit'],
  },
] as const;

/**
 * `public/` path of a section's OG banner; the generator writes exactly this,
 * one file per locale that has a banner. The banner paints the label and
 * description as text, so it is locale-specific: an EN or FR page would
 * otherwise preview RU words in a social card.
 *
 * All three locales have banners generated (`scripts/generate-section-og.mjs`).
 */
export const sectionOgPath = (key: SectionKey, lang: Locale = 'ru') =>
  `/images/og/section-${key}${lang === 'ru' ? '' : `-${lang}`}.png`;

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
         every EN route the registry does not name (`/en/search/`,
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
