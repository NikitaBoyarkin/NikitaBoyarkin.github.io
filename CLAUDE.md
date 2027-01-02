# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Overview

An Astro-powered static portfolio site deployed to GitHub Pages. Source lives in `src/`, content is authored in Markdown with YAML frontmatter, and the production build is emitted to `dist/`.

The site is published at `https://nikitaboyarkin.github.io/` (user Pages site, repository `NikitaBoyarkin.github.io`), so it is served from the domain root — `astro.config.mjs` sets no `base` (`base: '/'`).

The site is **trilingual (RU / EN / FR)**. Russian is the default at `/` (`prefixDefaultLocale: false`); `en/` and `fr/` trees mirror every displayable page and render the `-en`/`-fr` collections. Only literal redirects under `r/` are untranslated.

## Development Commands

```bash
# Install dependencies
bun install

# Start dev server (default port 4321)
bun run dev
```

`bun run dev` (and `bun run start`) starts with `LAUNCH_EDITOR=$HOME/.local/bin/zed-open`.
That makes "open in editor" in the Astro dev toolbar (Xray islands, Audit findings) and in
the error overlay open the file as a tab **in the project window**, at the right line —
`zed <file>` on its own would open a new single-file window instead.

`ASTRO_DEV_BACKGROUND=0` disables Astro 7's agent-only auto-backgrounding (`am-i-vibing`):
without it, running `bun run dev` from an AI-agent terminal detaches the server and prints a
one-line JSON status instead of normal dev logs. `--host` binds dual-stack (`*:4321`), so
both `localhost` / `[::1]` and `127.0.0.1` work.

```bash
# Build for production
bun run build

# Preview production build locally
bun run preview

# Type-check Astro files
bun run check

# Run lib unit tests (bun:test) — no build required
bun test

# Dist-dependent tests (read the real built HTML in dist/)
bun run test:built

# Coverage report (built-in, no extra deps)
bun run coverage

# Serve the production dist/ with Bun.serve (ETag, content-types)
bun run serve-dist

# Regenerate OG images on change (bun --watch)
bun run og:watch

# Generate OG images
bun run og          # per-post OG cards
bun run og:home     # homepage identity banner
bun run og:graph    # homepage knowledge-graph preview (real content graph)

# Validate the built site
make check

# Regenerate the GitHub activity snapshot (needs a GitHub token)
bun run sync:activity
```

> OG banners render through `rsvg-convert` with the vendored fonts in
> `scripts/og-fonts/`, wired via `FONTCONFIG_FILE=scripts/og-fonts/fonts.conf` **and**
> `PANGOCAIRO_BACKEND=fc` (macOS PangoCairo defaults to the CoreText backend, which
> ignores fontconfig). Both are set by `scripts/lib/og-render.mjs`; the scripts need
> `rsvg-convert` on PATH. The pixel passes after rasterisation run in
> `rust/og-pixels` (`bun run og:pixels:build` first — the build is never implicit);
> `OG_PIXELS=js` pins the JavaScript fallback, which the script also uses when the
> binary is not built.

## Project Structure

