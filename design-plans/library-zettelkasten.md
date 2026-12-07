# Library as a Zettelkasten — frozen interface

**Status:** contract, frozen before code (same rule as `design-plans/explorer-surface.md`).
**Date:** 2026-12-07. **Scope:** `src/lib/library-{themes,related}.ts`, the two book
pages, `src/lib/library.ts`, tests, docs. No content note changes, no new routes.

## 1. The gap this closes

The shelf is 154 books with a page each and **zero lateral links**: the books are not
in `lib/graph-data.ts`, so the graph never sees them, and the explorer's `source`
records only carry `sources: []` edges from two methodology sources. A reader who
lands on «The Fifth Discipline» gets a cover, a paragraph and «← →» — no way to reach
Senge's other four practices, or Beer, or the books that argue the same thing.

A note that links nowhere is not a note. This adds the two things a Zettelkasten
gives a note: **lateral links with a printed reason**, and **hubs** (author, theme,
section) the page can name.

## 2. Signals — measured, not imagined

Measured on the real 154-book shelf (`src/content/library/*.mdx`, both locales):

| Signal | What is actually there | Weight |
|---|---|---|
| **Author** | 117 distinct authors; 25 write 2–4 books → 51 pairs | strongest, needs no explanation |
| **Theme** | no field exists; derived from the blurb by a hand-authored lexicon | the content signal |
| **Section** | 7 sections, 14–33 books each | weakest — too wide alone |
| **Raw blurb text** | TF-IDF cosine max 0.175; 146 of 154 books have their best neighbour below 0.12; raw stems give fragments («поощря», «служат») | **rejected** as a signal and as a reason |

The raw-text top pairs are semantically right («Innovator's Dilemma» ~ «Innovator's
Solution», «Пятая дисциплина» ~ «The Fifth Discipline» — one book in two editions),
which is exactly why the signal is worth keeping — but only behind a lexicon that can
*name* the shared theme. A relation a page cannot explain in words is a
recommendation, not a backlink.

## 3. Data model

**Note** = a book (already a page). **Hubs** = author, theme, section.

```
book ──same author──▶ book
  │
  ├──shared theme(s)──▶ book        (IDF-weighted, gated)
  │
  └──same section─────▶ book        (fallback only)
```

`RelatedBook` carries the reason, not just the target: `sharedThemes` (rarest first),
`sameAuthor`, `sameSection`, `score`. A pair with no reason is a bug, not a
low-scoring relation.

**Locale:** the relation is a property of the book, not of the page. It is computed
once from the RU corpus and reused by the EN page, which only localises titles and
labels. Two locales that ranked neighbours differently would be two different
libraries.

## 4. Files and ownership

| Axis | Files |
|---|---|
| **A. Lexicon** | `src/lib/library-themes.ts` (new) |
| **B. Relation engine** | `src/lib/library-related.ts` (new) |
| **C. Loader** | `src/lib/library.ts` (add `loadRelatedIndex`) |
| **D. Surface** | `src/pages/library/[slug].astro`, `src/pages/en/library/[slug].astro` — reuse `RelatedBoard.astro` unchanged |
| **E. Gates** | `tests/lib/library-themes.test.ts`, `tests/lib/library-related.test.ts`, `tests/built/library.test.ts` |
| **F. Docs** | this file, `docs/prd-library-section.md`, `CLAUDE.md` |

`RelatedBoard.astro` is **not** edited: it is the shape the owner's programme page uses
(`talk-note__related-board`) and it already takes `{label, items[{href,title,brief}]}`.

## 5. Tuning constants (measured, then pinned)

- `RELATED_K = 3` — theme neighbours a book nominates before symmetrisation. The
  symmetric union then grows it: on the real shelf the theme column is median 4,
  max 10, and a whole block is 3–11 links (median 5).
- `MIN_SHARED_THEMES = 2` — the ordinary bar. One shared theme is usually a word
  two blurbs happen to use.
- `RARE_THEME_SHARE = 0.15` — the exception: a single shared theme qualifies only
  if it sits on ≤15 % of the shelf. This is what separates `strategy` (11 %) from
  `decision` (25 %): «Good Strategy Bad Strategy» ↔ «Competitive Strategy» is a
  relation, «Nudge» ↔ «Цель-3» is not.
- `RELATED_MIN = 3` — a block with one link is not a neighbourhood.
- Score: `shared + cosine + 0.5·sameSection`. Shared count first, so a two-theme
  pair always outranks a thin book's one rare theme; cosine (IDF-weighted) breaks
  the tie by rarity; the section orders inside one count and never creates a
  relation alone.
- `RELATED_RENDER_MAX = 6` — display budget for the theme column. The engine's
  lists stay complete and symmetric; the board prints the top six.

## 7. Known limitation (accepted, not hidden)

The lexicon reads what a blurb *mentions*, not what a book is *about*. A book
whose blurb is a list of topics collects more themes than a narrow one, so it
also collects more neighbours: «Кибернетика» reaches «Rework» and «Путь джедая»
through `product` + `psychology`. The relation is stated honestly on the card —
«общие темы: продукт, психология и мотивация» — so a reader can see the claim is
thin, and the alternative (a three-theme minimum) left 90 of 154 books with no
content links at all, which is worse.

Two measurement passes already removed the worst of it: `thinking` was split into
`thinking` + `decision` when it sat on 40 % of the shelf, and `communication`
dropped «обратная связь» (cybernetics' loop) and bare «разговор» (ordinary prose
in a 50-word blurb) once they put «Кибернетику» next to «Радикальную прямоту».
Further tuning is lexicon work with the same gates: edit an alternation, re-read
the pinned distribution, re-measure.

## 8. Invariants (what the tests hold)

1. Every one of the 154 books has ≥3 related books; no empty block.
2. **Author and theme buckets are symmetric**: A lists B exactly when B lists A,
   with the same score. The section bucket is a positional gap-filler («рядом на
   полке» — true from either side, printed once), so it is not symmetrised, and
   the tests scope the symmetry claim to the two relation buckets.
3. Every theme pair carries a reason: ≥2 shared themes, or one theme on ≤15 % of
   the shelf. A pair with no reason is a bug.
4. No hub: no book is the neighbour of more than a quarter of the shelf
   (measured max: 12 of 154). Total: 100 author links, 614 theme links, 36
   section fills — 357 distinct pairs across 154 books.
5. No theme sits on more than ~30 % of the shelf (measured max: `psychology`,
   43 of 154 = 28 %); no theme matcher fires on fewer than 2 books; no book is
   left without a theme.
6. Deterministic: two builds from the same notes order identically.
7. Locale parity: every slug the relation names exists in `library-en` too, so the
   EN page prints the same neighbourhood with EN titles.
8. Built output: the block exists with ≥3 links, every href resolves in `dist/`,
   and never leaves its locale.

