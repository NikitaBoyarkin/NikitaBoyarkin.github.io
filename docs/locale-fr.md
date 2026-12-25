# The French locale — full three-locale parity

The site ships three locales with equal coverage: RU at `/`, EN under `/en/`, FR under `/fr/` (`prefixDefaultLocale: false`). Switching language translates every displayable Astro page, its chrome, internal hrefs, canonical/JSON-LD, `hreflang` and SEO metadata. Literal redirects under `src/pages/r/` and standalone static artifacts under `public/` (`repo-audit/`, `games/`, `demos/<slug>/`, `diagrams/`) are not Astro route twins.

The decision and its trade-offs are recorded in `docs/adr/0004-three-locale-full-parity.md`;
identical page bodies are progressively consolidated behind `lang`-prop components
(`docs/adr/0005-shared-locale-pages.md`).

## Model

- `src/lib/i18n.ts` owns `type Locale = 'ru' | 'en' | 'fr'`, `LOCALES`, `localePrefix`, `asLocale`, `pick(lang, { ru, en, fr })` and the `hreflang` / `og:locale` / `Intl` tables. A missing `fr` in `pick` is a TS error, not a silent English fallback.
- `CONTEXT.md` defines **Locale**, **Locale variant** and **Translation fallback**. A translated target is linked in its own locale; an untranslated target keeps its source-language URL rather than fabricating a dead twin.
- `src/lib/locale-html-links.ts` rewrites internal content hrefs in rendered `.md` prose when the target twin exists on disk; `src/lib/locale-linker.ts` does the same for `.mdx` prose in Sätteri's mdast pipeline.
- `src/lib/fr-routes.ts` inventories `/fr/**` so RU pages with `counterpartHref` can advertise the French alternate without hand-authoring `alternates` in every template.

## Content: authored, not machine-translated

Every collection has a `-fr` twin with the same schema and the same slugs (`projects-fr`, `posts-fr`, `glossary-fr`, `library-fr`, `volta-parts-fr`, `networking-fr`, `achievements-fr`), plus `src/content/about/fr.mdx`. All 24 posts, 35 project cases, 23 Volta parts, 27 glossary terms, 156 shelf notes, 9 topic pages, talks (`src/data/talks-fr.json`), the AskMe Q&A corpus (`src/lib/qa-corpus.ts`), feedback questions (`FEEDBACK_QUESTIONS_FR`), chart data labels (`DATA_LABEL_FR`) and demo hub cards are authored in French.

The French H2 skeleton is a first-class contract, bound in `tests/lib/content-skeleton.test.ts`; slug parity, bounds and no-CJK corruption are bound in `tests/lib/i18n-fr.test.ts`.

## External titles stay in their original language

Book/article titles in the library and Explorer records are third-party artifacts: their *labels, facets, chrome and prose* are localized, but the source titles themselves are not renamed.

## Mechanisms (what fails when a claim stops being true)

| Test / gate | Binds |
|---|---|
| `tests/built/locale-parity.test.ts` | RU↔EN↔FR route parity for every built Astro page, `<html lang>`, same-locale canonical, 3-way `hreflang` + menu, internal navigation hrefs inside the page locale |
| `tests/built/fr-locale.test.ts` | every `/fr/` page declares `lang="fr"` and `og:locale fr_FR`; 3-item picker; sitemap `fr-FR` alternates |
| `tests/built/homepage-gate.test.ts`, `seo.test.ts`, `search-page.test.ts` | RU/EN/FR drawer contract, JSON-LD, search index and sitemap |
| `scripts/verify-lang-switch.mjs` (`bun run verify:lang-switch`) | Playwright: walks every built page, uses the picker's real links, checks destination URL, `<html lang>` and absence of Russian prose in EN/FR `<main>` |
| `tests/lib/charts-fr-labels.test.ts` | every Cyrillic chart data label has a French entry in `DATA_LABEL_FR` |
| `scripts/check_site.py`, `.lighthouserc.json` | required RU/EN/FR pages and broken internal links; French URLs in Lighthouse |

## Verification

```bash
make check                       # build + astro check + audit:content + unit/monitoring/built tests + check_site.py
bun run serve-dist &             # then, against the served build:
bun run verify:lang-switch       # Playwright switcher gate over every page
```

`docs/content-baseline.json` is the frozen numeric snapshot of the authored content, re-taken when the 44 post translations were added.