```text
├── astro.config.mjs          # site, base path, output mode, @astrojs/sitemap integration
├── package.json
├── tsconfig.json
├── public/                   # static assets copied as-is to dist/
│   ├── images/               # profile photo + project hero SVGs (one per project)
│   │   └── og/               # generated OG images
│   └── fonts/                # self-hosted Inter variable font (subsets; see @font-face in global.css)
├── src/
│   ├── content.config.ts     # Zod schemas (Content Layer): projects, projects-en, volta-parts, volta-parts-en, posts, posts-en
│   ├── content/              # Markdown content collections (schema lives in ../content.config.ts)
│   │   ├── projects/         # RU project markdown (one file per project)
│   │   ├── projects-en/      # EN project markdown (mirror)
│   │   ├── volta-parts/      # RU Volta sub-projects (funnel, ab, retention, segmentation)
│   │   ├── volta-parts-en/   # EN Volta sub-projects (mirror)
│   │   └── posts/            # blog post markdown
│   │   └── posts-en/         # EN blog post markdown (mirror; 2 evergreen guides)
│   ├── layouts/
│   │   ├── Base.astro        # nav, footer, fonts, meta, theme, PostHog, lang/counterpartHref
│   │   └── Post.astro        # blog post wrapper
│   ├── components/
│   │   ├── ProjectCard.astro / ProjectBoard.astro / ProjectFilter.astro
│   │   ├── ProjectViews.astro / ProjectTable.astro   # the catalogue's four lenses on /projects/ (grouped board · real data · fresh · table), mirroring the owner's Bases file
│   │   ├── BlogCard.astro / BlogFilter.astro
│   │   ├── InnerTOC.astro    # client-side TOC + scrollspy
│   │   ├── KnowledgeGraph.astro / Graph (graph.astro)
│   │   ├── MaterialStrip.astro
│   │   ├── LangSwitch.astro  # RU/EN toggle (uses counterpartHref)
│   │   ├── SearchBox.astro   # client-side search over search-index.json
│   │   └── Analytics.astro   # PostHog (inert until PUBLIC_POSTHOG_KEY env var is set) + custom events (project_viewed, post_read, lang_switched)
│   ├── pages/
│   │   ├── index.astro / about.astro / graph.astro
│   │   ├── writing/                   # section directory, not a single page
│   │   ├── projects/[slug].astro   # RU project pages
│   │   ├── posts/[slug].astro      # blog post pages
│   │   ├── topics/                 # topic pages
│   │   ├── en/                     # EN mirror: index, about, graph, writing, projects/[slug].astro, posts/[slug].astro
│   │   ├── 404.astro
│   │   ├── robots.txt.ts / rss.xml.ts / search-index.json.ts / graph.json.ts / graph-en.json.ts
│   │   ├── llms.txt.ts + .well-known/llms.txt.ts   # share one generator (src/lib/llms-txt.ts) — llms.txt for LLM/AI-search citability; robots.txt explicitly allows known AI crawlers
│   │   └── (sitemap auto-generated by @astrojs/sitemap → sitemap-index.xml)
│   ├── styles/
│   │   ├── global.css       # theme tokens: One Dark / light / TokyoNight via [data-theme]
│   │   └── blog.css
│   └── lib/
│       ├── date.ts          # formatting + read-time estimate
│       ├── path.ts          # base-path aware URL helper (withBase)
│       └── topics.ts
├── scripts/
│   ├── check_site.py        # validates the dist/ build
│   ├── generate-og.mjs      # per-post OG image generator (bun run og)
│   ├── generate-graph-og.mjs # homepage graph OG generator (bun run og:graph)
│   ├── generate-home-og.mjs # homepage identity banner (bun run og:home)
│   ├── og-fonts/            # static Inter/Cormorant TTF + fonts.conf for the OG renderer
│   └── lib/og-render.mjs    # shared rsvg spawn + WCAG AA contrast assert
├── monitoring/               # PostHog automation; needs a personal phx_ key in monitoring/.env
│   ├── dashboards/           # create_dashboards.py (native insight set) + verify_tiles.py, verify_dashboards.py
│   └── sql/                  # versioned HogQL: queries/*.sql, run.py (Query API), sync.py (builds dashboard «08»)
├── .github/workflows/
│   └── deploy.yml           # builds, lighthouse CI, deploys dist/ to GitHub Pages
├── rust/og-pixels/          # Rust rasteriser for the OG cards (the JS passes at 1/3.6 the wall time)
│   └── src/main.rs          # box-downsample · ramp quantise · nearest upscale · palette/block asserts
└── .claude/
    ├── settings.json
    └── hooks/               # contrast-gate.js, portfolio-category-guard.js
```

## Content Collections

Schemas are defined with Zod in `src/content.config.ts` (Content Layer, Astro v5+).

### Projects (`projects` RU, `projects-en` EN)

Each project is a Markdown file with frontmatter:

| Field | Purpose |
|---|---|
| `title` | Project title (also page `<title>`) |
| `description` | Short summary used on the project card and meta tags |
| `hero` | Path to hero image relative to `public/` (e.g. `images/volta.svg`) |
| `track` | Kanban board column: `experiments` \| `analytics` \| `product` \| `engineering` (default `analytics`) |
| `impact` | Array of bullet points — rendered **only when a project has no `star`**: `ProjectCard.astro` falls back to an `Impact` paragraph and `projects/[slug].astro` renders an «Эффект» list. Every current content file has a `star`, so both branches are dormant, but the field is live code — it doubles as the CV-bullet source and a frozen-number anchor in `docs/content-baseline.json` |
| `star` | `{ situation, task, action, result }` — the body's STAR narrative hoisted into the card. Rendered first in `.project-meta` and on board cards. `task` carries no digits; every digit traces to the file's own `## Результат` / `## Result` or `description:` (D21, enforced by `tests/lib/star-frontmatter.test.ts`) |
| `tools` | Array of tools/technologies |
| `github` | URL to the project repository (optional) |
| `demo` | Path/URL to a live demo (optional) |
| `related` | Array of internal links to related project/post pages |
| `children` | Array of child sub-project slugs (used by Volta) |
| `draft` | If `true`, omitted from the build |

### Volta parts (`volta-parts` / `volta-parts-en`)

Sub-projects of the Volta neobank narrative (23 RU + 23 EN): the core loop (`funnel`, `ab`,
`retention`, `segmentation`), the extended portfolio (5–12), `market-jobs` (13–17), the `rat-v2`
validation layer (18–22) and `causal-kyc` (23). Schema: `title`, `description`, `part`, `order`,
`layer` (required enum `core | extended | market-jobs | rat-v2 | causal`), `impact`, `tools`,
`charts` (chart ids from `src/data/charts/volta.json`), `github` (optional), `draft`.

**Parts skeleton** (H2 order; the STAR skeleton below plus a retained `Рекомендации` section):
`Ситуация → Задача → Действия → Результат → Рекомендации → Документация`
(`Situation → Task → Actions → Result → Recommendations → Documentation`). Fold any one-off
`Визуализация` / `Visualization` block into `Действия`; evidence ships as native charts
(see `charts:`), not embedded PNGs.

**Hub map** — `src/content/projects/volta.md` (and its EN twin) carries the grouped map of all
parts between `<!-- volta-map:start -->` / `<!-- volta-map:end -->`. It is **generated** from the
parts collections by `bun run volta:map` (`scripts/gen-volta-map.mjs`); re-run it after adding or
renaming a part. The hub itself shows a curated 6-chart evidence set (`HUB_CHART_IDS` in
`src/pages/projects/[slug].astro`); every other Volta chart lives on its part page.

