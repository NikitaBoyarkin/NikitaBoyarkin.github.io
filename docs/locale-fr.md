# The French locale — what it is, and what it deliberately is not

The site ships three locales: RU at the root, EN under `/en/`, FR under `/fr/`.
This note records the shape of the third one, because most of it is a decision
about scope rather than a translation task, and the honest parts are the gaps.

## Shape

- `src/lib/i18n.ts` owns the locale model: `type Locale = 'ru' | 'en' | 'fr'`,
  the prefix rule (`ru` is the root), the `hreflang`/`og:locale`/`Intl` tables,
  and `pick(lang, { ru, en, fr })`.
- Before this, every locale decision was `const isEn = lang === 'en'` — 524 call
  sites of it. A third locale cannot be expressed that way: `isEn` alone makes a
  French page render the English string with no error in it. `pick` is a closed
  record, so a missing `fr` is a type error, not a silent English fallback.
  `isEn` survives only where a branch is genuinely EN-only (the `· EN` title
  marker, the latin-ext font subset).
- Collections: every content collection has a `-fr` twin with the same schema and
  the same slugs (`projects-fr`, `posts-fr`, `glossary-fr`, `library-fr`,
  `volta-parts-fr`, `networking-fr`, `achievements-fr`), plus
  `src/content/about/fr.mdx`.
- Routes: `src/pages/fr/**` mirrors the EN tree — home, about, hire, contact,
  projects (index, case, Volta part), writing, posts, glossary (index, term),
  library (index, source), talks, graph, explorer, search (results, collection,
  tag), networking, achievements, navigation, demos, contact, `/fr/rss.xml`.
  Not mirrored: `feedback`, `nbxplay`, `notes`, `topics`, `repo-audit`, `games`,
  `404` — the first three are RU/EN-only by earlier decisions, the rest are
  RU-only pages the drawer still links to (a French visitor crosses to the one
  page that exists rather than landing on a 404, the same rule EN follows).

## Content: authored, not machine-translated

268 notes: 35 project cases (5 flagship cases in full, 30 as a genuine short
case, not a stub), 23 Volta parts, 27 glossary terms, 156 shelf notes, 2 posts,
2 meetups, 1 certificate, the about body. French text runs 10–15 % longer than
the English it was written from; the schema bounds (`description` 120–200,
STAR ≤600) are enforced by `tests/lib/i18n-fr.test.ts`, which lists every
violation instead of failing on the first one like the build does.

The French H2 skeleton is a first-class contract, not an afterthought:
`## Situation / Tâche / Actions / Résultat / Limites / Documentation` for a case,
`… Recommandations …` for a Volta part, and a 13-heading frozen sequence for the
Volta hub — all bound in `tests/lib/content-skeleton.test.ts`.

## The gaps, stated plainly

These are the places a French page still shows another language. Each is a
decision, not an oversight:

| Where | What a French reader sees | Why |
|---|---|---|
| Post titles in "related" boards and the concept graph | Russian, linking to the RU page | `posts-fr` has 2 of 24 articles; a translated post is an authoring job, and the graph convention is "untranslated content keeps its own language and its own URL" (identical to EN) |
| `/fr/talks/` | The conference programme's own Russian talk and speaker titles, with French chrome | The programme is a third-party artifact; translating 91 talk titles would invent names that are not on the source page |
| `/fr/explorer/` | Records in RU and EN; French chrome and facets | The explorer is a cross-locale tool. Adding a French record bucket would push the index past its payload budget for a surface that is already a lens over all three trees |
| Chart *data* labels (x-axis categories, series legend) | French for the 32 authored labels (`src/lib/charts.ts#DATA_LABEL_FR`), Russian beyond them | Data labels are a plain string in the artifact schema — a category is often a date or a number. `tests/lib/charts-fr-labels.test.ts` fails when a Cyrillic label has no French entry |
| Feedback form (`/feedback/`) | Not mirrored to FR | The questions were authored for RU and EN respondents; a French translation would need its own question set, not a translated one |
| `AskMe` panel Q&A corpus | RU/EN pairs only | Same reason as the feedback form |

## Mechanisms (what fails when a claim here stops being true)

| Test | Binds |
|---|---|
| `tests/lib/i18n-fr.test.ts` | slug parity of every `-fr` collection against its RU and EN twins; project/part `description` bounds; STAR bounds; no CJK corruption |
| `tests/lib/content-skeleton.test.ts` | the French H2 sequences (case, part, Volta hub) |
| `tests/lib/charts-fr-labels.test.ts` | every Cyrillic chart data label has a French entry in `DATA_LABEL_FR` |
| `tests/built/fr-locale.test.ts` | every built `/fr/` page declares `lang="fr"` and `og:locale fr_FR`; the front page's language picker button carries all three locale options with `hreflang`; the sitemap lists the French URLs with three-way alternates |
| `tests/lib/library.test.ts` | the shelf's locale→collection map and the one place it authors a URL prefix |

## Verification used

```bash
bunx astro check                   # 0 errors, 348 files
bun run check                      # astro check + tsc on the test project
bun run build                       # 278 French pages, 3 languages in Pagefind
bun test tests/lib tests/built      # 2004 pass
bun run audit:content               # no numeric drift (snapshot re-taken once, for the -fr files)
```

The sitemap integration writes the region form (`fr-FR`) — the `hreflang` in
`<head>` uses the bare tag (`fr`). Both are correct; the built test asserts each
in its own artifact.
