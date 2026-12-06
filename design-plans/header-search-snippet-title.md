# The homepage search dropdown's snippet stops hiding half its text

Written against: 0518849

## Evidence chain

- Surface: `/` and `/en/` — the results list inside the top bar's search, `#nt-results`. Built by `src/lib/header-newtab.ts` and styled by `src/components/HeaderNewTab.astro`; the island is mounted by `src/layouts/Base.astro` (`isHome && <HeaderNewTab lang={lang} />`).
- Problem: each result's description is clamped to one line and no `title` is set on it, so everything after the first line is unreachable — not on hover, not on focus, not through the accessibility tree. The identical row in the drawer clamps to two lines and sets `title` for exactly this reason.
- Design evidence:
  - `DESIGN.md:368` — "search snippets keep a two-line clamp with `title`, so the full text stays reachable."
  - Exemplar: `src/components/SearchBox.astro:473-478` — `d.className = "search-result-desc"; d.title = r.desc;` with the in-line reason "The CSS clamps this to two lines; without a title the cut text is unreachable without opening the result."
  - Owner of the exemplar's clamp: `src/styles/global.css:2979-2988` (`.search-result-desc`, `-webkit-line-clamp: 2`).
  - Built proof of the defect: `dist/_astro/Base.hXhjTypz.css` ships `nt-result-desc{…-webkit-line-clamp:1;…}` and `dist/index.html` / `dist/en/index.html` both mount the island (`data-nth`). `src/lib/header-newtab.ts:191-196` creates the span and appends the highlighted text only — no `title`.
- Owner: `src/components/HeaderNewTab.astro:386-394` (`.nt-result-desc`) and `src/lib/header-newtab.ts:191-196` (row builder).
- Scope and affected surfaces: only the homepage bar's dropdown, both locales. `/search/` and `SearchBox` are unaffected: `/search/` does not clamp at all (`srch-desc`, `SearchPage.astro:518-522`), so its text is already reachable.
- Uncertainty: none for the `title`. One reviewer question is pre-answered below: the snippet's font size (`0.8125rem`) is not part of this change.

## Design decision

Give the homepage snippet the documented snippet treatment: clamp it to two lines and set `title` to the full description text. This is not a redesign of the row — the row's grid, badge, size and clamp behaviour stay as they are except for the line count, which is the value the documentation names. Setting `title` on the plain-text description (not on the highlighted HTML) keeps the tooltip readable and keeps `markedFragment`'s `<mark>` output out of an attribute.

## Reuse

- `src/components/SearchBox.astro:478` — the one line that establishes the contract: `d.title = r.desc;`.
- `src/styles/global.css:2979-2988` — the documented two-line clamp recipe.
- Structure: the existing `.nt-result` row (grid `auto 1fr`, `grid-column: 2` for the snippet) is kept; nothing is re-parented.

No new primitive required, and no shared component is extracted: the two rows differ in density by design (a 6-row dropdown inside a 65px bar vs a drawer panel), and this plan aligns the one property that loses content, not the whole row.

## Changes

1. `src/lib/header-newtab.ts:191-196`
   - Change: inside the existing `if (r.desc) { … }` block, set the full text as the tooltip before appending the highlighted content: `desc.title = r.desc;` (byte-identical to `SearchBox.astro:478`).
   - Preserve: `desc.className = 'nt-result-desc'`, the `markedFragment(r.desc, tokens)` append, the `a.append(desc)` order, and the `role="option"` / `aria-selected` attributes on the `<li>`.
   - Verify: hovering a truncated row shows the complete description as a native tooltip; a row whose text fits is visually unchanged.

2. `src/components/HeaderNewTab.astro:386-394`
   - Change: `-webkit-line-clamp: 1` → `-webkit-line-clamp: 2`.
   - Preserve: `grid-column: 2`, `font-size: 0.8125rem`, `line-height: 1.4`, `color: var(--text-muted)`, `display: -webkit-box`, `-webkit-box-orient: vertical`, `overflow: hidden`.
   - Verify: a long description takes two lines and then ellipsizes; the dropdown's `max-block-size: min(60vh, 28rem)` and its internal scroll still hold with six rows.

## Scope

- Inherit: both homepages, RU and EN, at the dropdown's open state; the rows are built client-side, so the change reaches every result the island renders, including the highlighted `<mark>` fragments.
- Verify: the dropdown's other states — empty state (`nt-result-empty`), the «Все результаты» handoff row (`nt-result-all`), keyboard navigation through `aria-activedescendant`, and the `data-open` collapse on Escape — must behave exactly as before.
- Exclude: the snippet's font size. `0.8125rem` inside the 65px bar is a deliberate compact treatment, and this finding is about reachability, not the type scale; raising it to `var(--text-body)` would be a separate decision. Also excluded: `SearchBox.astro` and `global.css` `.search-result-*` (already correct), and `/search/` (`srch-desc` never clamps).

## Validation

- Product: a reader searches «воронка» from the homepage bar and can read the second half of every description without leaving the bar.
- Interface: open the search at 1440px and at 390px (where the dropdown spans the bar), with a one-word query and a query that returns six rows; check RU and EN copy; check the tooltip on hover and that nothing moves on a row whose text fits.
- System: confirm `title` is set from `r.desc` (plain text) and not from highlighted markup, and that no second clamp recipe was introduced.
- Repository: `bun run check` → 0 errors; `bun run build`, then `grep -o 'nt-result-desc{[^}]*}' dist/_astro/*.css` → `-webkit-line-clamp:2`; `grep -c 'desc.title' src/lib/header-newtab.ts` → 1.

## Stop conditions

- Stop if `r.desc` can carry HTML in some index entries — then `title` must be set from a stripped copy, and the plan needs that extra step rather than a raw assignment.
- Stop if the two-line clamp pushes the bar's dropdown past its 28rem cap in a way that hides the «Все результаты» row at 390px; that would make the cap, not the clamp, the change to discuss.

## Design documentation

- None required: `DESIGN.md:368` already states the rule and this plan makes the last clamping surface obey it. If the owner later wants the homepage row to consume `.search-result-*` outright, that is a separate consolidation decision.