### Posts

| Field | Purpose |
|---|---|
| `title` | Post title |
| `date` | Publication date (`YYYY-MM-DD`) |
| `updated` | Optional last-edit date — shown as «обновлено» badge on cards, used as JSON-LD `dateModified` |
| `category` | Must match `BlogFilter.astro` taxonomy — `decision-log`, `framework`, `guide`, `note` (enforced by `portfolio-category-guard.js`) |
| `tags` | Array of tags |
| `excerpt` | Short description for cards and meta tags |
| `image` | Optional cover image |
| `related` / `keywords` | Optional arrays; `related` may contain `/posts/<slug>/`, `/projects/<slug>/` or absolute URLs (external) |
| `draft` | If `true`, omitted from the build |

### Glossary (`glossary` RU, `glossary-en` EN)

One term per file, mirrored across languages — the EN file shares the RU slug (a translation, not a re-slug).

| Field | Purpose |
|---|---|
| `title` | Term as displayed (also page `<title>`) |
| `description` | Definition, 60–200 characters — used on the glossary card, meta tags and the search index |
| `category` | Term group — enum `statistics` \| `experiment` \| `product` \| `data` \| `business` |
| `aka` | Array of aliases / alternate spellings |
| `tags` | Array of tags |
| `related` | Array of internal links (`/glossary/<slug>/`, `/projects/<slug>/`, …) |
| `keywords` | Array of search keywords |
| `updated` | Optional last-edit date |

The term page renders through `src/layouts/Term.astro`; `termHref(slug, lang)` in `src/lib/glossary.ts` is the single source of the `/glossary/<slug>/` (RU) and `/en/glossary/<slug>/` (EN) URLs.

### Library (`library` RU, `library-en` EN)

One collection, two shelves, and `status` is what separates them.

**The methodology shelf** — notes with `status: reading | reference | done` — is the handful of sources the work actually rests on. Each has a body and an «Применил в» block computed from a project's `sources:`. `/library/` renders them as `ReadingBlock` tiles above the catalogue.

**The catalogue** — notes with `status: shelf` — is 154 books on how organisations work, imported from the «Моя библиотека» artifact by `scripts/import-library-catalog.mjs`. It writes one MDX page per book in `src/content/library/` **and** the EN mirror (same slug), the covers to `public/images/library/*.webp`, and `src/data/library-sections.json` (the seven section names). `LibraryCatalog.astro` renders cover, title, author and links each card to `/library/<slug>/`; the book page opens on the edition — cover, author, section, a two-sentence blurb in the body («what it argues / what it gives») and «← →» paging through the shelf in `order`. The blurb is authored per book, not generated from the frontmatter: a re-import keeps whatever stands below the `---` block, so the prose survives a catalogue refresh. Nothing is invented for a book — a blurb states the argument the book is known for, never a read status or a recommendation.

`src/lib/library.ts` loads both shelves (`loadMethodology`, `loadCatalogue`); `src/lib/library-catalog.ts` owns the card shape and grouping; `src/lib/plural.ts` holds the «книга/книги/книг» rule; `src/lib/catalog-filter.ts` the ё-folding matcher; `src/lib/facet-url.ts` the URL state (`?q=`, `#<section>`). Everything is server-rendered, so the index works with scripting off — the filter only hides what is already in the HTML.

**Связи между книгами (Zettelkasten).** Every catalogue page ends with «Связанные книги» — not a "read next" list but the links the shelf itself supports: the same author, shared themes, the same section. `src/lib/library-themes.ts` is the concept vocabulary (18 themes, RU+EN regexes over title + blurb, no frontmatter field); `src/lib/library-related.ts` is the relation engine — shared themes first, IDF rarity second, the section lasts, symmetric for the author and theme buckets, with a floor of three so no page prints an empty block. `loadRelatedIndex()` in `src/lib/library.ts` computes it once **from the RU corpus** and the EN page reuses the same set with EN titles: a relation is a property of the book, not of the page. `BookRelated.astro` renders it through `RelatedBoard.astro`. The contract, the measured numbers behind every constant, and the failure each guard prevents are in `design-plans/library-zettelkasten.md`; the constants are pinned by `tests/lib/library-themes.test.ts` and `tests/lib/library-related.test.ts`, so a lexicon edit turns a test red instead of quietly re-wiring 154 pages.


Regenerate with `bun run import:library <artifact.html>`. A re-run after a title change keeps the old page and warns; delete it by hand. The catalogue is also in `search-index.json` (type `source`); `llms.txt` lists only the documented shelf, because a 154-line book list with no blurbs would drown the map.

| Field | Purpose |
|---|---|
| `title` | Work as displayed (also page `<title>`) |
| `author` | Author(s), printed under the title |
| `mono` | One- or two-character monogram standing in for the cover |
| `kind` | `book` \| `course` \| `paper` \| `talk` — a closed set, so the chip is localisable |
| `status` | `reading` \| `reference` \| `done` \| `shelf` — what the work is to me, not what it is. `shelf` is the catalogue's status: owned and listed, read-or-not unclaimed |
| `url` | The external source; required for the kinds that are unfindable by title (`course`, `paper`, `talk`) |
| `order` | Shelf rank; must be unique within a locale, or the visible order falls back to glob order. Catalogue pages also page through it |
| `section` | Catalogue only: `base` \| `agile` \| `mind` \| `strategy` \| `culture` \| `change` \| `meta` — the grouping key, from `LIBRARY_SECTION_IDS` in `src/lib/source.ts` |
| `cover`, `coverW`, `coverH` | Catalogue only: the cover under `public/` plus its intrinsic size (required together, so no card can reflow) |
| `draft` | Hidden from the shelf, the search index and `llms.txt` |

