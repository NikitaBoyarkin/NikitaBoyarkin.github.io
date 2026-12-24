# The language menu stops hanging off the left edge of the drawer

Written against: bdc5a30

## Evidence chain

- Surface: the language picker in the off-canvas drawer `#site-nav` → `.nav-tools`, rendered by `src/layouts/Base.astro:846-851` via `src/components/LangSwitch.astro:59-118`. Present on every locale route (`/`, `/en/`, `/fr/`) where `Object.keys(altMap).length > 1`.
- Problem: opening the language popup clips roughly 82px of its left side beyond the viewport and drawer edge. The `RU` / `EN` / `FR` code column and the left part of the language names are unreachable — negative horizontal scroll cannot bring them back. Deterministic at every viewport width, because the drawer is always `min(320px, 86vw)` anchored to the left edge.
- Design evidence:
  - `DESIGN.md:842-843` — drawer is `min(320px, 86vw)`, fixed, `inset-inline-start: 0`.
  - `DESIGN.md:849-850` — "**Search dropdown** — anchors to the left edge of its toggle and opens rightward; inside the drawer it fits the drawer width instead of overhanging." The same drawer-fit rule governs popups in this rail.
  - `src/styles/global.css:2853-2879` — `.theme-menu` is a shared popup skin: `position: absolute; inset-inline-end: 0; min-inline-size: 11rem`, designed to hang from `.theme-menu-root` (`position: relative`).
  - `src/styles/global.css:3300-3307` — exemplar left-edge anchor for the drawer's other popup: `left: 0` on `.search-panel`, with the inline reason that a right-anchored panel in a 200–320px rail was clipped.
  - `src/components/LangSwitch.astro:7-10` and `166-167` — the language menu deliberately reuses `.theme-menu` / `.theme-menu-item` so both pickers share one popup skin, but places it inside `.lang-picker` (`position: relative`, `LangSwitch.astro:121-126`), the first control in `.nav-tools`.
- Geometry (computed from source, default root font 16px): `#site-nav` padding `var(--space-5)` = 20px (`global.css:311, 940`), content width 320 − 40 = 280px; `.nav-tools` gap `var(--space-3)` = 12px (`Base.astro:1336-1341`); `.lang-picker` starts at x=20px and is ~74px wide (16px globe + 4.8px gap + ~15px code + 4.8px gap + 14px chevron + 17.6px padding + 2px border). With `inset-inline-end: 0`, the 176px (`11rem`) menu right edge is at x≈94px and its left edge at x≈−82px. `#site-nav` has `overflow-y: auto` (`global.css:942`), so horizontal overflow is clipped inside the drawer as well.
- Owner: `src/components/LangSwitch.astro:120-189` (`.lang-picker` containing block and picker-scoped styles) owns the anchor; `src/styles/global.css:2858-2879` owns the shared `.theme-menu` skin.
- Scope and affected surfaces: only the language popup on all locale routes and all three themes (dark / light / cyberpunk). The theme picker in `Base.astro:737` keeps its own `.theme-menu-root` anchor and is untouched.
- Uncertainty: none for the direction and magnitude of the clip. Visual confirmation at 320px is still part of validation.

## Design decision

Anchor the language popup to its picker's inline-start (left) edge and let it open rightward, instead of inheriting `.theme-menu`'s default inline-end anchor. `.lang-picker` sits at the left edge of the drawer, so a right-edge anchor necessarily pushes an `11rem` panel past x=0; a left-edge anchor places it at x=20→196px, inside the 280px drawer content width, with no change to the popup's surface, items, check mark, or typography. This is the same correction the drawer's search dropdown already applies.

## Reuse

- `.theme-menu` / `.theme-menu-item` in `src/styles/global.css:2862-2924` — shared popup skin, kept intact.
- `.lang-picker` in `src/components/LangSwitch.astro:121-126` — already `position: relative`; no new containing block.
- Exemplar: `.search-panel` in `src/styles/global.css:3300-3307` — left-edge anchor, opens rightward inside the drawer.

