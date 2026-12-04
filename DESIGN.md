---
version: alpha
name: Personal Projects Portfolio
description: Bilingual (RU/EN) portfolio for a product/data analyst — Obsidian-inspired deep-indigo theme with light and cyberpunk modes, a single coral accent, and a kanban project board.
colors:
  background-primary: "#1400c3"
  background-secondary: "#16009f"
  background-tertiary: "#120093"
  text-normal: "#f8f2da"
  text-muted: "#b3b3ba"
  text-accent: "#ff8569"
  text-accent-hover: "#ffa68a"
  text-accent-figure: "#fe4e02"
  button-bg: "#171717"
  button-bg-hover: "#2e2e2e"
  button-ink: "#f8f2da"
  interactive-normal: "#120093"
  interactive-hover: "#0d0068"
  border-color: "#8076d7"
  border-active: "#ff8569"
  code-background: "#120093"
  blockquote-border: "#8076d7"
  table-border: "#8076d7"
  table-header-background: "#120093"
  surface-secondary: "#120093"
  card-background: "#0d0068"
  shadow-color: "rgba(0, 0, 0, 0.4)"
  text-accent-dataviz: "#4ecdc4"
typography:
  sans:
    fontFamily: Rubik
    fontSize: 18px
    lineHeight: 1.5
  display:
    fontFamily: Cormorant / Georgia / Times New Roman / Literata / Noto Serif / PT Serif
  mono:
    fontFamily: SF Mono
rounded:
  sm: 6px
  md: 8px
  lg: 12px
  xl: 16px
  full: 9999px
spacing:
  1: 0.25rem
  2: 0.5rem
  3: 0.75rem
  4: 1rem
  5: 1.25rem
  6: 1.5rem
  8: 2rem
  10: 2.5rem
  12: 3rem
  16: 4rem
  20: 5rem
components:
  button:
    backgroundColor: "{colors.button-bg}"
    textColor: "{colors.button-ink}"
    rounded: "{rounded.md}"
---

## Overview

A bilingual (RU/EN) personal portfolio for a product/data analyst, built with Astro and deployed to GitHub Pages. The design language is Obsidian-inspired: a deep-indigo default theme with stepped surface roles, a single coral accent reserved for interactive semantics, and two alternate themes (light, cyberpunk) that re-map the same tokens. Projects are presented as a kanban board; content is card-based with sticky-note styling.

## Redesign Pilot (2026-09)

Goal: shift the homepage from a "dashboard-by-numbers" stack to an editorial + bento experience that communicates product-analyst identity in the first 10 seconds.

### Decisions

- **Audience:** hiring managers in product analytics.
- **Positioning:** "experienced analyst with product taste and technical depth".
- **Style direction:** editorial + bento, dataviz-first.
- **Scope:** Hero + navigation + design tokens (Phase 1); homepage restructure into editorial top + bento bottom (Phase 2).
- **Theme:** system preference by default, manual toggle in nav, `prefers-reduced-motion` respected.
- **Typography:** keep self-hosted Inter for UI/body; add a system serif/display stack (`--font-display`) for the hero name and major headings.
- **Hero:** two-column editorial layout — identity + pitch + metrics + CTAs on the left, animated dataviz panel on the right (floating metric cards over a mesh-gradient backdrop).
- **Navigation:** a left rail (≥1100px) carrying name/logo, the primary links (Projects, About, Value, Writing), language switch, search, contact CTA and theme toggle; below 1100px the same panel becomes an off-canvas drawer opened from a sticky top bar that holds the brand and the ☰/✕ trigger. Start/Graph/Games removed from the main nav but remain reachable via direct URLs and internal links.
- **Palette:** the coral accent and the dataviz teal carry over from the teal base; the dominant surface moved to signal blue (`#1400c3`, 2026-10) — see "Color Roles". Add a second `--text-accent-dataviz` token for graph/metric highlights so dataviz reads as information, not as a CTA.
- **Homepage structure:** editorial top after hero (featured project spotlight) and a bento grid bottom (career snapshot, stack, library).

### Files touched

- `src/styles/global.css` — new tokens, editorial hero + bento + featured-card styles, flatter nav.
- `src/layouts/Base.astro` — simplified navigation links and labels.
- `src/pages/index.astro` — new Russian hero + editorial/bento layout.
- `src/pages/en/index.astro` — new English hero + editorial/bento layout.
- `DESIGN.md` — this section.

### Phase 2 (completed)

- Replaced the long `home-stack` dashboard and its audience-toggle bar with a focused editorial top + bento bottom on both language homepages.
- Featured project spotlight surfaces `posthog.md` as the lead case (full loop: metric → hypothesis → experiment → decision).
- CapabilitiesGrid was removed (ADR-0001); the capabilities signal now lives in the featured project spotlight, the bento stack chips, and the `/projects/` board.
- Bento grid cells (three, as shipped): `CareerSnapshot` (full width), `Stack`, `ReadingBlock`.
- Removed from the homepage: the audience-toggle bar, the 3-column homepage kanban, and the A/B case-study block. Those components were deleted (PRD v6 / the case-study refactor) — no route renders them and they are reachable at no URL.
- Still reachable via direct URLs (dropped from nav, not from the build): `/graph`, and the static arcade assets under `public/games/`.
- **Known debt — unused components (resolved).** On disk but imported by nothing: `Manifesto`, `TopicMap`, `ProjectTimeline`, `CollaborationFormats` (~487 lines). Deleted in commit `90630fa` — task P3-2 in `docs/prd-v8-tasks.md`.
- **Known debt — orphan dependency.** `@paper-design/shaders` has had no consumer since the shader hero background was retired; recorded in `docs/prd-hero-banner-brand-polish.md` «Открытые вопросы» §2. Removal is task P3-3.

### Homepage AJTBD bento (2026-12)