A project lists the sources its method rests on in its own frontmatter:

```yaml
sources: ["trustworthy-online-controlled-experiments"]
```

The relation is stored **only** there — the source page's «Применил в» / «Applied in» block is computed from it by `loadAppliedIn` in `src/lib/library.ts`, so the two sides cannot drift. A slug that names no note is caught by `tests/lib/library.test.ts`; a link that escapes its locale by `tests/built/library.test.ts`.

### Readability conventions (RU + EN)

All project and post copy follows a shared spec — see `docs/prd-readability.md`.

**Project skeleton — STAR** (H2 order; every project page carries exactly these six sections):

- RU: `Ситуация → Задача → Действия → Результат → Ограничения → Документация`
- EN: `Situation → Task → Actions → Result → Limitations → Documentation`
- **Proportions** (share of the body): S 15–20%, T 10–15%, **A 50–60%**, R 10–15% — Action must exceed half. Source: `Obsidian/Z-core/STAR method.md` in the vault; decision record: `docs/prd-readability.md` D11.
- **`Задача` / `Task` is a goal, not a restatement of `Ситуация`.** 1–2 sentences, first person (`Мне нужно было…` / `I needed to…`), stating the goal and the personal ownership. No new facts about the project. **No digits** — the numeric baseline is a per-file multiset, so even repeating a number already on the page drifts `audit:content`.
- **The card is the hoisted STAR.** `description:` and `star:` are the body's Situation/Task/Action/Result lifted into the card; STAR ordering does not apply to the *body* itself (D1/D9: result-first for the recruiter, technical register from `Действия` onward). **`impact:` is a conditional fallback** — `ProjectCard.astro` and `projects/[slug].astro` render it only when a project has no `star`; since every current content file carries one, the branches are dormant, but `impact:` is still live rendering code and doubles as the CV-bullet source and a frozen-number anchor in the drift baseline (D20/D21).
- `volta` (the hub only) is the exception: it is a dossier, not a project page. Its H2 order is frozen by `docs/prd-volta-structure.md` D10 — `Итог в 30 секунд → Ситуация → Задача → Действия → Карта проекта → Улики №1–4 → Слой RAT v2 → Рекомендации и гейты → Вердикт → Ограничения → Интерактивный борд → Остальные проекты → Документация` (EN mirrors). `## Вердикт` — the R — sits **after** `## Рекомендации и гейты`, i.e. not in STAR order: **intended, not enforced**, kept for the hub narrative.
- Fold one-off sections (`Modules`, `Pages`, `Architecture`, `Run`, `Testing`, …) under `Действия`; demote to `###` when the block stays distinct. No prose paragraph over ~500 characters.

**Bound to a mechanism.** `tests/lib/content-skeleton.test.ts` fails when a file's H2 sequence leaves the skeleton, when a required section is missing, when RU and EN slugs diverge, or when `## Задача` / `## Task` contains a digit. The proportions above and «Action is the longest section» are **intended, not enforced** — nothing measures section length.

**Project `description:` spec** — the field feeds the card, meta/OG/Twitter, JSON-LD and the compressed "More projects" list on the homepage:

- 1–2 sentences, result + number first, 120–200 characters. **Bound to a mechanism:** `.min(120).max(200)` on `description` in `src/content.config.ts` (projects, projects-en, volta-parts, volta-parts-en), so `bun run build` fails outside the range.
- The only consumer that truncates a description is `HeadlineCases.astro` (`shortLine`, lines 53–59) — a description longer than 120 characters is cut at 117 and then trimmed back to the last space (`cut.lastIndexOf(' ')`), so the ellipsis lands on a word boundary. Only a description whose first 117 characters contain no space can truncate mid-word. Write the opening ~117 characters so they carry the sense.
- RU files: Russian (Cyrillic); EN files: English. Author each language independently — meaning parity, not a literal translation.
- Keep hiring keywords (`A/B-тест`, `retention`, `SQL`, `Python`, `LTV`); gloss or move exotics (`CUPED`, `mSPRT`, `AUUC`) into the body.

**Numbers are frozen.** A readability rewrite changes presentation, never a metric. `bun run audit:content` diffs every numeric token in `src/content/**` against `docs/content-baseline.json` and exits 1 on any added or removed value (the `description:` field and markdown list markers are excluded). Run `bun run audit:content:snapshot` only to accept an intentional change.

**`related:` is locale-neutral** — use `/projects/<slug>/` and `/posts/<slug>/` in both RU and EN files; the EN page resolver prefixes `en/`. Do **not** write `/en/projects/...` in `related:` — the resolver drops it silently (posts resolve to the RU route by design).

## Adding Content

### Add a project