No new primitive required: the existing shared popup skin expresses everything except the anchor side, and the override is local to the one picker whose containing block sits at the drawer edge. Do not change `.theme-menu` globally — the theme picker's `Base.astro:737` `.theme-menu-root` depends on its right-edge anchor.

## Changes

1. `src/components/LangSwitch.astro:166-174` (inside the component's scoped `<style>`, immediately before `.lang-menu-code`)
   - Change: add one scoped rule overriding only the anchor side:
     ```css
     .theme-menu {
       inset-inline-start: 0;
       inset-inline-end: auto;
     }
     ```
     Astro's component scope attribute gives this rule higher specificity than the global `.theme-menu` (`global.css:2862-2865`), while the `.theme-menu` element in `LangSwitch.astro:75` carries that scope attribute.
   - Preserve: `.lang-picker` `position: relative`, `.theme-menu` `position: absolute`, `inset-block-start: calc(100% + var(--space-2))`, `min-inline-size: 11rem`, `z-index: var(--z-panel)`, background/border/radius/shadow, `.theme-menu-item` hover/checked states, the `.lang-menu-code` styling, the `hidden` attribute toggle, and the toggle/menu keyboard script.
   - Verify: with the drawer open and the language menu expanded at 320px viewport width, the full `RU` / `EN` / `FR` code column and all three language names are visible inside the drawer, with ~84px of slack before its right edge; the menu opens downward from the toggle without covering it.

## Scope

- Inherit: all pages with `LangSwitch` (`Base.astro:848-850`) across RU / EN / FR and all three themes; the `.lang-switch-noscript` fallback is unchanged.
- Verify: the theme picker (`Base.astro:737-780`) still opens right-anchored from its round button in the top bar and is not affected by the scoped override; the search dropdown still opens rightward from its left edge.
- Exclude: the size/shape mismatch between `.lang-toggle` (44×44 `--radius-md`), `.nav-help` (44×44 `--radius-md`) and `.search-toggle` (32px circle) in `.nav-tools`, the copy and accessible names in `LangSwitch.astro:25-56`, and `DESIGN.md`'s outdated RU/EN-only frontmatter description. None of these is the clipping defect.

## Validation

- Product: on a 320px phone, open the drawer, tap the `RU` language button, and read/choose `English` or `Français` without horizontal scrolling or clipped labels.
- Interface: open the language menu at 320px (drawer = 86vw = 275px, content = 235px), 390px, and 1440px (drawer = 320px); check RU, EN and FR copy, all three themes, `aria-expanded` / `hidden` states, Escape and arrow-key navigation, and the `<noscript>` link row.
- System: confirm the override is scoped to `LangSwitch.astro` only — `grep -c 'inset-inline-end: auto' src/components/LangSwitch.astro` → 1 and `src/styles/global.css:2865` still reads `inset-inline-end: 0`.
- Repository: `bun run check && bun run build` → 0 errors; in the built CSS, the scoped language-menu rule sits next to `lang-menu-code` with the same scope id — Lightning CSS collapses the two longhands into the shorthand `inset-inline:0 auto`, so check `rg -o '\.theme-menu\[data-astro-cid-[a-z0-9]+\]\{inset-inline:0 auto\}' dist/_astro/*.css` → ≥1 match, and confirm global `.theme-menu` still has `inset-inline-end:0`.

## Stop conditions

- Stop if the scoped `.theme-menu` rule in `LangSwitch.astro` loses to `global.css` in the built stylesheet (check specificity in `dist/_astro/*.css`); use `.lang-picker .theme-menu` before widening the change to `global.css`.
- Stop if the menu's intrinsic width ever exceeds the drawer content width (e.g. a fourth locale with a long name is added): then the anchor fix alone is insufficient and the popup width needs its own decision.

## Design documentation

- None required: `DESIGN.md:849-850` already states the drawer-fit rule for popups, and this plan makes the language popup obey the same left-edge anchor as the search dropdown. If the owner later wants a single documented rule covering all drawer popups, that is a separate documentation decision.