- `/` and `/en/` gained one section: `src/components/HomeBento.astro`, mounted by `HomeNewTab.astro`.
- Order on the page (owner's call, 2026-12-01 — «сначала идёт кнопка Найм, потом бенто карточки»): the «Найм / Выбрать →» bar, then the bento, then the sections map. The bar left the board's `hire` slot for the body; the board keeps a hidden `/hire/` node so the registry assertion in `homepage-gate.test.ts` and the 3D graph still see the destination, and shows it only in the graph state. The GEO proposition strip (`.nt-lede`, 2026-11-29) was removed the same day — its job is now carried by the bento's «Кто я» cell, and the gate's proposition assertion retargeted onto `.home-bento`.
- Framing is AJTBD (`Obsidian/Z-core/AJTBD-анализ - Miro.md`), not a skills wall: one **Big Job** cell (who I am), one **audience** cell (segmentation by the job each reader comes with), four **Core Job** cells written as `Когда → хочу → чтобы` plus a success criterion, and one **skills** cell where the tools are grouped under the job families they serve.
- Layout reuses the existing `.bento-grid.bento-mosaic` recipe (three columns, wide cells spanning two, one column under 640px). No new tokens, no new card system.
- Heading is `<h2>` on purpose: `tests/built/homepage-gate.test.ts` pins the body to a single `<h1>` (the top bar's). Figures come from `METRICS` so they cannot drift from the case pages `tests/lib/metrics.test.ts` binds them to.

### Phase 3 (completed)

- Self-hosted **Cormorant** display serif with full Cyrillic coverage (variable weight 400–700), replacing the generic system stack.
- Updated `--font-display` token and preloaded the active-language subsets in `Base.astro` so the LCP heading renders in the final font early.
- Closed the two open design-plan items (`project-card-title-text-normal.md` and `project-tool-accent-pill.md`) — both were already implemented in commit `29ef020`.

### Phase 6 (completed)

- Added personal-layer pages `whois`, `value`, and `work-with-me` in both RU and EN, with `ProfilePage` JSON-LD, Telegram deep-link CTAs, and quantified proof on `value`.
- Wired the pages into the main nav with short labels (`Кто я` / `Ценность` / `Формат` and `Who I am` / `Value` / `Format`) to keep the bar usable.
- Updated the homepage hero tagline to the Phase 6 wording: `Гипотеза → эксперимент → метрика → рост.` / `Hypothesis → experiment → metric → growth.`
- Cross-links already existed in `about.astro`, `contact.astro`; `Analytics.astro` already fired `whois_viewed`, `value_viewed`, `work_with_me_viewed`; `llms.txt` already listed the pages.

### Next phase

- (none — backlog empty)

## Colors

- The accent is semantic, not decorative: use it for links, active nav, focus rings, borders, and primary actions. Do not introduce a second accent.
- Surfaces step primary → secondary → tertiary for page, card, and nested surfaces (code blocks, table headers, chips). **On the dark theme the step runs downward** — the page is a saturated colour field at L* ≈ 24, so every surface above it is *darker*: page `#1400c3` → secondary `#16009f` → tertiary `#120093` → card `#0d0068`. Stepping the surfaces *lighter*, the conventional direction, drops `--text-muted` under 4.5:1 (3.62:1 on `#3b2cbb`); the light theme keeps the conventional upward step. On dark, the `#8076d7` hairline (3.02:1 on the page, 4.51:1 on a card) is what carries the card edge, because the card fill is only 1.49:1 against the page. Cyberpunk runs that step the conventional way, **upward** from its neutral `#171717` page (`#1e1e22` surface-secondary → `#232327` card → `#2a2a30` tertiary → `#33333b` hover), and its card edge is carried by the `#4a4a57` hairline (2.06:1 on the page) because the fill step is only 1.14:1.
- The button fill is a near-black neutral (`#171717`) with the cream `--button-ink` (`#f8f2da`) on top — light ink on a dark fill (15.97:1). The cyberpunk theme inverts the pair: cream `#f8f2d8` fill under near-black `#171717` ink (15.4:1) since 2026-11-20. `--button-ink` is the ink that sits on the **button fill** only. Unlike the old orange fill it is not constant across the three themes, because the fill is not either.
- `--accent-ink` is the ink that sits on `--text-accent` used as a **fill** — skip link, `::selection`, accent badges, source monograms, the pressed knowledge-graph chip. It is **not** constant: `#1a1a1a` in dark and cyberpunk (7.30:1 on the coral `#ff8569`), `#ffffff` in light (6.66:1 on the sienna `#a8331a`). The dark ink on the light theme's sienna measures **2.61:1** — under both the 4.5:1 text floor and the 3:1 large-text floor — which is why these six surfaces are token-driven rather than hardcoded. `--button-ink` cannot serve here: the button fill (near-black neutral) and the accent fill (coral/sienna) are different colours, so one token for both is impossible.
- The fill was signal blue (`#1400c3`) until 2026-09. It sat at **1.31:1** against the then-teal canvas — a CTA that read as a hole punched in the page. No blue can clear 3:1 *against teal* and carry AA text on top, so the fill became light with dark ink. On 2026-10-18 the fill moved from the orange `#fe4e02` to the neutral `#171717`; the orange then held the banner accent until 2026-10-20, when the cream picture surface replaced it with `BANNER_ACCENT` (`#b8431f`, 4.84:1 — the orange measures 2.96:1 there). The signal blue has since returned to the page itself (2026-10-20, `--background-primary`), where it carries `#f8f2da` at 10.29:1 — but a near-black fill on the indigo page measures **1.55:1**, so the dark-theme button is still defined by its shape and its cream label rather than by fill contrast.
- `text-muted` is for **metadata only** — dates, tags, captions, breadcrumbs, footer, counts. `text-normal` is for **body prose** and headings. The boundary is not "how important it feels": a paragraph of prose is body text even when it sits inside a card, so `.bento-cell-text`, `.featured-card-description`, `.blog-card-excerpt`, `.wwm-block ul`, `#project-content p` and `.post-content p` are all `text-normal`. Measured, this is the difference between 5.54:1 and 10.29:1 in dark (6.54:1 → 15.97:1 in cyberpunk).

## Color Roles — 60-30-10

The palette is formalized against the **60-30-10** rule (`docs/prd-palette-60-30-10.md`): 60% dominant surfaces, 30% secondary neutrals (text + borders), 10% coral accent for interactive semantics. Every token maps to exactly one role; `--code-background` and `--table-header-background` are aliases of the tertiary surface, not separate colors.

| Role | Token | Dark | Light | Cyberpunk |
|---|---|---|---|---|
| **60% Dominant** (surfaces) | `--background-primary` | `#1400c3` | `#f4efca` | `#171717` |
| | `--background-secondary` | `#16009f` | `#ffffff` | `#232327` |
| | `--card-background` | `#0d0068` | `#f8f2da` | `#232327` |
| | `--background-tertiary` | `#120093` | `#f4f4f5` | `#2a2a30` |
| | `--interactive-normal` | `#120093` | `#f4f4f5` | `#2a2a30` |
| | `--interactive-hover` | `#0d0068` | `#e4e4e7` | `#33333b` |
| | `--code-background` | `#120093` | `#f4f4f5` | `#2a2a30` |
| | `--table-header-background` | `#120093` | `#f4f4f5` | `#2a2a30` |
| **30% Secondary** (neutrals) | `--text-normal` | `#f8f2da` | `#18181b` | `#f8f2da` |
| | `--text-muted` | `#b3b3ba` | `#52525b` | `#9a9ab4` |
| | `--border-color` | `#8076d7` | `#e4e4e7` | `#4a4a57` |
| | `--blockquote-border` | `#8076d7` | `#e4e4e7` | `#4a4a57` |
| | `--table-border` | `#8076d7` | `#e4e4e7` | `#4a4a57` |
| | `--surface-secondary` | `#120093` | `#d4d4d8` | `#1e1e22` |
| **10% Accent** (interactive) | `--text-accent` | `#ff8569` | `#a8331a` | `#ff8569` |
| | `--text-accent-hover` | `#ffa68a` | `#8a2a16` | `#ffbe99` |
| | `--button-bg` | `#171717` | `#171717` | `#f8f2d8` |
| | `--button-bg-hover` | `#2e2e2e` | `#2e2e2e` | `#fffdf5` |
| | `--button-ink` | `#f8f2da` | `#f8f2da` | `#171717` |
| | `--accent-ink` | `#1a1a1a` | `#ffffff` | `#1a1a1a` |
| | `--border-active` | `#ff8569` | `#a8331a` | `#ff8569` |
| **Figure ink** (numbers stated as results) | `--text-accent-figure` | `#fe4e02` | `#f24a00` | `#fe4e02` |

Application budget: dominant 55–65% of any screen, secondary 25–35%, accent ≤15%. The accent is reserved for links, active nav, focus rings, `border-active`, accent bars, and badge pills — never as the fill of a content block. The primary button fill is the one element that **leaves** the accent bucket: it takes the neutral `#171717` (cream `#f8f2d8` in cyberpunk), a deliberate move to the achromatic family so the button reads as *action* rather than as the 10% accent. It carries the cream ink at 15.97:1 (near-black ink on the cyberpunk cream, 15.4:1). On the light cream page the near-black fill clears the 3:1 graphical floor easily (15.41:1); on the dark indigo page it measures **1.55:1**, so there the button relies on its shape and label rather than on fill contrast (see the contrast table below). The orange `#fe4e02` that filled the button until 2026-10-18 was the banner accent until 2026-10-20; on the cream picture surface it is retired (2.96:1), replaced by `BANNER_ACCENT` `#b8431f`.

`--text-accent-figure` is the one addition to the single-accent rule (2026-11-01, owner request), and it is not a second *action* accent: no interactive element takes it as its own colour — a card-level anchor (`a.nt-flagship` on the home hero) may *contain* a figure span, but the link's own ink stays the coral rule; what the markdown plugin refuses is a figure inside a link **label**, where the reader is looking at link text. Its job is to separate "this is a measured result" from "this is clickable" — the coral stays the only thing a click can land on. It is applied to display figures («Что подтверждено», the hero proof line, the GitHub counters, the About metrics) and, since the same date, to the figures a case or an article states inside a sentence — `figures-mdast.ts` wraps them at compile time, `FigureText.astro` does the same for frontmatter strings. A bare count, a year, a date or an identifier (`23 проекта`, `2025`, `12.10.2025`, `M3`) never takes it; the single rule lives in `src/lib/figures.ts`.

Contrast, measured: `#fe4e02` is 3.47:1 on the indigo page and 5.18:1 on a card — the *large-text* floor (3:1), not the body floor (4.5:1). Two consequences are load-bearing. First, every surface that applies the ink sets its figures bold at ≥18.75px (the single `.figure` rule in `src/styles/global.css`), which is what puts them above WCAG's large-text threshold; the digits therefore read a touch larger than the sentence around them. Second, the light theme cannot use the exact hex at all — `#fe4e02` measures 2.86:1 on cream, under even the 3:1 floor — so it adapts to `#f24a00` (3.14:1 cream, 3.25:1 on a card, 3.17:1 on indigo), the same role-adaptation the coral already makes to sienna. The contrast gate enforces all three values at the large-text floor; there is no recorded exception.

**Scoped exceptions** (raw hex outside the token system, by technical necessity — not palette drift):
- `Base.astro` `theme-color` meta + `THEME_COLORS` JS map — meta content cannot be a CSS variable; values mirror the dominant 60% per theme.
- `graph.ts` — the knowledge graph uses a categorical data-viz palette (~20 hues for node categories), a separate domain from the UI palette.

## Brand source of truth

`src/lib/brand.ts` holds the palette and the hexagon geometry that the site and the
OG banners share. The pixel banner renderer (`scripts/lib/pixel-og.mjs`) derives an
eight-step `RAMP` from these tokens — `#0a0070` shadow → `#f8f2d8` paper — and every
banner pixel is quantised to it. The module exports two **contextual** accents, one cream, the signal blue,
and the marketing-surface depth tints:

| Export | Value | Where it lands |
|---|---|---|
| `BRAND_BLUE` | `#1400c3` | `--background-primary` (dark) **and** the banner ink on cream |
| `ACCENT_ON_TEAL` | `#ff8569` | `--text-accent` (dark + cyberpunk) |
| `ACCENT_ON_TEAL_LIGHT` | `#a8331a` | `--text-accent` (light) |
| `ACCENT_ON_BLUE` | `#fe4e02` | retired as a banner accent on 2026-10-20 — 2.96:1 on cream, under the 3:1 graphics floor |
| `BUTTON_FILL` | `#171717` | `--button-bg` (dark + light) |
| `BUTTON_FILL_HOVER` | `#2e2e2e` | `--button-bg-hover` (dark + light) |
| `BUTTON_INK` | `#f8f2da` | `--button-ink` (dark + light) |
| `CREAM` | `#f4efca` | `--background-primary` (light) |
| `CREAM_SURFACE` | `#f8f2d8` | every picture: the 22 hero SVGs and all banners |
| `BANNER_INK` | `#1400c3` | banner text on cream — 10.28:1 |
| `BANNER_INK_DEEP` | `#0a0070` | banner values and emphasis — 14.98:1 |
| `BANNER_MUTED` | `#5b4fc4` | banner secondary labels — 5.56:1 |
| `BANNER_ACCENT` | `#b8431f` | banner rules, rings, hexes — 4.84:1 |

The eight-step `RAMP` keeps only its ends as brand tokens: `BANNER_INK_DEEP` →
`BANNER_INK` → `BANNER_MUTED` → `BANNER_ACCENT` → `CREAM_SURFACE`, with the steps
between them mixed from those tokens, so a generator still holds no hex of its own.
Section colours come from an explicit `SECTION_RAMP` map in
`scripts/generate-graph-og.mjs`: the site's teal and magenta are off-ramp, and
without the map the quantiser would snap two sections to the same neighbour.

The two site accents are deliberate, not drift: the high-chroma coral reads on the
dark canvas, the burnt sienna carries the light cream page. They are separated by
**role**, not just by surface. The CTA fill sits outside this pair entirely: it is the
neutral `BUTTON_FILL`, not an accent.

The **picture surface** is a third, separate regime. Every image asset — hero
illustration and banner alike — sits on `CREAM_SURFACE` (`#f8f2d8`) with a dark ink,
so no picture is ever light-on-light. The old blue banner surface and its orange
accent are retired: `#fe4e02` measures 2.96:1 on cream, under the 3:1 graphical floor,
and its role moved to `BANNER_ACCENT` (`#b8431f`, 4.84:1). The reason for the split is
that a picture cannot inherit a theme: an `<img>` is one set of pixels in all three
themes, so its palette has to be legible on its own surface rather than on the page
behind it.

`global.css` stays hand-written; agreement between it and `brand.ts` is enforced
by `tests/lib/brand.test.ts`, which parses the `:root`, `[data-theme="light"]` and
`[data-theme="cyberpunk"]` token blocks and fails on any divergence. The banner
generators (`scripts/generate-*.mjs`) import the same module, so there are no bare
brand hexes outside it.

## Pictures — the cream image regime

Contract and measured tables: `design-plans/cream-image-regime.md`.

Two audiences, one surface. The **hero illustrations** (`public/images/*.svg`, 22
files, one per project) are hand-authored, so their hexes live in the files; the
**banners** (`public/images/og/*.png`) are generated by three scripts that import
`brand.ts`. Both now paint `#f8f2d8` and both carry dark ink.

Illustration inks (measured on `#f8f2d8`): primary `#0f2a2b` 13.48:1, muted `#4a6b69`
5.19:1, accent ink `#a8331a` 5.92:1, accent fill `#ff8569` with `#0f2a2b` on top
6.36:1, data-only accent fill `#d2573a` 3.62:1. The old light inks (`#e4e4e7`,
`#a1a1aa`, `#c9d6d5`, `#8aa3a2`, `#5f7a79`) measure 1.1–2.4:1 on cream and are banned.
`tests/lib/illustration-palette.test.ts` is the ratchet: it asserts the 1200×600
surface rect is `CREAM_SURFACE`, every `<text>` declares an allowlisted ink, no
`font-size` falls below 22 units, and no retired hex survives anywhere in the file.
That last rule is why `#ff6643` — the old coral — is gone from the covers rather than
left as a stroke nobody re-measured. On cream it is 2.58:1.

The **type floor of 22 units** exists because a cover is also a thumbnail: at the
board-card width (`clamp(260px, 38%, 420px)`) it renders at roughly 0.32×, so 22
units land at 7px and anything smaller is texture rather than a label. `streamlit.svg`
was rebuilt for this reason — it had carried 13/15px labels that arrived at 3–4px.

Geometry is untouched by the regime: `viewBox="0 0 1200 600"` on every cover keeps
the 2:1 frame (`global.css`, LHCI `image-aspect-ratio`) and every filename stays put,
because `hero:` frontmatter, the `volta.svg` LCP preload and
`tests/built/homepage-lcp.test.ts` all bind them.

The hero is also no longer cropped. `.hero-image` used to cap height at 400px with
`object-fit: cover` inside a 1116px container, which scaled the art to 1116×558 and
sliced 79px off the top and bottom — 85 SVG units, enough to cut the axis labels off
ten of the 22 covers. Capping width at 900px keeps the same ceiling without losing a
pixel.

The pixel banner is built on a 240×126 grid of 5×5 px cells: the SVG is drawn in that
grid, rasterised at `SS=4`, box-downsampled so each 4×4 square becomes one cell,
quantised to `RAMP`, then nearest-upscaled to 1200×630. Typography is the 5×7 bitmap
font in `scripts/lib/pixel-font.mjs` — `glyphRects()` merges each row of ink into
`<rect>` runs, so there is no `<text>`, no TTF and nothing to anti-alias.
`renderPixelBanner()` gates the result: `assertSource` checks the rasteriser returned
the expected `SS` canvas and a bare-surface corner, `assertPalette` throws on any
off-ramp pixel, and `assertBlocks` throws on any non-uniform 5×5 block. The font-set
generators keep the separate `assertContrast()` gate in `scripts/lib/og-render.mjs`
(4.5:1 for text, 3:1 for large text); their decorative tokens are still an eye check.



## Palette Swatches — 60-30-10

Bar widths approximate the 60/30/10 proportion (illustrative, not pixel-measured — see Goal 1 for a measured audit):

```
Dark       60% ▰▰▰▰▰▰▰▰▰▰  #1400c3 indigo     · 30% ▰▰▰▰▰  #f8f2da cream   · 10% ▰▰  #ff8569 coral  (button fill: #171717 neutral)
Light      60% ▰▰▰▰▰▰▰▰▰▰  #f4efca cream      · 30% ▰▰▰▰▰  #18181b zinc    · 10% ▰▰  #a8331a sienna  (button fill: #171717 neutral)
Cyberpunk  60% ▰▰▰▰▰▰▰▰▰▰  #171717 neutral    · 30% ▰▰▰▰▰  #f8f2da cream   · 10% ▰▰  #ff8569 coral  (button fill: #f8f2d8 cream)
```

## Visual Area Audit — Phase 2

Measured on `/` with `scripts/audit-palette-coverage.mjs` (Playwright + pngjs). Viewport screenshots at desktop/tablet/mobile in all three themes; each sampled pixel classified to the nearest palette hex (Euclidean RGB, threshold 25) into a 60/30/10 bucket. Pixels too far from the palette → `other` (photos, WebGL hero shader, anti-aliased edges). Evidence class: **Verified** (real rendered pixels).

| Theme | Breakpoint | 60% palette | 30% palette | 10% palette | other (screen) | verdict (60/30/10) |
|---|---|---:|---:|---:|---:|---|
| dark | desktop | 97.3 | 2.5 | 0.2 | 2.8 | CHECK/CHECK/PASS |
| dark | tablet | 96.1 | 3.6 | 0.3 | 3.4 | CHECK/CHECK/PASS |
| dark | mobile | 94.2 | 5.3 | 0.5 | 3.9 | CHECK/CHECK/PASS |
| light | desktop | 97.2 | 2.6 | 0.2 | 4.5 | CHECK/CHECK/PASS |
| light | tablet | 96.4 | 3.3 | 0.2 | 5.2 | CHECK/CHECK/PASS |
| light | mobile | 94.7 | 4.8 | 0.5 | 6.2 | CHECK/CHECK/PASS |
| cyberpunk | desktop | 96.7 | 2.9 | 0.5 | 1.3 | CHECK/CHECK/PASS |
| cyberpunk | tablet | 95.6 | 4.1 | 0.4 | 2.1 | CHECK/CHECK/PASS |
| cyberpunk | mobile | 93.8 | 5.4 | 0.8 | 3.0 | CHECK/CHECK/PASS |

**Result (re-run 2026-10-20, single method):** the dominant share lands at 94–97% in every theme and every breakpoint, so the 55–65% band reads CHECK. Read that number with the classifier in hand: it maps each sampled pixel to the *nearest* palette hex within ΔRGB 25, so on a palette with a near-neutral page a large part of the page's own gradient wash falls into the 30% bucket (which is how the teal palette measured ~62/35). A saturated page ground (#1400c3) keeps its wash variants close to the page hex, so almost every surface pixel classifies as dominant. The budget the rule actually protects — accent ≤15% — is met with two orders of magnitude to spare: the 10% bucket is 0.2–0.8% everywhere. Treat the 55–65% row as *not meaningful on a saturated-canvas theme* until the classifier is normalised (per-role hue distance, not one global threshold).

**Method caveat, stated rather than hidden:** the light and cyberpunk palettes did not change when these rows were captured on 2026-10-20, yet their rows moved from ~63/35/2 to ~97/3/0.3. (Cyberpunk then moved to a neutral `#171717` page later the same day, so its rows above are a pre-pass baseline and need a re-run.) The earlier rows are therefore not reproducible with the current script and the previous "PASS across all nine combinations" claim should not be relied on; this run is the single consistent baseline.

Screenshots + `summary.json` → `reports/palette-audit/`.

## Color Wheel & Harmony

- **Dominant + accent = split-complementary pair.** Indigo (≈246°) and coral (≈15°) sit ~129° apart — the 10% accent still reads as tension rather than as a neighbour of the dominant. The single accent hue is a deliberate constraint: a second accent would dilute the "accent = action" semantics.
- **Secondary is mostly achromatic.** The zinc neutrals carry no hue, so they never compete with the dominant or the coral accent — they provide depth and legibility, which is why a neutral works as the 30% in this scheme. One exception is load-bearing: the dark theme's `--border-color` is a desaturated periwinkle (`#8076d7`), because on the saturated blue page a neutral hairline at 1.11:1 lets the card edge disappear while the card fill is only 1.49:1.
- **Dark ≈ monochrome.** The dark theme is close to the article's monochrome case: one hue family (indigo) across four stepped surfaces plus a near-achromatic 30%, with coral reserved for the 10%. The pages read as a filled colour field, not a neutral canvas — see the elevation note below.
- **Cyberpunk ≈ vivid/eclectic.** The cyberpunk theme is the article's "break the rule" example: the button fill is cream `#f8f2d8` while the interactive accent stays coral, a deliberate 10% variation rather than a new 30% block.
- **The rule is a guide, not a law.** Deviations are documented here and in the PRD; the contrast gate (below) is the non-negotiable constraint.

## Contrast Verification

WCAG AA contrast is bound to a mechanism — `.claude/hooks/contrast-gate.js`, a PostToolUse guard that checks all three themes (`:root` dark, `[data-theme="light"]`, `[data-theme="cyberpunk"]`) and blocks any edit to `global.css` whose text/accent pair drops below AA (4.5:1 text, 3:1 non-text). Hook verified green on the current palette; cyberpunk button-ink `#171717` on `#f8f2d8` = 15.4:1, passes AA. The dark theme carries two margins worth naming: `--text-muted` at **5.54:1** (its old `#a1a1aa` would have been 4.51:1 — 0.01 of headroom) and `--border-color` at **3.02:1**, which is why the hairline had to move to periwinkle when the page turned blue.

| Pair | Dark | Light | Cyberpunk | Gate |
|---|---|---|---|---|
| text-normal / bg-primary | 10.29:1 | 15.22:1 | 15.97:1 | hook |
| text-muted / bg-primary | 5.54:1 | 6.64:1 | 6.54:1 | hook |
| text-accent / card-background | 7.24:1 | 6.66:1 | 6.57:1 | hook |
| `--button-ink` / button-bg | 15.97:1 | 15.97:1 | 5.44:1 | hook |
| button-bg / bg-primary (3:1) | 1.55:1 | 15.41:1 | 5.61:1 | measured, not gated |
| border-active / bg-primary (3:1) | 4.85:1 | 5.72:1 | 7.52:1 | hook |
| border-color / bg-primary (3:1) | 3.02:1 | 1.20:1 | 2.06:1 | measured, not gated |

Gradients are the one contrast surface that hook cannot see, and it says so itself (`contrast-gate.js:37` resolves solid hex and single-level `var()`, and skips gradient backgrounds). `tests/lib/gradient-tokens.test.ts` binds that gap: it parses every `--gradient-*` token per theme, rejects any stop that is not an existing token or `transparent`, and composites the ramp at 0/25/50/75/100% over the surface it replaces, asserting the text token sitting there holds AA. Narrowest margin is the light-theme hero under `--text-accent` at **4.93:1** — raising that tint past roughly 11% turns the gate red.

## Themes

The default (dark) values live in the frontmatter. Light and cyberpunk re-map the same semantic tokens:

| Token | Light | Cyberpunk |
|---|---|---|
| background-primary | `#f4efca` | `#171717` |
| background-secondary | `#ffffff` | `#232327` |
| background-tertiary | `#f4f4f5` | `#2a2a30` |
| text-normal | `#18181b` | `#f8f2da` |
| text-muted | `#52525b` | `#9a9ab4` |
| text-accent | `#a8331a` | `#ff8569` |
| text-accent-hover | `#8a2a16` | `#ffbe99` |
| button-bg | `#171717` | `#f8f2d8` |
| button-bg-hover | `#2e2e2e` | `#fffdf5` |
| interactive-normal | `#f4f4f5` | `#2a2a30` |
| interactive-hover | `#e4e4e7` | `#33333b` |
| border-color | `#e4e4e7` | `#4a4a57` |
| border-active | `#a8331a` | `#ff8569` |
| code-background | `#f4f4f5` | `#2a2a30` |
| blockquote-border | `#e4e4e7` | `#4a4a57` |
| table-border | `#e4e4e7` | `#4a4a57` |
| table-header-background | `#f4f4f5` | `#2a2a30` |
| shadow-color | `rgba(0, 0, 0, 0.08)` | `rgba(255, 133, 105, 0.15)` |

The cyberpunk theme keeps the dark theme's accent so accent-tint recipes (badges, facets, counts) pass contrast on both; only the button fill differs — cream with near-black ink since 2026-11-20 (was magenta).

## Typography

- **Rubik is the body and text face**, self-hosted as a variable font: four subsets (cyrillic-ext, cyrillic, latin-ext, latin) in normal and italic, i.e. eight `@font-face` blocks, each declaring the `300 900` weight axis as `woff2-variations`. `--font-sans` starts with `"Rubik"`. Do not add a second sans family; Cormorant is the display face, not a body alternative.
- Base text is the `sans` scale; code uses the mono stack.
- Display headings (hero name, page titles) use the self-hosted **Cormorant** serif (`--font-display`, variable weight 400–700, full Cyrillic) for editorial contrast against Rubik. It is display only — never body or UI text.
- Headings use weight contrast and tight letter-spacing rather than size alone; the hero name is the most extreme of both.
- **Prose is ragged right, not justified.** `.prose p` sets `text-align: left`, `text-indent: 0`, `hyphens: manual` and `text-wrap: pretty`; paragraphs open flush with the column edge and are separated by an interval (`.prose p + p { margin-block-start: 0.9em }`) rather than a first-line indent. `.prose` runs at `line-height: 1.6`. Justification was rejected: at the 66ch measure it opened rivers in Russian text, and enabling hyphenation was not a remedy — a ragged edge removes the failure mode instead of compensating for it. `tests/lib/prose-setting.test.ts` binds the setting.
- **The measure is 66ch on both reading surfaces**, project pages (`#project-content`) and posts (`.post-content`), set by `--prose-measure` in `src/styles/prose.css`. They used to disagree — projects ran to the full 736px column (≈84 characters per line) while posts were already capped (≈72) — which read as two different type systems rather than one. 66ch sits at the centre of the comfortable 45–75ch band; the earlier 75ch sat on its upper edge and made long case studies read as a wall at 1440px (PRD readability D24, 2026-10-20). `--prose-measure: 66ch` is deliberately unchanged by the Rubik switch. Because `ch` resolves against the element's own font-size, raising `--prose-size` to `1.125rem` widened the physical column while keeping the character count per line the same.
- **Prose size is `1.125rem` (18px) wherever prose appears** — body paragraphs, list items, quotes, card descriptions. One role, one size; the previous 16px / 16.8px / 15.2px spread was drift, not hierarchy. The step from `1.05rem` to `1.125rem` was an explicit request to raise the whole site, not a side effect of the Rubik switch; `--text-body` and `body` moved with it.
- **Outside the Markdown layer that value has a name: `--text-body`.** `--prose-size` stays on `.prose` because the measure is a `ch` value and must resolve against the element carrying it; every other prose role — card descriptions, chart takeaways, career bullets, search snippets, consent copy — consumes `--text-body` from `global.css`. They had drifted into seven literal sizes (0.85–0.98rem), i.e. 13.6–15.7px for the same role. Bound by `tests/lib/body-type-scale.test.ts`.
- **A project card previews the Result, and only the Result.** `StarBlock` in `compact` mode drops Situation / Task / Actions; the full skeleton lives on the project page, where the reader has already committed to the case. The surviving sentence is never clamped: it used to be cut at 0.82rem / 2 lines — all 88 values at 390px, median 47% hidden — with no `title`. It now sits at 0.9375rem with `title`. The hero description is unclamped at every width (it cut 20 of 185 characters at 320px), and search snippets keep a two-line clamp with `title`, so the full text stays reachable.
- **Placeholders are `--text-muted`, never the UA default.** `input::placeholder` painted `#757575`, which measured 2.41:1 on the dark panel, 4.19:1 light and 3.70:1 cyberpunk — the UA grey is not on any of the three palettes. It is the only label an empty field has, so it takes the muted ink, which clears AA on every input surface.
- **Type sizes are set in `rem`, never in `px`.** `body` is `1.125rem`; at the browser default that is 18px, but `rem` honours a reader who has raised the default text size — a hard `18px` on `body` would throw that setting away.
- **Micro-label floor is `0.72rem` (≈11.5px).** Badge and compact-label styles (`.strip-badge`, `.star-compact .star-label`) sat at 0.66–0.68rem (10.5–10.9px), below any legible floor.
- **`-webkit-font-smoothing` is not applied.** Antialiasing thins light text on dark backgrounds — the opposite of what the dark theme needs. Weight and colour carry the compensation instead.

## Layout

- The body spans the viewport; at ≥1100px it reserves `--rail-total` on the inline start for the fixed nav rail, and the reading column stays centred at the `--content-max` measure inside the remaining space.
- One container width site-wide: `.container` is `--content-max` (1180px), so every page — prose, case studies, card pages — shares the same frame. The reading measure is not stretched by it: the 66ch prose cap lives on the content elements, not on the container.
- **The demos are the deliberate exception, at both layers.** The catalogue (`/demos/`, `/en/demos/`) passes `bleed` to `Base`, which lifts `body`'s and `main`'s cap and gutter so the card grid fills the window (4 columns at 1440px, 5 at 1920px); the standalone boards under `public/demos/` carry no width cap in the shared `demo.css`. Only the grid and the panels stretch — the catalogue's lead keeps its 68ch measure, and each board's prose and charts cap themselves (`.chart-wrap`, `.plot`, tables). `/graph/` + `/en/graph/` use the same `bleed` for the same reason.
- Below 1100px the nav is an off-canvas drawer over a scrim, opened from a sticky top bar; the panel holds the page scroll only while it is open. The drawer's close control lives inside the panel (`#nav-close`, at the end of the brand row) and the bar's ☰→✕ is hidden while it is open: at 320–372px the panel edge covered 14–19px of the bar button, so the visible ✕ was a clipped half-circle in the gap (fixed 2026-12-04).
- **Touch feedback is the control's own.** `-webkit-tap-highlight-color: transparent` on `html` removes the UA's rectangular tap highlight, so a tap on a rounded chip no longer paints a square blue box behind it; the site's `:hover`/`:active` states carry the press.
- **On `/` and `/en/` the sticky bar is the new-tab surface** (owner's call, 2026-11-28): portrait, live clock + date, a compact search, the outbound social chips and the Telegram CTA take the row, and only the two navigation lists (hiring link, inline links) are dropped there — both keep their rows in the drawer. The bar carries the page's one `<h1>`, visually hidden, because the identity left the body (name, role and the hero Telegram button). The clock and the search field live in `HeaderNewTab.astro` (a `data-nth` island, so `HeroShader`'s `[data-nt]` lookup still lands on the hero); the ids stay `nt-*` because the built gate and the analytics series key off them, and `telegram_hero` is retired rather than re-pointed. Below 768px the clock leaves the row and the results dropdown spans the bar instead of hanging 130px wide off the field; below 520px the wordmark and the CTA drop and the portrait alone carries the brand link, named by its `aria-label`. `/` also passes `bleed`, so the board spans the screen with the page gutter — the RPG board's own 64rem cap is lifted.
- The kanban board is the only element that breaks out of the reading column, to a wider viewport-capped width — it centres on the content column, not the viewport, so it never slides under the rail.
- Project grids use auto-fit with a minimum card width so cards reflow without media queries.
- Both reading surfaces are capped at the same 66ch measure — project content and post content. Intro and card paragraphs are narrower by their own containers, not by a second type scale.
- The rail utility cluster (language, search, contacts CTA, theme) sits directly under the brand, above the primary links — the search dropdown opens downward from its toggle, so it needs the headroom the rail's bottom edge could not give it.
- The search dropdown anchors to the left edge of its toggle and opens rightward; on the rail it overhangs into the content column, and the rail stops clipping only while the panel is open. Inside the mobile drawer the panel fits the drawer width instead of overhanging a box that would cut it.
- The rail is opaque with a single inline-end hairline. Blur belongs to the mobile bar, which does have content scrolling under it.

## Article template (reading layout)

- **Ported from the research-article template** the HF Swarms report ships (its CSS is generated from `research-article-template`, so the tokens below are read off the built page, not guessed): hairline-divided meta strip, small-caps labels, display title over a dek, hairline section rules. What was **not** ported: the monochrome palette, Source Sans Pro, the centred hero, and the interactive hero banner. Colour and type stay on this site's own tokens — the port is layout and type rhythm only.
- **`ArticleHero`** (`src/components/ArticleHero.astro`) is eyebrow → `h1` → dek, left-aligned. The block's `font-size` is a `clamp()` on `.post-hero`, and the `h1` inherits `1em`: `tests/lib/typography-scale.test.ts` freezes the count of `font-size` rules resolving to a page-title level, so putting the size on the heading would add a second registered rule.
- **`ArticleMeta`** (`src/components/ArticleMeta.astro`) is a `<dl>` of four cells — author, published, updated, reading time — divided by `border-inline-start` on every cell after the first, not by a `background`-filled `gap`. A gap needs an opaque cell fill, and the page ground is a gradient; a border draws on it without one. Below 900px it folds to two columns and stays there down to 320px — four stacked full-width rows put ~900px of metadata between the title and the first sentence.
- **Headings inside prose are body ink, not the accent.** `.prose h2` is `--text-normal` over a 1px rule; `h3` is 700 at a fluid size; `h4` is uppercase and tracked so it still reads as a fourth level once the size step is gone. The accent is the page's action colour — a column of coral headings spends it on navigation and leaves nothing louder for a link.
- **The reading measure stays 66ch** (unchanged by the port). The reference template reads at 664–780px with 17px type; 66ch at this site's 18px is ≈620px, inside the same band. Raising `--prose-measure` would contradict the D24 readability decision and `tests/lib/prose-setting.test.ts`.
- **Deliberately unchanged:** the left TOC rail still starts collapsed on a post. `Post.astro` documents why — the section tabs already index the page, and two indexes of one article is a choice the reader should not have to make. `/writing/` opens on the hero rhythm (`.page-title` + `.page-intro`) over an archive list, not the card track (see **Writing index** under Components).

## Elevation & Depth

- Hover lift is translateY plus a shadow derived from the shadow token — never scale or opacity alone.
- Cards lift more than buttons; buttons get an accent-tinted shadow.
- Reveal animations use the shared easing with a downward translate; stagger via the delay classes.
- A reveal never gates content that is already on screen. The hidden state is applied by script, per element, only to what is still below the fold — a stylesheet-level `opacity: 0` makes the LCP element invisible until the reveal script runs. Content in the viewport is marked visible and does not animate; a scroll reveal belongs to content you scroll to.

## Gradients

Five named tokens, one family, declared once in `:root` and consumed at five surfaces. `tests/lib/gradient-tokens.test.ts` binds them.

| Token | Value | Applied to | Text on it |
|---|---|---|---|
| `--gradient-hero` | `radial-gradient(60% 80% at 85% 8%, color-mix(… --text-accent 10%, transparent), transparent 70%)` | `#intro::before` (hero backdrop) | `--text-normal`, `--text-accent` |
| `--gradient-surface` | `linear-gradient(180deg, var(--card-background), color-mix(… --card-background 88%, --background-primary))` | `.featured-card`, `.project`, `.blog-card`, `.gate-card` | `--text-normal` |
| `--gradient-button` | `linear-gradient(135deg, var(--button-bg), var(--button-bg-hover))` | `.button` | `--button-ink` |
| `--gradient-rule` | `linear-gradient(90deg, var(--text-accent) 0%, transparent 70%)` | `#projects h2::after` | — (hairline) |
| `--gradient-page` | `linear-gradient(135deg, var(--background-primary) 0%, var(--background-secondary) 55%, var(--card-background) 100%)` | `html` (page ground) | `--text-normal`, `--text-accent` |

- **Every stop is an existing brand token or `transparent`.** No hex is spelled inside the family, so `src/lib/brand.ts` stays the only source of colour and the drift gate keeps covering the stops. A raw hex stop is a defect the test rejects.
- **Stops resolve per theme through `var()`**, so a definition lives once. A theme block may override only the *composition*, never the colour. Two do: light raises the card ramp from 88% to 94% (on cream the dark theme's 12% step reads as a smudge), cyberpunk steps the hero tint from 10% to 14% (that theme runs its lattice at 0.10 too).
- **None of the five adds accent area.** The page ground runs through three dominant-surface tokens (`--background-primary` → `--background-secondary` → `--card-background`), so the ≤15% accent ceiling no longer depends on the widest member: it rests on the hero glow (≤14% tint) and the rule (a 48px hairline). `scripts/audit-palette-coverage.mjs` still measures the rendered share.
- **Nothing interpolates toward a colour that was not already AA.** Each ramp runs between two endpoints that individually clear AA, which is what makes a subtle gradient safe by construction rather than by inspection.
- **No gradient paints text** — `background-clip: text` is absent, and the test asserts it stays absent. Gradient-filled text is unmeasurable by axe and dies under forced-colors, so a heading's accent lives in the rule beside it.
- **Removed in `@media print`, `@media (forced-colors: active)` and `@media (prefers-contrast: more)`**: one block collapses all five tokens to their flat equivalents, the same list and the same reasoning as the wallpaper below. `html:root` wins the theme blocks on specificity, not on source order.
- **Not transitionable.** A gradient cannot be animated by the `background-color` transition the components already carry, so hover stays on `transform` and `box-shadow`; a `background-image` transition was deliberately not added.
- **One animated surface: the homepage ground drift.** `HomeNewTab` lays an oversized copy of `--gradient-page` at `z-index: -2` behind the new-tab content and slides it on a 24s closed-orbit `transform` animation. No new token and no new stop — the drift reuses the page ground the contrast pass already samples — and moving an oversized layer by `transform` rather than animating `background-position` keeps it compositor-only. It is decoration with the family's opt-outs: removed under `print`, `forced-colors`, `prefers-contrast: more` and `prefers-reduced-motion`. A second layer on the same surface drifts a full-strength `--text-accent` bloom on a reversed 34s orbit at `opacity` 0.22 (0.28 on cream) — the page ground cannot supply the colour legibility on its own, since its stops are one near-identical step apart by design and cyberpunk's are the same value. `mix-blend-mode` was the first choice and measured inert in this stacking position: soft-light, overlay, screen and multiply each moved the frame by ≤2/255, against 46/255 for `normal`, so the layer carries no blend mode and `opacity` is the only strength lever. Measured contribution of that layer: max ΔRGB 30–51 per theme; `audit-palette-coverage` keeps the accent bucket at ≤1.7% against the 15% ceiling.
  - **The board's buttons carry one-shot pixel VFX (2026-11-29).** A 23-frame sprite sheet
    (`public/fx/pixel-burst.png`, rendered from pixelfx's `pickups/collect-burst` in the coral
    ramp) steps across a `::after` on `.rpg-card`, `.nt-hire` and `.rpg-switch` while the pointer
    or focus is on them, then stops. It is feedback, not a surface: it runs only under
    `@media (hover: hover)`, lasts 1.15 s, and is `display: none` under `print`,
    `forced-colors: active`, `prefers-contrast: more` and `prefers-reduced-motion: reduce`.
    **Two sheets, one per ground (2026-11-29).** The effect draws its flash, cross and fast ring
    with a hard-coded `WHITE` that `palette` cannot reach, so cream `#f4efca` swallowed the whole
    burst. `pixel-burst-light.png` is the same 23 frames with the accent ramp reversed to ink
    (`#1c0d06`) and that white remapped, swapped in by one `background-image` override under
    `[data-theme="light"]` — geometry, keyframes and frame count stay in one place. Pixel art reads
    intensity as contrast against its ground, so on cream the flash is the darkest value, not the
    lightest. Zero JS — `tests/built/homepage-gate.test.ts` keeps `/` a non-canvas page, and
    `tests/lib/pixel-burst.test.ts` binds each sheet's geometry to the stylesheet and asserts the
    light sheet carries no near-white ink.

## Wallpaper

- **No page-level lattice since 2026-11-20.** The honeycomb that used to sit behind every page (`body::before` / `body::after`, two drifting copies) is removed; the page ground — flat colour plus the `--gradient-page` ramp — still lives on `html` with `body` transparent, so nothing else moved.
- The tokens stay, because two consumers remain: the OG banners (`scripts/lib/og-render.mjs` transcribes the tile, drift-tested in `tests/lib/brand.test.ts`) and the `.graph-board` dot grid, which tints its dots with `--wallpaper-line`.
- Geometry is still the nav-logo hexagon (flat top/bottom edges, vertices left/right) at R = 14px, so the rectangular repeat unit is exactly `3R × √3R` = `42 × 24`. At that unit the hexagons share edges; a 1px error would read as a visible seam every 42px in a banner, so the tile is verified by pixel-diffing it against a lattice-generated reference rather than by eye.
- Colour is one token per theme (`--wallpaper-line`) over a theme-independent tile (`--wallpaper-tile`), not three baked-in data URIs that would drift apart. It follows the dataviz teal, not the coral action accent: the grid is chart language, not an interactive affordance.
- Alpha stays tiny (0.07 dark and light, 0.10 cyberpunk) — it is texture for a banner or a board, never a surface.

## Shapes

- Radii scale from small to full; cards use the largest corner, buttons the medium, badges and count pills the full.
- The accent top bar (cards, kanban columns) is the hover/active signal — keep it accent, not a surface color.

## Components

- **Button** — three variants: primary (orange fill, dark ink), secondary (transparent, accent border and text), demo (accent-tinted fill). All three share one geometry: the fill variants carry a transparent 1px hairline so a borderless primary is not 2px shorter than the bordered secondary and demo it shares a row with. Hover lifts with an accent-tinted shadow; `:active` returns to the rested position (a press that kept lifting would read as a second hover); `:disabled` drops the lift, the shadow and the hover fill at `opacity: .6`, and hover is scoped `:not(:disabled)` so a disabled button never takes the hover fill. Geometry, the transition list and those three states are declared once for `.button, .project .button` in the states block at the end of `global.css`. Under 480px all `.button` get a 44px minimum height alongside the stacked full-width CTA row.
- **Project card** — secondary surface, hairline border, large corner; an accent gradient bar reveals on hover; the hero image scales up slightly.
- **Catalogue lens switch** (`ProjectViews.astro`, `/projects/` only) — the four lenses of the owner's Bases file, as a segmented control: the grouped board (default), real-data cards, the freshest twelve as rows, and a table. The board itself is grouped by track (`ProjectBoard grouped`): one `<section>` per non-empty track, labelled by an `<h2>` (the card titles are `<h3>`, so a same-level group heading would make every card a sibling of its own section) and a count, cards in a `repeat(auto-fill, minmax(min(100%, 320px), 1fr))` grid with the cover on top — the `groupBy` of the Bases cards view, made a page. The track is printed once, in the heading: the card's eyebrow badge is suppressed in this mode, and survives only where it says something the heading cannot (the provenance pill on real-data cases). A track chip isolates one group, a sphere/tool facet hides the groups it empties (a heading over no cards is a broken-looking filter), and "newest first" re-sorts inside each group without moving a card out of its section. Every lens is server-rendered; the three non-default panels ship `hidden` and the `<noscript>` rule hides the tablist, so a JS-off visitor gets the whole catalogue as the grouped grid. `?view=` is client state, `history.replaceState`, and the board's `?tool=`/`?sphere=`/`?sort=`/`#track-…` are preserved on every write.
- **Catalogue table** (`ProjectTable.astro`) — eight columns (case · track · data · published · updated · GitHub · repository · stack), a provenance badge only where provenance is the exception, an em dash plus hidden text for an empty cell, and one named `role="region" tabindex="0"` scrollport. `global.css` turns every `main table` into its own scroller; this one resets to `display: table` and lets the wrapper scroll, because a self-scrolling 832px table inside a 345px box reported a 790px-wide document at a 375px viewport until the wrapper was given `position: relative`.
- **Skill badge** — accent-tinted pill with an accent border; used for skills and topic chips.
- **Ask-me toggle** — the floating control on `/about/` (`AskMe.astro`), a fourth button treatment: the **demo** recipe (12% accent fill, 40% accent border) on an opaque `color-mix` over `--background-secondary`, `--radius-md`, with a visible label. It is a labelled pill at ≥640px and collapses to a 52px icon circle below. Hover steps to the demo hover (22% / 60%) with the family's 25% accent shadow, and `:active` returns to the rested position — both copied from `.button`. It takes the tint rather than the orange primary fill on purpose: the orange is the page's main CTA and a second one would compete with and out-weigh it. The tint is OPAQUE (not `transparent`) because the FAB floats over arbitrary scrolling content — a translucent fill would let text bleed through behind it. Hover also steps the ink to `--text-accent-hover`: `--text-accent` on the 22% fill measures 4.40:1 in the dark theme (under AA for 14.4px/500 text), and the divider is a component-local `color-mix` that `contrast-gate.js` cannot see because it reads token pairs only.
- **Kanban column** — full-width snap panel on mobile, equal share on desktop; accent top border; header carries an accent dot and a count pill.
- **Topic filter** (`BlogFilter.astro` on the writing index, `GlossaryFilter.astro` on the glossary) — one native `<select>` inside a pill, never a chip per tag: the whole taxonomy with counts, `Все темы (N)` first, the tag glyph on the wrapper and a CSS caret (the native indicator is suppressed by `appearance: none`). The control shows the state instead of carrying it — a category click resets it to "all topics" — and `.tag-select-input` goes to `1rem` below 600px because iOS zooms the viewport on focus of a control under 16px. `GlossaryFilter` imports `blog.css` itself: the sheet is page-scoped, and without that import the glossary toolbar (`.filter-tag`, `.tag-row`, `.glossary-search`, the A–Z strip) rendered as UA buttons.
- **Writing index** (`/writing/`, `/en/writing/`) — an archive **list**, not a card track: one row per post, a hairline `border-bottom` between rows, a `border-top` opening the set. Two columns per row at ≥721px — a fixed `9.5rem` metadata gutter (category pill, then `date · read time` in tabular figures, then the "updated" pill when the post has one) and the reading column (title at `1.3rem`, then the excerpt at the body size, unclamped). The row is the whole target: `BlogCard` keeps its stretched title link, so the article is clickable edge to edge, and the category pill stays a real `<button>` above it. Hover tints the rule and the title, never the card's lift — a row is anchored to its rule, not floating in a track. Below 721px the grid folds to one column in DOM order (tag, title, date, excerpt), because a gutter at 390px would be narrower than the date it holds. Only this surface carries `blog-list--rows`; `/notes/`, `/topics/*` and the boards keep the snap track. `BlogFilter` builds its results container with both classes, so a filtered view has the same shape, and `scripts/verify-writing-filter.mjs` measures the result (no horizontal scrollport, one left edge, every row as wide as the list, no carousel controls).

## Keyboard

- **`?` opens the shortcut sheet.** It is bound in `src/lib/shortcuts.ts` (`initShortcuts`) on `document`; the check is on the produced character, which covers Shift+`/` and the numpad without naming a key code. It is ignored while focus is in an `INPUT`, `TEXTAREA`, `SELECT` or `contentEditable` element, under Cmd/Ctrl/Alt, and while the dialog is already open. A key alone would leave the sheet unreachable by touch, a switch or a screen reader, so the same module binds a visible **`?` button** (`[data-shortcut-open]`, in `Base.astro`'s `.nav-tools` beside the search field) — a 44px square in the icon row's own language, labelled `Горячие клавиши` / `Keyboard shortcuts`.
- **The sheet is a native `<dialog>`** (`ShortcutHelp.astro`, `id="shortcut-help"`) opened with `showModal()`, which brings the focus trap, the inert page behind it and Esc-to-close without hand-rolled code. Its title is `Горячие клавиши` / `Keyboard shortcuts`; it sits on `--background-secondary` with a `rgb(0 0 0 / 55%)` backdrop, capped at 26rem, and takes RU or EN from the `lang` prop. With JS off it never opens and the page is unchanged.
- **It closes three ways:** Esc (the native dialog cancel), a click outside the dialog's own box (the box is tested with `getBoundingClientRect()`, so a click on the sheet's padding stays inside — `event.target === dialog` alone would have closed it), and the close button (`[data-shortcut-close]`). There is no `cancel` handler and no history entry. The trigger lives in the navigation drawer, which closes on Esc itself; because an open modal owns that key, the drawer's handler skips while any `dialog[open]` exists — one Escape dismisses the sheet and leaves the menu where it was.
- **The keys it lists are the ones the site binds**, five rows per locale — `?` (this list), `/` (site search; `⌘K`/`Ctrl+K` is answered by the same field in `SearchBox.astro`), `← → ↑ ↓` (move across project cards), `Enter` (open the focused card — native link activation, not a handler), `Esc` (close a panel or clear a filter — the search panel, the glossary, and the writing filter while a card has focus).
- **The arrow keys are an addition, not a replacement for Tab.** They act only while focus is on a card's open link — on the Demo or GitHub link the arrows keep scrolling the page, as they should. On a project board they are resolved against the laid-out grid (`src/lib/project-board-nav.ts`): horizontal movement clamps at the row ends (no wrap), vertical movement keeps the column or the row's last card, and focus lands on the target card's `[data-analytics-project]` link. Every board binds on its own root, so the boards on `/hire/` (the `hr` and `manager` lanes) never hand focus to each other. On `/writing/` the rows' links answer `↑`/`↓` and wrap.
- **Deliberately absent:** `j`/`k` and the `g h` / `g p` / `g w` sequences. The header rail and the search field already reach every section in one action, so a hidden second path would only add a shortcut nobody discovers.

## Demos

The standalone boards under `public/demos/<slug>/` load two shared files from the site root — `/demos/demo.css` and `/demos/demo-theme.js` — and follow the site's three themes instead of each shipping an ad-hoc palette. A board reaches a reader three ways, and they are independent: as an iframe in the `Дашборд` panel of its project page (driven by that project's `demo:` frontmatter, `components/ProjectDemo.astro`), as an iframe an article embeds (the article owns that iframe's `height=`), and as the card's `Демо` button. `volta-board/` and `trino-federation/` are the exceptions — both are generated dbt-charts exports, not hand-authored boards, and are deliberately absent from the gate's slug list. Local reproduction for the Trino one: `docs/trino-demo-board.md`.

Each hand-authored board carries the same interaction layer: focusable marks with `data-tip`, a tooltip on hover and focus, arrows/Home/End to walk the marks and Escape to hide, and a `<noscript>` block (or a table already in the DOM) that keeps every number readable without JS. The tooltip is decoration — the numbers exist as text elsewhere in the board. Boards that outgrew the 5,000-token commit budget (`ab`, `promo`, `causal`) keep their script beside them as `<slug>/app.js`: identical code and identical load order, because the `<script src>` sits exactly where the inline block was. That is the guard's own advice — extract a module — rather than the other option of adding a path to `.git/large-files-baseline.txt`, which silently exempts the file from the budget for good.

The case body's own board opt out of the article rule: an iframe carrying `data-demo-fit` is a dashboard, not an illustration, so it is fitted like the lead frame instead of keeping its authored height. That is `volta`'s dbt-charts board and `sql`'s Trino federation (RU + EN), each keeping its `height="720"` as the no-JS fallback. A post embed never carries the attribute — 280–540px is the size of the prose column it sits in. Both case-body boards start inside a hidden `section-tabs` panel, which is why the body `ResizeObserver` in `lib/demo-frame-fit` matters: they measure 0 until their tab is opened, and the observer reports that 0 → real size transition.

`volta-board` is not a raw `dct render` output, and must never go back to one. A static dbt-charts export carries **one** tab: the renderer scopes itself to the tab its layout shows and draws the rest of the bar as links to `?…_tab_<board>=<tab>`, a parameter only a live `dct serve` host answers. On Pages a click reloaded the same tab, so the board's five views never switched and the artifact shipped 2 charts of 20 while the case promised 20 in 5 tabs. `scripts/build-volta-board.mjs` renders every tab (the list comes from `dct describe --json`, so a tab added to the YAML is rendered instead of lost), folds the five board SVGs into one page under `?tab=` deep links, and keeps one copy of the ~620 KB embedded font/CSS block instead of five — 992 KB in total. No JS falls back to the whole board in one scroll, the same rule `demo-tabs.js` follows. The deploy step calls the script; `tests/lib/volta-board-tabs.test.ts` binds the committed artifact (5 panes, 20 charts, no `_tab_` links left) and `verify:volta-board` drives the real click path on a served build.

The project page's frame is as tall as the board, not as tall as a guess. Measured at the embed width the boards run 322px (`python`) to 2052px (`trino-federation`) — `volta`, the only project page Lighthouse audits, is 1218px — so the old hand-picked `height="680"` cut every board taller than that and gave it a scrollbar inside a page that already scrolls. `lib/demo-frame-fit` measures the same-origin board on load and re-measures after every change the board can make to its own height: a tab swap (`demo-tabs.js` only toggles `hidden`), a width change (the boards are responsive: `airflow` is 1465px at 1180px wide and 2743px at 390px), a webfont swap, a theme change. It reads the board's `body`, never its `documentElement` — the latter is floored at the frame's viewport, so a frame sized from it would size itself and never settle — and it adds the frame's own hairline, because the site is `box-sizing: border-box` throughout. There is no cap: a cap puts the inner scrollbar back on exactly the boards with the most to show, and this frame is the page's lead — the case argues about this board. `Открыть во весь экран` stays as the exit for a board that deserves its own viewport. The SSR `height="680"` is the no-JS and pre-load reservation; the fit only grows the frame downward, below the fold at both the mobile and the desktop Lighthouse viewport, which is what keeps `/projects/volta/`'s `cumulative-layout-shift` assertion at 0.

- `public/` is copied verbatim and never processed, so `demo.css` cannot `@import` from `src/styles/global.css` and restates the tokens instead. `tests/lib/demo-tokens.test.ts` is what makes the copy safe: it parses both files, compares every shared token, and goes red on drift. Not hypothetical — `public/games/index.html` drifted exactly this way, its cyberpunk accent stuck on the pre-fix `#ff6643` while nothing watched. That page is fixed, and the same test now carries a second parity block for it, bound through an alias map because it keeps local token names (`--bg`, `--accent`) and does not load `demo.css`. The hexes baked into the `public/images/*.svg` and `public/games/*.svg` illustrations are a separate question — illustration tint, not a UI token. Tint is still local; **legibility is not**: `tests/lib/illustration-palette.test.ts` pins the hero covers to the cream regime (surface, ink allowlist, 22-unit type floor), so an illustration can choose its hue but not its contrast.
- Boards page into each other. `demo-nav.js` renders one fixed bar — `←` previous, a `<select>` of every board grouped by track, `→` next, plus the hub entry — at the bottom of a board opened as its own page. Order is **not** listed in the script: `/demos/nav.json` (`src/pages/demos/nav.json.ts`) is rendered from the same `scanDemos` → `groupDemos` join the hub uses, so the walk and the catalogue cannot disagree, and a board that lands on disk appears in both with no edit. The bar is skipped inside an iframe (a case page's `Дашборд` panel is not a place to page around) and a failed fetch renders nothing. `demo-nav.css` is linked by the script rather than assumed from `demo.css`, because three boards (`volta-board`, `trino-federation`, `promo`) ship their own palette and load no `demo.css`; its tokens therefore carry `Canvas`/`CanvasText` fallbacks. `volta-board` keeps the tag through CI because `build-volta-board.mjs` injects it into every re-render — `reapply-demo-head.mjs` restores meta/link tags only.
- The boards' wallpaper is the site's dot grid, not its retired honeycomb. `body::before` in `demo.css` paints `radial-gradient(circle at 1px 1px, var(--wallpaper-line) 1px, transparent 0)` at `32px 32px`, the recipe `.graph-board` uses, and `tests/lib/demo-tokens.test.ts` compares those two declarations — the tile is no longer copied into `demo.css`, so `--wallpaper-tile` is a `global.css`-only token now (its one consumer is the OG banner).
- Theme sync needs no parent-side code. The site stores `localStorage['theme']`; a demo is a same-origin browsing context, so a write in the parent fires a `storage` event inside the iframe. The `matchMedia` fallback covers the state where nothing has been stored yet, guarded the same way `Base.astro` guards it — `Base.astro` is deliberately untouched.
- `--dv-*` is the demos' own dataviz bucket, with no canon in `global.css`. Rule: **`--dv-*` never styles a button, a link, a focus ring, `--border-active` or any hover affordance.** That separation is what keeps the coral action accent at an honest 10% of the surface area.
- Why a luminance ramp and not the site's alpha idiom: `ChartCohort.astro` fills cells with one hue at `fill-opacity` 0.1–1.0, which works because its cells carry no text. The demos print `val%` inside the cell, and the middle of a mid-luminance teal is a dead zone — alpha 0.52 reaches 3.5:1 in dark and 2.9:1 in cyberpunk, so no ink passes AA there. Hence `--dv-seq-1..7` living in the light half of the range, and one theme-invariant ink, `--dv-cell-ink`.
- `--dv-axis` deviates from `--border-color` on purpose: a hairline divides surfaces, where 1.5:1 is fine, but a chart axis is a graphical object with no text alternative, so 1.4.11 asks for 3:1. Same reasoning for `--dv-label`, which is not `--text-muted` — that fails 4.5:1 on `--background-tertiary`, where volta's tick labels sit.
- `--dv-bad` is red rather than the coral action accent, and the two stay visibly distinct on purpose: a chart that warns is not a chart that invites a click. Keeping it in the `--dv-*` namespace means it can never be reached for as a button colour.
- Canvas (`bayesian`) cannot be recoloured by CSS. `demo-theme.js` exposes `demoTokens()`, which returns the *specified text* of a custom property — so **no `--dv-*` may contain `var()` or `color-mix()`**, or that text reaches `ctx.strokeStyle` unparsable. Enforced by the test.
- Two deliberate deviations from the prose scale: the base is 14px/1.5 rather than the site's 18px/1.6 (demos are dashboard-density panels in fixed-height iframes, and the site size clips every embed), and Cormorant is not loaded — demo headings are Rubik.
- Data colours reach the DOM through classes (`seq-3`, `cat-7`, `dv-s1`), never inline styles, so they re-resolve on a theme change with no JavaScript. Volta's 133 SVG presentation attributes were replaced by classes for the same reason, and so that "no colour literal in the demo HTML" is a claim a test can check.

## Canvas layer (homepage hero)

`/` and `/en/` render their hero and role gate as a transform layer over real
DOM: `.canvas-viewport` (100vh, `overflow: hidden`) → `.canvas-world`
(`translate(--vp-tx, --vp-ty) scale(--vp-k)`, origin `0 0`) → dot grid +
`aria-hidden` sketch SVG + `.canvas-nodes` holding the actual `<h1>`, `<p>`, `<a>`.

- Board is 1440×900; node rects live in `src/lib/canvas-layout.ts` and drive both
  the stylesheet and the DOM.
- Frames are generated by `src/lib/sketch.ts` (seeded per node id, deterministic,
  inlined at build). No runtime dependency.
- Zoom range 0.6–2.2. Wheel scrolls the page; zoom is Cmd/Ctrl+wheel, the
  on-screen buttons, or `+` / `-` / `0`.
- Below 900px the whole layer goes static and the nodes flow in reading order —
  the canvas is progressive enhancement, not a requirement.
- Colour is token-only: grid at `--wallpaper-line`, frames at `--border-color`,
  interactive strokes and focus at `--border-active`. No `--dv-*` on anything
  interactive.

## RPG map (homepage nav)

`/` and `/en/` carry a second navigation surface below the hero: `src/components/HomeRpgMap.astro`
renders one `<ul>` holding every section in `src/lib/sections.ts` except `home` (the reader is
standing on it), plus «Найм», which stays a `<slot>` so `HomeNewTab` keeps its literal
`class="nt-hire"` markup.

- `src/lib/rpg-map.ts` declares the flat board: `MAP_COLS`/`MAP_ROWS` (4×4) and each location's `col`/`row`,
  which the stylesheet writes straight into `grid-column`/`grid-row`. The flat grid is what the server
  renders, and it is the whole navigation when the graph is off.
- The flat board is a matrix of **compact buttons** (owner's call, 2026-11-28: «разделы компактными
  кнопками»): one line per destination — icon, name, count — in a pill at `--radius-full`, with the
  columns capped by the board's own `min(100%, 56rem)` so the heading, the switch and the buttons share
  one column. The two-line flavour did not disappear: it is the button's `title`. «Найм» is the widest
  button (two cells of the plan) and follows the same pill: eyebrow, headline and the arrow on one row.
- The 3D state is a graph of the sections, not a camera over the grid (owner's call, 2026-11-28: «чтобы
  понимать как связаны разделы»). Three files own it, split the way `graph.ts`/`graph-data.ts` already are:
  `src/lib/rpg-graph.ts` (pure: edge model, Fibonacci two-shell layout, `project()`), `rpg-graph-data.ts`
  (build-time: the real cross-links from `link-index`, so an edge labelled «N перекрёстных ссылок» is a
  count) and `rpg-graph-client.ts` (drag-to-orbit, loaded on first toggle). SSR and the browser call the
  same `project()` at the same `CAMERA`, so the drawn view and the rotating one cannot disagree.
- Every edge has a mechanism. `link` edges come from counted cross-links between entries; `composition`
  edges name the page that is built from another section's collection (`/graph/`, `/explorer/`,
  `/topics/`, `/demos/`, `/talks/`); `navigation` edges are `/navigation/`, which is rendered from
  `SECTIONS` itself. Each carries a one-line `why`, printed in the node's hover card, and
  `tests/lib/rpg-graph.test.ts` reads the named page off disk — an edge cannot outlive its mechanism.
- No three.js, no WebGPU: nodes are the same `<li>` links translated by `left`/`top`/`scale`, edges are
  `<line>`s in one `viewBox="0 0 100 100"` SVG. The only JavaScript is the 2.1 KB orbit chunk, imported
  dynamically on the first toggle and therefore absent from the homepage's initial JS —
  `docs/spec-homepage-performance.md` (decision 2026-09-20) keeps 3D out of the Lighthouse window.
- 3D is opt-in, and SSR ships the flat grid. `#rpg-3d` is a `visually-hidden` checkbox and the switch is
  labelled **«Граф» / «Graph»** (renamed from «Включить 3D» on 2026-11-28: the label names the view, not
  the technique); the stylesheet reads its `:checked` state through `:has()` on the nav, so the switch
  itself costs no JavaScript. The whole 3D block sits inside `@supports selector(:has(*))` and
  `@media screen and (min-width: 761px) and
  (prefers-reduced-motion: no-preference) and (forced-colors: none)`, and the switch is hidden wherever
  that gate fails — a phone, a reader who asked for less motion, a forced-colours mode and a print keep
  the flat grid instead of showing a control with no effect.
- The graph reads as a constellation: nodes are accent-ringed circles with a radial tint, the edge layer
  carries one `drop-shadow` halo, and a radial nebula sits under the sphere. Line thickness follows `--w`
  over `1 + 2.4·w` px, so the three kinds are separable by eye: a `navigation` spoke is texture at
  ~1.3 px, a counted cross-link reaches ~3.3 px. Depth is the fade `0.42 → 1` across the camera's scale
  span, and it sits on the **circle** (`.rpg-card`), not on the node box: at 0.42 the label went under
  4.5:1 in the back of the sphere, and a graph whose names vanish is a scatter plot. `.is-dim` — the
  hover step-back — keeps a 0.55 floor for the same reason. Hovering or focusing a node lights its own
  edges and steps every other node down (`data-lit`/`data-dim` on the lines, `.is-dim` on the nodes — set
  by `rpg-graph-client.ts`, styled here), because reading one section's relations is the entire point of
  the view. `--text-accent` stays under 15% of the surface: the glow is a shadow, not a fill.
- Three dash patterns mean nothing without a key, so a legend sits under the scene — three chips, each a
  short dash drawn with its edge's own pattern and colour, plus a count computed from `graph.edges` (never
  typed in). It shares the 3D block's media/`@supports` gate, so a phone and a reduced-motion reader get
  neither a graph nor a legend for one.
- The layout is deterministic, not simulated: `seedSectionGraph()` puts the root (`navigation`) at the
  origin and the rest on two shells by degree, spread with the golden angle, at `CAMERA` yaw 0.55 /
  pitch 0.28 / focus 9 and `SPREAD` 16% per world unit. Two pure passes then make it readable:
  `relaxPoints()` pushes overlapping circles apart in the world's x/y plane (target gap 1.15 radii,
  fixed pair order, no randomness — measured at the default camera only; a drag can overlap two nodes
  again and that is accepted), and `fitPoints()` scales and centres the world points so the drawn circles
  fill 92% of the scene box, iterated because the perspective divide is not linear. A force simulation
  would have made the built HTML untestable and the picture different on every build. The drag is
  decoration in the literal sense: no destination is reachable only by rotating, so the arrow keys keep
  scrolling the page.
- «Найм» takes the top seat of the seed (owner's call, 2026-11-29): `seedSectionGraph()` swaps its
  coordinates with `repo-audit`, so the page's primary ask is the first node the eye lands on. A swap,
  not an override — both stay on declared shells and the permutation keeps the layout deterministic.
- The hover card is `pointer-events: none` and counter-scaled against the node's depth scale — it hangs
  below a node and would otherwise swallow the hover and the click of whatever sits behind it. It opens
  on `:hover` and on `:focus-within`, so it is reachable from the keyboard through the node's own link.
- Known limit, accepted: the flat button is one line, so a long flavour string lives only in `title`
  (the full text stays in the DOM for assistive tech, not on screen). The 3D layer itself is
  media-gated below 761px, so 200% zoom on a desktop drops out of 3D into the flat board, where the
  buttons wrap.
- Colour is token-only: `--gradient-surface`, `--border-color` / `--border-active`, `--text-normal`,
  `--text-muted`, `--text-accent`, `--shadow-color`, with `--space-*` and `--radius-*` for geometry. No
  new hex — `src/lib/brand.ts` stays the single source — and no `--dv-*` on a tile, because every tile
  is an affordance.
- Below 761px the board folds to two columns and the explicit cells are released (`grid-column: auto`)
  so tiles flow in reading order, and the switch hides: a projected sphere of thirteen nodes is
  unreadable at phone width.
- `tests/lib/rpg-map.test.ts` binds the flat plan: no two locations share a cell, none falls outside the
  declared grid, DOM order matches the plan, both locales are named, and whichever tile prints a count
  prints a real one (projects against the CV-bound token, terms and posts against the collections). The
  coverage check carries a mutation control — a hypothetical 15th section is reported missing, so the
  check can go red.
- `tests/lib/rpg-graph.test.ts` binds the graph: endpoints are registry sections, no self- or duplicated
  pairs, every node has an edge, `navigation` reaches all of them, the layout is a function of its
  input, the projection is periodic and keeps every node inside the scene box, and each declared edge's
  mechanism is found in the file that builds it. `tests/built/homepage-graph.test.ts` re-reads `dist/`:
  the payload matches the drawn lines, every node is still a real href, and the orbit chunk is not on
  the page's critical path. `bun run verify:home-graph` drives a browser for what markup cannot show —
  the drag rotates, a click still navigates, no console errors.
- `tests/built/homepage-gate.test.ts` binds the built page: the `<nav data-rpg-map>` block must carry a
  link for every `SECTIONS` entry except `home`, so a section cannot fall off the board without the
  gate failing.

## Do's and Don'ts

- Don't put a `--dv-*` token on anything interactive — dataviz colour is information, and the coral action accent only stays at 10% if it keeps the affordances to itself.
- Don't ship a theme color that fails WCAG AA contrast against both the page background and the card surface — enforced by the contrast-gate hook.
- Don't use the accent as link text on a light card unless it passes AA; a vivid accent that works as a button fill often fails as link text.
