# The drawer's current-page row takes the accent active-nav treatment

Written against: 0518849

## Evidence chain

- Surface: the site drawer, `#site-nav` → `nav ul.links` in `src/styles/global.css`. Rendered by `src/layouts/Base.astro` on every route, RU and EN. Since the nav became a drawer at every width (the `--rail-total` rail token now has no consumer), this list is the site's primary navigation on all pages.
- Problem: the row for the page you are on and a row you are merely hovering render identically — same `--background-secondary` fill, same `--text-normal` ink. The reader can only tell where they are by leaving the page. The top bar's copy of the same state is deliberately different: coral ink plus a 2px underline.
- Design evidence:
  - `DESIGN.md:130` — "The accent is semantic, not decorative: use it for links, active nav, focus rings, borders, and primary actions."
  - `docs/prd-palette-60-30-10.md:140` — the accepted palette PRD lists the accent's only applications: "ссылкам, active nav, focus, border-active, button, accent-bar, badge-pill".
  - Exemplar: `src/layouts/Base.astro:1159-1172` — `.nav-inline a[aria-current='page']` = `color: var(--text-accent)` + `text-decoration: underline`, 2px, offset 4px, with the in-line rule "Underline as well, so the state is not carried by hue alone" and the claim "Same contract as the drawer's rows". That claim is false today; this plan makes it true.
  - Built proof of the defect: `dist/_astro/Base.hXhjTypz.css` ships `nav ul.links a[aria-current=page]{background-color:var(--background-secondary);color:var(--text-normal)}`, and `dist/index.html` emits the row as `class="active" aria-current="page"`.
- Owner: `src/styles/global.css:966-970` (one rule shared by `a:hover` and `a[aria-current="page"]`).
- Scope and affected surfaces: every drawer row on every route in both locales and all three themes. No theme block re-declares `nav ul.links a` (verified by grep), so one rule change reaches all of them. The icon already follows `currentColor` (`global.css:947-955`), so it flips with the ink and needs no second rule.
- Uncertainty: none for the ink colour. The underline is the exemplar's second, non-hue signal; it is included so the current state survives a hue-blind reader, exactly as `.nav-inline` documents. If the owner wants ink only, dropping the three `text-decoration-*` lines still satisfies the documented accent rule.

## Design decision

Split the shared hover/current rule so the current row takes the documented active-nav treatment instead of the hover treatment. The accent stays ink on an existing surface fill, so it does not become a content-block fill and the ≤15% accent budget is untouched. Reuse the bar's exact values rather than inventing a drawer-specific marker, because the bar's rule already exists and already claims parity with this list.

## Reuse

- `.nav-inline a[aria-current='page']` (`src/layouts/Base.astro:1159-1172`) — accent ink, 2px underline, 4px offset.
- Tokens: `--text-accent` (global.css: Colors block), `--background-secondary` (already used by the rule).
- Exemplar: the top bar's current link, visible at ≥1200px while the drawer is open on the same page.

No new primitive required: the current-page treatment already exists in the same file tree and is reached by the same `aria-current="page"` contract (`Base.astro` sets both `class="active"` and `aria-current` on the row).

## Changes

1. `src/styles/global.css:966-970`
   - Change: replace the single shared rule with two:
     - `nav ul.links a:hover { background-color: var(--background-secondary); color: var(--text-normal); }`
     - `nav ul.links a[aria-current="page"] { background-color: var(--background-secondary); color: var(--text-accent); text-decoration: underline; text-decoration-thickness: 2px; text-underline-offset: 4px; }`
   - Preserve: the muted default ink at `global.css:957-964`, `padding`, `border-radius`, the colour/background transition list, and the `.link-icon` opacity rules at `global.css:947-955` (they must keep matching both states).
   - Verify: on `/projects/`, the «Проекты» row is coral and underlined while a hovered neighbour stays cream on the same fill; in the light and cyberpunk themes the same pair holds (`--text-accent` is `#a8331a` / `#ff8569` there).

## Scope

- Inherit: every `#nav-links` row in `Base.astro` (drawer at all widths, both locales). The no-JS fallback list uses `.nav-noscript` (`global.css:4240-4255`), a separate selector, and is not reached by this change.
- Verify: `#inner-toc li a.active` (`global.css:2328`) is a separate in-page widget and must render unchanged; `.nav-inline` in the top bar must render unchanged; the `.site-tab.is-active` fill in `SiteTabs.astro:277-280` is a tab strip, not a nav row, and stays as is.
- Exclude: the hover rule's fill, the strip, the in-page TOC, and any new accent fill on a row.

## Validation

- Product: with the drawer open, a reader can see which section they are in without moving the pointer and without comparing to a hover.
- Interface: open the drawer on `/`, `/projects/`, `/hire/`, `/about/`, `/en/library/`, `/graph/` in all three themes; check that exactly one row is accented, that a hovered non-current row is still neutral, and that keyboard focus is unaffected.
- System: the change reuses the bar's treatment and adds no new token, class or component.
- Repository: `bun test tests/built` → green (nothing asserts this colour today; `tests/built/homepage-gate.test.ts` covers the row set, not its ink); `bun run check` → 0 errors; `bun run build`, then `grep -o 'nav ul.links a\[aria-current=page\]{[^}]*}' dist/_astro/Base.*.css` → the block contains `color:var(--text-accent)`.

## Stop conditions

- Stop if `nav ul.links a[aria-current="page"]` turns out to be shared with a surface other than the drawer's section list (grep `nav ul.links` before editing; today the only consumers are `global.css:927-970` and the mobile-open toggle at `global.css:2436-2444`).
- Stop if the owner prefers a different active-nav marker (left accent bar, dot); that is a new primitive and needs its own decision, not this split.

## Design documentation

- After acceptance and validation: record in `DESIGN.md` → Components, under the navigation/rail entry, that the drawer's current row uses the accent ink plus the 2px underline, and correct the stale Layout sentence that still describes a fixed ≥1100px rail.