1. Create `src/content/projects/<id>.md` **and** `src/content/projects-en/<id>.md` (keep RU and EN in sync), with the STAR skeleton from «Readability conventions» — `Ситуация → Задача → Действия → Результат → Ограничения → Документация` / `Situation → Task → Actions → Result → Limitations → Documentation`. `bun test tests/lib` fails otherwise.
2. Set `track` to the kanban column (`experiments` | `analytics` | `product` | `engineering`) — defaults to `analytics` if omitted.
3. Add the hero image to `public/images/` (the `hero` field is required).
4. Add the slug to the `PROJECT_ORDER` array in `src/lib/projects.ts` so it sorts as intended (unlisted slugs sort first).
5. Run `bun run build` and `make check`.
6. Run `bun run sync:gh:apply` (with a GitHub token available) to set the initial `updated:` date from the repo's last push.

### GitHub ↔ portfolio sync

`scripts/sync-github-projects.mjs` keeps the `updated:` (last push) and `private:` frontmatter fields in sync with the live GitHub API. It reads the `github:` URL from every project file (RU + EN), queries the API once per repo, and updates both twin files.

- `bun run sync:gh` — **check** mode (default). Reports drift; **exit 1** on hard drift (repo deleted/renamed, or became private without `private: true`). Runs in CI (`.github/workflows/deploy.yml`) before the build.
- `bun run sync:gh:apply` — writes `updated:` and `private:` back into frontmatter. **Never touches the `date:` field** — that's the authored publication date (JSON-LD `datePublished`); `updated:` is the repo freshness shown on project pages.
- `bun run sync:gh --apply --dry-run` — preview without writing.
- `bun run sync:gh --candidates` — lists public non-fork account repos not yet featured (candidates for new projects).

Auth: `GITHUB_TOKEN`/`GH_TOKEN` env (higher rate limit, sees private repos). Unauthenticated works for public repos (~60 req/hr — enough for 16 projects). `.github/workflows/sync-github.yml` runs the apply weekly and opens a PR with changes.

`updated:` is optional in the schema (`src/content.config.ts`); the page renders «Обновлено» only when present.

### GitHub activity charts (automated)

`scripts/sync-github-activity.mjs` fetches the owner's public GitHub data in one GraphQL call and writes `src/data/github-activity.json`: a `stats` block (contributions, repos, followers, streaks, active-since) plus five chart cards that validate against `chartFileSchema`. `src/components/GithubActivity.astro` renders it on `/about` (RU + EN) through the native `ChartCard` components, so the charts inherit theme, i18n and a11y. When the JSON is absent the section renders nothing.

- `bun run sync:activity` — fetch and write the payload.
- `bun run sync:activity --dry-run` — fetch, print a summary, write nothing.
- Auth: `GITHUB_TOKEN` / `GH_TOKEN` / `STREAK_PAT`. `.github/workflows/github-activity.yml` runs it daily and commits only when the payload changed.
- Long series use the optional `labelEvery` chart field to print a subset of x-axis labels (30-day and weekly lines would otherwise overlap).

### Interactive charts (one geometry, one controller)

`src/lib/chart-svg-build.ts` is the only place chart geometry is computed: the server (`ChartCard.astro`) and the client (`chart-interaction.ts`, when the range filter re-windows) both call `buildChartSvg()`, so a windowed chart cannot disagree with the full one. `src/lib/chart-interaction.ts` is progressive enhancement over that server SVG — hover, series chips, keyboard, range — and `src/styles/charts.css` holds the styles it needs, because `set:html` strips Astro's scope hash from the SVG, so `data-astro-cid-*` never reaches the marks. The accessible copy is the `<details>` data table; the tooltip is `aria-hidden` decoration, so keyboard travel writes the same value into the `[data-chart-live]` polite region instead. Bound by `tests/lib/chart-svg-build.test.ts`, `tests/lib/chart-interaction.test.ts` (happy-dom, mutation-checked) and `tests/built/charts-interactive.test.ts` against the real `dist/`.

### Add a blog post

1. Create `src/content/posts/<slug>.md` with the required frontmatter; `category` must be one of `decision-log`, `framework`, `guide`, `note`.
2. Run `bun run build` and `make check`.

### Add a glossary term

1. Create `src/content/glossary/<slug>.md` **and** the English mirror `src/content/glossary-en/<slug>.md` — the two files share the same slug (the EN file is a translation, not a re-slug). Required frontmatter: `title`, `description` (60–200 characters), `category`, `aka`, `tags`, `related`, `keywords`.
2. `related:` is locale-neutral — use `/glossary/<slug>/`, `/projects/<slug>/`, `/posts/<slug>/` in both RU and EN files.
3. No registry to update: the term is picked up automatically by the `/glossary/` index, the search index (`search-index.json`) and `llms.txt`.
4. Run `bun run build` and `make check`.

### Add a source to the shelf

1. Create `src/content/library/<slug>.md` **and** the English mirror `src/content/library-en/<slug>.md` — same slug in both (the EN file is a translation, not a re-slug). Required frontmatter: `title`, `author`, `mono`, `kind`, `status`, `order`. Add `url` for anything that is not a book you physically hold.
2. To link it to the work that used it, add its slug to `sources:` on the project(s) — `src/content/projects/<slug>.md` for the RU branch, `src/content/projects-en/<slug>.md` for EN. Do **not** author the relation on the note; there is no field for it.
3. No registry to update: the source is picked up by the `/library/` index, the search index (`search-index.json`, facet «Библиотека»/«Library») and `llms.txt`. Content with a digit in the slug moves the `audit:content` baseline — review the diff, then `bun run audit:content:snapshot`.
4. Run `bun run build` and `make check`.

