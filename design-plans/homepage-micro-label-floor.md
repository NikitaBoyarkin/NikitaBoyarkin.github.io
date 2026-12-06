# The homepage's three micro-labels sit on the documented 0.72rem floor

Written against: 0518849

## Evidence chain

- Surface: `/` and `/en/` — the hire bar (`HomeNewTab.astro`), the sections-map heading (`HomeRpgMap.astro`) and the type badge of each search result in the top bar (`HeaderNewTab.astro`).
- Problem: three uppercase micro-labels ship at `0.6875rem` (11px), half a pixel under the smallest size the design system allows. They are the smallest text on the page and the only labels still below the floor.
- Design evidence:
  - `DESIGN.md:371` — "Micro-label floor is `0.72rem` (≈11.5px). Badge and compact-label styles (`.strip-badge`, `.star-compact .star-label`) sat at 0.66–0.68rem (10.5–10.9px), below any legible floor."
  - The floor in implementation: `.search-result-type` (`global.css:2966-2971`) — the same role (uppercase, 600, tracked, muted) in the drawer's search — at `0.72rem`. Six further rules in `global.css` also sit exactly on `0.72rem`.
  - The three offenders, all identical in construction (uppercase, 600, `letter-spacing: 0.06em`): `.nt-hire-eyebrow` (`HomeNewTab.astro:268`), `.rpg-heading` (`HomeRpgMap.astro:349`), `.nt-result-type` (`HeaderNewTab.astro:372`).
  - Built proof: `dist/_astro/*.css` ships `nt-result-type{…font-size:.6875rem…}`, `rpg-heading[data-astro-cid-6vhgpb26]{…font-size:.6875rem…}` and `nt-hire-eyebrow[data-astro-cid-mxpjtqxy]{…font-size:.6875rem…}`.
- Owner: the three component styles above; there is no shared micro-label class to inherit from today, so the value is declared three times.
- Scope and affected surfaces: the homepage only. `.rpg-heading` is the `<h2>«Разделы»` node of the sections map (`HomeRpgMap.astro:167`); `.nt-hire-eyebrow` is the «Найм»/«Hiring» word of the hire bar and is hidden in the board's graph state (`HomeRpgMap.astro:838-842`), so it is visible only in the default buttons state; `.nt-result-type` renders inside each search dropdown row.
- Uncertainty: low. The same value also appears once outside this surface (`.ps-kind`, `ProofStrip.astro:186`, on project pages) — evidence that `0.6875rem` predates the floor rather than being a deliberate compact scale for the homepage. That fourth instance is out of scope here; the plan's scope note records it so it is not silently "fixed" or "preserved" by accident.

## Design decision

Raise the three declarations to `0.72rem`, the documented floor and the value the same role already takes elsewhere. Nothing else about the labels changes: they keep their weight, tracking, case and colour, so the homepage's hierarchy is unchanged and only the legibility floor moves. A shared `.micro-label` class is deliberately **not** introduced: three declarations in three components are not a repeated *pattern with behaviour* — they are three independent labels that happen to share a size the system already names. Consolidating them would be a refactor with no visual outcome, and `global.css` already carries the value as a literal in six places.

## Reuse

- Value: `0.72rem` from `DESIGN.md:371`, shipped in `global.css:2966-2971` (`.search-result-type`) and in nine further `global.css` rules (`1956, 2996, 3053, 3312, 3483, 3918, 3963, 4029, 4066`).
- Components: `HomeNewTab.astro`, `HomeRpgMap.astro`, `HeaderNewTab.astro` — each edits its own rule in place.

No new primitive required, and none should be created from this (see Design decision).

## Changes

1. `src/components/HomeNewTab.astro:268` (`.nt-hire-eyebrow`)
   - Change: `font-size: 0.6875rem` → `font-size: 0.72rem`.
   - Preserve: `flex: none`, `margin-inline-end: auto`, `font-weight: 600`, `letter-spacing: 0.06em`, `text-transform: uppercase`, `color: var(--text-accent)`.
   - Verify: «Найм» / «Hiring» grows ~0.5px and the bar's height does not change — `.nt-hire` is pinned to `block-size: 2.75rem` (`HomeNewTab.astro:236-241`), so the taller line box cannot grow the row.

2. `src/components/HomeRpgMap.astro:349` (`.rpg-heading`)
   - Change: `font-size: 0.6875rem` → `font-size: 0.72rem`.
   - Preserve: `margin: 0`, `font-weight: 600`, `letter-spacing: 0.06em`, `text-transform: uppercase`, `color: var(--text-muted)`.
   - Verify: the `<h2>«Разделы»</h2>` still sits on one line beside the «Граф / Кнопки» switch at 390px and 1440px (the switch keeps `margin-inline-start: auto`).

3. `src/components/HeaderNewTab.astro:372` (`.nt-result-type`)
   - Change: `font-size: 0.6875rem` → `font-size: 0.72rem`.
   - Preserve: `font-weight: 600`, `letter-spacing: 0.06em`, `text-transform: uppercase`, `color: var(--text-muted)`, `align-self: center`; the row's `grid-template-columns: auto 1fr` (`HeaderNewTab.astro:357-359`) keeps the badge on its own column.
   - Verify: a two-line result row still aligns the badge to the first line, and the longest RU badge («Библиотека») does not widen the column into the title at 390px.

## Scope

- Inherit: `/` and `/en/` only, in all three themes; the values are theme-invariant, so no theme block needs a matching edit.
- Verify: the graph state of the sections map hides `.nt-hire-eyebrow` (`HomeRpgMap.astro:838-842`) — confirm it still hides after the change; confirm the hire bar's `[data-pixel-burst]` focus ring (`[data-pixel-burst]:focus-visible::after`, `global.css:4344`) still wraps the taller text.
- Exclude: `.ps-kind` in `ProofStrip.astro:186` (project pages, outside the audited surface) and every already-compliant `0.72rem` rule in `global.css`. If the owner wants the site-wide sweep, it is a one-line follow-up on that file, not part of this change.

## Validation

- Product: a reader on a phone can read the hire bar's eyebrow, the sections-map heading and the result type badges without pinching.
- Interface: `/` and `/en/` at 320px, 390px, 768px and 1440px; buttons state and graph state of the map; the search dropdown open with a query that returns six rows.
- System: confirm no new class, token or component was added and that no `0.6875rem` remains on these three selectors.
- Repository: `bun run check` → 0 errors; `bun run build`, then `grep -o 'nt-result-type{[^}]*}\|rpg-heading\[[^]]*\]{[^}]*}\|nt-hire-eyebrow\[[^]]*\]{[^}]*}' dist/_astro/*.css` → all three read `font-size:.72rem`; `grep -rn '0.6875rem' src/components/{HomeNewTab,HomeRpgMap,HeaderNewTab}.astro` → no output.

## Stop conditions

- Stop if a fourth consumer of these selectors appears (grep each class name before editing; today `.rpg-heading` and `.nt-hire-eyebrow` are used once each, and `.nt-result-type` is set in `lib/header-newtab.ts:183` only).
- Stop if the taller `.nt-result-type` reflows the dropdown row badly at 390px — that would mean the row's grid, not the size, is the item to discuss.

## Design documentation

- None required: `DESIGN.md:371` already states the floor and this plan only brings three declarations onto it. If the owner later adopts a site-wide sweep of the remaining `0.6875rem` instance, record that as the floor's second application in the same bullet.
