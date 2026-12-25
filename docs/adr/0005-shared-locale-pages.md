# ADR 0005 — Shared locale page bodies

Date: 2026-12-25 · Status: accepted

## Context

The three-locale rollout (ADR 0004) duplicated each Astro route three times
under `src/pages/`, `src/pages/en/` and `src/pages/fr/`. 64 route triplets exist;
the closest pairs are 72–91% identical. Drift already happened: the EN/FR
glossary indexes lost two `.term-blurb` / `.level-name` style rules that RU kept,
and JSON-LD `Person` nodes disagreed on `@id` across locales.

## Decision

For a triplet whose markup is identical apart from copy and locale props, move
the body into one `src/components/pages/<Name>Page.astro` component taking
`lang: Locale`, with all copy in one typed `pick(lang, { ru, en, fr })` table
and `alternates` derived from `withBase`. Each locale route becomes a 4-line
wrapper delegating to that component.

Consolidated first: `/graph/`, `/contact/`, `/glossary/` (9 routes → 3 shared
components). The remaining 61 triplets are handled incrementally when they are
next touched, highest similarity first; a big-bang rewrite was rejected because
it would mix behavior changes with copy moves and defeat `make check`'s
source-bound tests.

## Consequences

- One CSS scope instead of three; a style fix cannot land in one locale only.
- `tests/lib/body-type-scale.test.ts` and `tests/lib/rpg-graph.test.ts` bind the
  shared component (not the thin wrappers), so the guards still fail if the
  mechanism disappears.
- `tests/built/locale-parity.test.ts` and `bun run verify:lang-switch` keep
  enforcing full RU/EN/FR route parity on the built output.