## Internal Links

Always use the `withBase()` helper from `src/lib/path.ts` for internal links and image paths so the `base` path is applied correctly:

```astro
import { withBase } from '../lib/path';

<a href={withBase('writing/')}>Writing</a>
<img src={withBase('images/00_profile.jpg')} alt="..." />
```

## Internationalization (RU / EN)

- Default pages (`src/pages/*.astro`) are Russian (`lang="ru"`).
- English mirrors live in `src/pages/en/` and render the `projects-en` collection.
- Each `Base` page declares `lang` and `counterpartHref` (the URL of the other-language version); `LangSwitch.astro` toggles between them and `<link rel="alternate" hreflang>` tags are emitted for SEO.
- When adding a page or project, add **both** language versions and keep `counterpartHref` wired on both sides.
- Pages that are intentionally RU-only (no EN mirror): static pages under `public/` such as `repo-audit/` and `games/`. Do not pass `counterpartHref` on these — `LangSwitch` is hidden and no hreflang alternates are emitted.
- Writing has an EN mirror: `en/writing` lists the `posts-en` collection, `en/posts/[slug]` renders EN post pages, and posts link to each other via `counterpartHref` when an EN version exists. EN posts currently: the two evergreen guides (`ab-calibration-simulation`, `cohort-triangles-retention`).

## Theme System

The theme toggle is implemented in `src/layouts/Base.astro`:

- An inline script in `<head>` reads `localStorage` or `prefers-color-scheme` and sets `data-theme` before first paint to avoid flashes.
- The toggle button cycles `dark → light → cyberpunk`, updates `data-theme` and the `theme-color` meta, and persists the choice.
- CSS custom properties in `src/styles/global.css` react to `[data-theme="light"]` and `[data-theme="cyberpunk"]`; the absent value is the dark default.

The three palettes are editor palettes, ported from the trainer (`interview-prep`, commit `8e71818`) after being read out of the live configs: dark = Zed **One Dark Pro** (`#23272e` canvas, `#abb2bf` ink, `#61afef` accent), light = the site's cream paper with a sienna accent, cyberpunk = Neovim **TokyoNight Moon** (`#222436`, `#c8d3f5`, `#82aaff`, magenta `#c099ff` button). Two source values are lifted to keep AA (comment grey, faint ink). Because these are theme palettes and not brand colours, `src/lib/brand.ts` binds only the light accent and the picture regime; `.claude/hooks/contrast-gate.js` is what binds contrast. Palette copies live in `src/styles/global.css`, `public/demos/demo.css`, `public/demos/demo-theme.js` + each board's `<meta name="theme-color">`, and `public/games/index.html` — change one, change all.

### Demos

The boards in `public/demos/<slug>/` load `/demos/demo.css` + `/demos/demo-theme.js` and follow the same three themes. They sync by reading the `storage` event, not by any parent-side code — `Base.astro` is not involved and must stay that way. `demo.css` duplicates the palette because `public/` is never processed; `tests/lib/demo-tokens.test.ts` is what keeps the copy honest. That test iterates an **explicit** `PAGES` list rather than reading the directory, so a board added under `public/demos/` is ungated until its slug is added there in the same change. Generated dbt-charts exports (`volta-board`, `trino-federation`) are the documented exceptions — they ship their own palette and stay out of that list. Data colours live in the `--dv-*` bucket and never style an interactive affordance. A board is surfaced by its project's `demo:` frontmatter (RU + EN), which feeds the card button, the case page's meta row and its `Дашборд` panel. A project may own several boards: the `demo:` field holds one, and a second one is embedded in the case body (iframe + full-screen link) under an **H3** — the H2 sequence is frozen by `tests/lib/content-skeleton.test.ts`. The project page's own frame is sized to the board at runtime by `src/lib/demo-frame-fit.ts` (its `height="680"` is the SSR fallback, not a decision); an iframe an **article** embeds keeps the authored `height=`, because the article owns it — unless the iframe opts in with `data-demo-fit`, which is how the two case-body boards (`volta`'s `volta-board`, `sql`'s `trino-federation`) get fitted like the lead frame. `volta-board` is **never** a raw `dct render` output: a static dbt-charts export carries one tab and links the rest to `?…_tab_<board>=<tab>`, which dies on Pages. `bun run board:volta` (`scripts/build-volta-board.mjs`) renders every tab from `dct describe --json`, folds them into one `?tab=`-switched page, and reapplies the site-owned head; the deploy calls it, and `tests/lib/volta-board-tabs.test.ts` + `bun run verify:volta-board` guard both the artifact and the click path. Full rationale: `DESIGN.md` → Demos; Trino board reproduction: `docs/trino-demo-board.md`.
Boards also page into each other: `public/demos/demo-nav.js` renders a fixed bottom bar (prev · a `<select>` of every board grouped by track · next) from `/demos/nav.json`, which `src/pages/demos/nav.json.ts` derives from the same `scanDemos` → `groupDemos` order the hub uses. The bar is skipped inside an iframe, styled by `demo-nav.css` (linked by the script — `volta-board`, `trino-federation` and `promo` load no `demo.css`), and injected into `volta-board` by `build-volta-board.mjs` because CI re-renders that board on every deploy. `tests/lib/demo-nav.test.ts` fails when a board on disk lacks the script; `tests/built/demos-hub.test.ts` pins `nav.json` to the boards that actually serve.

## Keyboard and URL state

Four client modules hold the behaviour that spans pages. Each is mounted by a component — no page imports them directly.

| Module | Holds | Mounted by |
|---|---|---|
| `src/lib/facet-url.ts` | Pure encode/decode of the catalogue filter state. Facets go in the hash (`#category`, `#tag-<tag>`, `#letter-<letter>`, percent-encoded so Cyrillic round-trips); free text goes in `?q=`. `decodeFacets` / `facetHref` / `isDefaultFacets`, no DOM. | `GlossaryFilter.astro` (category, tag, letter and `?q=`) and `BlogFilter.astro` (category and tag) |
| `src/lib/project-board-nav.ts` | `moveInGrid` (pure, row-major), `rowsFromLayout` (rows rebuilt from `offsetTop`, so a reflowing grid stays correct), `visibleCards`, `initBoardNav` (arrow keys on one board root). No roving `tabindex` — Tab still reaches every card. | `ProjectBoard.astro`, once per `[data-project-board]`: `/projects/`, `/en/projects/`, and the `hr` + `manager` panels of `/hire/` and `/en/hire/` (rendered by `RoleLanding.astro`; the colleague lane is a section grid, not a board) |
| `src/lib/shortcuts.ts` | `shortcutRows('ru' \| 'en')` — the key list the dialog prints — and `initShortcuts`, which binds `?` (outside form fields and without modifiers), its visible `[data-shortcut-open]` trigger in the header, and the dialog's close paths. | `ShortcutHelp.astro` |
| `src/components/ShortcutHelp.astro` | Native `<dialog id="shortcut-help">` help sheet, RU/EN from `lang`; `showModal()` supplies the focus trap, Esc and the backdrop, so none of it is re-implemented. | `Base.astro`, once per page |

## Analytics

`src/components/Analytics.astro` renders analytics **only when build-time env vars are set** — it never embeds a synchronous vendor snippet:

- `PUBLIC_POSTHOG_KEY` — PostHog project token. When set, `posthog-js` is **dynamically imported on demand** after the first user interaction (`pointerdown`/`keydown`/`scroll`/`touchstart`, or an idle/3.5 s fallback), and never on `localhost`/`127.0.0.1`/`::1`/`0.0.0.0`, so the SDK stays off the critical path and out of the Lighthouse window.
- `PUBLIC_POSTHOG_HOST` — defaults to `https://us.i.posthog.com` (EU: `https://eu.i.posthog.com`)
- `PUBLIC_PLAUSIBLE_DOMAIN` — optional; when set, a `defer`ed Plausible `<script data-domain=…>` is emitted (privacy-friendly counter)
- `PUBLIC_PLAUSIBLE_SRC` — optional custom/self-hosted Plausible script URL (default `https://plausible.io/js/script.js`)

Custom events captured (in addition to autocapture `$pageview`/`$pageleave`):

| Event | Trigger | Properties |
|---|---|---|
| `project_viewed` | project page (RU or EN) load | `slug`, `locale` |
| `post_read` | blog post page load (RU or EN) | `slug`, `locale` |
| `lang_switched` | click on `LangSwitch` link | `from`, `to` |
| `theme_change` | theme toggle click (in `Base.astro`) | `theme` |

Any element carrying `data-analytics="<name>"` fires `<name>` on click via a
delegated listener in `Analytics.astro`; an element carrying
`data-analytics-project="<slug>"` fires the canonical `project_viewed { slug, surface }`
instead (homepage headline cases and `ProjectCard`). Existing named attributes:
`project_demo_<slug>` / `project_github_<slug>` (ProjectCard),
`headline_demo_<slug>` / `headline_github_<slug>` /
`headline_all_projects` (HeadlineCases), `featured_project` / `featured_demo` /
`featured_github` (homepage featured card), `bento_stack` / `bento_graph` /
`bento_notes` (homepage bento),
`telegram_deeplink` (contact «написать с контекстом»),
`telegram_contact` (contact main Telegram link),
`github_footer` / `linkedin_footer` / `telegram_footer` / `writing_footer`
(Base footer), `search_open`
(SearchBox), plus `booking_click`, `value_cta` / `value_github`,
`whois_cta`, `work_with_me_cta`, `projects_reset`. `lang_switch_*` is
special-cased into the structured
`lang_switched` event above. New CTA elements should reuse this pattern instead
of writing bespoke capture code.

## Sitemap

Auto-generated by `@astrojs/sitemap` at build time → `dist/sitemap-index.xml` + `dist/sitemap-0.xml`. Configured in `astro.config.mjs` with i18n hreflang alternates and a filter excluding `/404/`. `robots.txt` points to `sitemap-index.xml`.

## Local Hooks

- `contrast-gate.js` — color-contrast gate on generated output.
- `portfolio-category-guard.js` — PostToolUse guard that blocks `src/content/posts/*.md` with a `category` outside the `BlogFilter.astro` taxonomy.

## Deployment

Pushing to `master` (or `main`) triggers `.github/workflows/deploy.yml`, which:

1. Installs Bun dependencies (`bun install --frozen-lockfile`).
2. Checks GitHub <-> portfolio drift (`bun run sync:gh`, exits 1 on hard drift).
3. Type-checks (`bun run check`).
4. Runs the build-independent suite (`bun run test`).
5. Builds the site to `dist/`.
6. Runs `make check` — `bun run check`, the test suite (`test`), `test:monitoring`, `test:built`, and `scripts/check_site.py`.
7. Deploys `dist/` to GitHub Pages; Lighthouse runs in a parallel job.

**Local green ≠ published.** `make check` passing on your machine means the gate passes locally; it does *not* mean the site is live. `make check` now depends on `build`, so it validates a fresh `dist/`, but publication is confirmed only by a green `deploy.yml` run on `master` (`gh run list --limit 1 --json conclusion,status`). A red deploy is invisible unless someone looks — check the run, not the local command.

Do **not** push directly to `master` without confirming the workflow is enabled in the repository settings (`Settings → Pages → Build and deployment → GitHub Actions`).

### Lighthouse assertions and the URL matrices

`.lighthouserc.json` gates every URL listed in `collect.url`. `assertMatrix` is a **union**: every entry is re-tested against every URL, so the patterns must be mutually exclusive — a `.*` catch-all silently layers its assertions on top of a specific entry's.

- `^(?!.*(repo-audit|projects/volta|colleague|404)).*$` — the default set: `categories:performance` ≥ 0.85, accessibility ≥ 0.95, best-practices ≥ 0.95, seo ≥ 0.95, CLS ≤ 0.1 (`error`), LCP ≤ 2.5 s (`warn`), TBT ≤ 300 ms (`warn`).
- `/repo-audit/` — same, but `categories:seo` and `valid-source-maps` are `off`: those pages are deliberately `noindex, nofollow` working documents, so `is-crawlable` can never pass, and ~560 KB of inline `window.DATA` can never carry a source map. Accessibility and contrast stay enforced.
- `(404)` — `categories:seo` is `off` for the same reason: a 404 page is `noindex` by definition. Until 2026-10-31 this page was in the default set, so `seo` 0.63 failed **every** master run of the workflow — a gate that had been red and ignored for days.
- `(/colleague/)` — `categories:performance` ≥ 0.90. It sat at 0.85 until the weight pass of 2026-11-01 (CSS split, morph parser out of the page bundle, tooltip payload dedupe) took it to 0.90–0.95.
- `(/explorer/)` — `categories:performance` ≥ 0.85, raised from 0.75 on 2026-11-04 after the reveal fix took it from 0.79 to 0.95 (LCP 2.7 s).
- `(/projects/volta/)` — `categories:performance` ≥ 0.90, raised from 0.75 on 2026-11-04 when the LCP work landed (B-6's return condition). Two causes, both self-inflicted: the hero image was hidden behind `.reveal` until the reveal script ran, and it carried neither a preload nor `fetchpriority` while the document parsed (measured 4.96 s → 2.30 s median of 3 runs).
- A `.*` matrix entry asserts byte budgets on every URL, including the five the matrices above exclude: `total-byte-weight` ≤ 800 KB, script ≤ 120 KB, stylesheet ≤ 40 KB, font ≤ 250 KB. Without them the two largest regressions this repo has shipped (85 KB gz `posthog-js`, the 286 KB gz `avatar-3d` chunk) had no number to exceed and stayed "over (unbudgeted)" forever.

CLS on `/repo-audit/` was 0.51–0.61; it is now 0. The cause was **not** the fonts. The KPI grid, both charts, the cluster list and the 1,500-row table were all injected by JS, and under CPU throttling the browser paints the header before that layout finishes — so every section below moved (4× CPU + slow 4G measured 0.687, against 0.01 unthrottled). The fix reserves the space at build time:

- the KPIs and the cluster rows are rendered by `_build_dashboard.py` (`kpi_cards` / `cluster_rows`) and the JS no longer builds them, so there is one source for each;
- each chart host carries the `viewBox` `aspect-ratio` from Python, because the SVG is `width:100%;height:auto` and no `min-height` could ever reserve a fluid box;
- `.tblwrap` is a fixed 620 px scroll region instead of `max-height`.

Verified by measurement, not assertion: throttled CLS 0.687 → 0.0075, Lighthouse CLS 0.612 → 0. `font-display: swap` is kept, together with metric-matched fallbacks (`size-adjust`, measured — see the `FONTS` block in `_build_dashboard.py`); `font-display: optional` was tried and bought only ~0.08 at the cost of the brand face.

## Legacy Files

The original HTML5 UP "Massively" template assets (`public/assets/`, `public/design/`) have been removed.
## SQL analytics (`monitoring/sql/`)

Versioned HogQL lives in `monitoring/sql/queries/*.sql` (14 files, four sections:
traffic, funnel, content, health) rather than inside `create_dashboards.py`.

- `python3 monitoring/sql/run.py --list | --run <id> | --run all [--days N] [--json | --csv]`
- `python3 monitoring/sql/sync.py [--apply | --verify]` — idempotent provisioning of
  the «08 · SQL-аналитика» dashboard (project `451732`), dry run by default.
- Needs a personal API key (`phx_…`) in `monitoring/.env`; the shell's
  `POSTHOG_API_KEY` is the `phc_…` project token and both scripts reject it with a hint.
- Every file carries `-- title/description/section/display/date_range` headers, uses
  `{filters}` for the dashboard date picker and `{{contact_events}}` for the shared
  contact-event list. HogQL trap: `minIf` returns 1970-01-01 when nothing matches, so
  funnels wrap steps in `if(countIf(cond) = 0, NULL, …)`.
