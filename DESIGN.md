---
version: alpha
name: Personal Projects Portfolio
description: Bilingual (RU/EN) portfolio for a product/data analyst — a three-theme system (Zed One Dark Pro by default, cream paper, TokyoNight Moon), one blue action accent per theme, a single system Menlo monospace stack for display, body and code, and a grouped project board.
colors:
  # 60% — dominant surfaces
  background-primary: "#23272e"
  background-secondary: "#1e2227"
  background-tertiary: "#2c313a"
  card-background: "#1e2227"
  surface-secondary: "#2c313a"
  interactive-normal: "#2c313a"
  interactive-hover: "#3e4452"
  code-background: "#1e2227"
  table-header-background: "#1e2227"
  # 30% — neutral text + hairlines
  text-normal: "#abb2bf"
  text-muted: "#949aa5"
  border-color: "#3e4452"
  border-active: "#61afef"
  blockquote-border: "#3e4452"
  table-border: "#3e4452"
  # 10% — accent + action
  text-accent: "#61afef"
  text-accent-hover: "#74ade8"
  accent-ink: "#23272e"
  button-bg: "#171717"
  button-bg-hover: "#2e2e2e"
  button-ink: "#f8f2da"
  # information ink — never interactive
  text-accent-dataviz: "#56b6c2"
  text-accent-figure: "#fe4e02"
  kg-core-articles: "#8d82ff"
  # picture regime + chrome
  cream-surface: "#f8f2d8"
  banner-ink-deep: "#0a0070"
  wallpaper-line: "rgba(171, 178, 191, 0.10)"
  shadow-color: "rgba(0, 0, 0, 0.45)"

typography:
  display-hero:
    fontFamily: '"Menlo", Monaco, "Courier New", monospace'
    fontSize: clamp(2.5rem, 2.5rem + 0.6vw, 3rem)
    fontWeight: 700
    lineHeight: 1.05
    letterSpacing: -0.03em
  section-h2:
    fontFamily: '"Menlo", Monaco, "Courier New", monospace'
    fontSize: clamp(1.9rem, 2.3vw, 2.4rem)
    fontWeight: 700
    lineHeight: 1.1
  page-title:
    fontFamily: '"Menlo", Monaco, "Courier New", monospace'
    fontSize: clamp(2.5rem, 2.5rem + 0.6vw, 3rem)
    fontWeight: 700
    lineHeight: 1.05
    letterSpacing: -0.02em
  prose-h1:
    fontFamily: '"Menlo", Monaco, "Courier New", monospace'
    fontSize: clamp(2.5rem, 2.5rem + 0.6vw, 3rem)
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: -0.02em
  prose-h2:
    fontFamily: '"Menlo", Monaco, "Courier New", monospace'
    fontSize: clamp(1.375rem, 1.1rem + 0.9vw, 2rem)
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: -0.015em
  prose-h3:
    fontFamily: '"Menlo", Monaco, "Courier New", monospace'
    fontSize: clamp(1.125rem, 1.02rem + 0.35vw, 1.375rem)
    fontWeight: 700
    lineHeight: 1.25
  prose-h4:
    fontFamily: '"Menlo", Monaco, "Courier New", monospace'
    fontSize: 1rem
    fontWeight: 600
    lineHeight: 1.6
    letterSpacing: 0.04em
  card-title:
    fontFamily: '"Menlo", Monaco, "Courier New", monospace'
    fontSize: 1.25rem
    fontWeight: 600
    lineHeight: 1.5
  body:
    fontFamily: '"Menlo", Monaco, "Courier New", monospace'
    fontSize: 1.125rem
    fontWeight: 400
    lineHeight: 1.5
  prose:
    fontFamily: '"Menlo", Monaco, "Courier New", monospace'
    fontSize: 1.125rem
    fontWeight: 400
    lineHeight: 1.6
  body-sm:
    fontFamily: '"Menlo", Monaco, "Courier New", monospace'
    fontSize: 0.9375rem
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: '"Menlo", Monaco, "Courier New", monospace'
    fontSize: 0.8125rem
    fontWeight: 400
    lineHeight: 1.4
  micro-label:
    fontFamily: '"Menlo", Monaco, "Courier New", monospace'
    fontSize: 0.72rem
    fontWeight: 500
    lineHeight: 1.3
  button:
    fontFamily: '"Menlo", Monaco, "Courier New", monospace'
    fontSize: 0.9rem
    fontWeight: 500
    lineHeight: 1.2
  mono:
    fontFamily: '"Menlo", Monaco, "Courier New", monospace'
    fontSize: 1em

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
  page-gutter: 1.25rem
  content-max: 1180px
  prose-measure: 66ch

components:
  button-primary:
    background: "{colors.button-bg}"
    background-hover: "{colors.button-bg-hover}"
    textColor: "{colors.button-ink}"
    typography: "{typography.button}"
    rounded: "{rounded.md}"
    padding: "{spacing.3} {spacing.5}"
    border: "1px solid transparent"
  button-secondary:
    textColor: "{colors.text-accent}"
    borderColor: "{colors.text-accent}"
    typography: "{typography.button}"
    rounded: "{rounded.md}"
    padding: "{spacing.3} {spacing.5}"
  button-demo:
    backgroundColor: "color-mix(in srgb, {colors.text-accent} 12%, transparent)"
    textColor: "{colors.text-accent}"
    borderColor: "color-mix(in srgb, {colors.text-accent} 40%, transparent)"
    typography: "{typography.button}"
    rounded: "{rounded.md}"
  nav-cta:
    backgroundColor: "{colors.cream-surface}"
    textColor: "{colors.background-primary}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    padding: "{spacing.2} {spacing.4}"
  card:
    backgroundColor: "{colors.card-background}"
    textColor: "{colors.text-normal}"
    borderColor: "{colors.border-color}"
    rounded: "{rounded.xl}"
    padding: "{spacing.6}"
  card-hover:
    borderColor: "color-mix(in srgb, {colors.text-accent} 30%, transparent)"
    shadow: "0 20px 40px color-mix(in srgb, {colors.shadow-color} 60%, transparent)"
    transform: "translateY(-6px)"
  badge:
    backgroundColor: "color-mix(in srgb, {colors.text-accent} 8%, transparent)"
    textColor: "{colors.text-accent}"
    borderColor: "color-mix(in srgb, {colors.text-accent} 20%, transparent)"
    rounded: "{rounded.full}"
    padding: "{spacing.2} {spacing.4}"
  input:
    backgroundColor: "{colors.background-tertiary}"
    textColor: "{colors.text-normal}"
    borderColor: "{colors.border-color}"
    rounded: "{rounded.md}"
    padding: "{spacing.3} {spacing.4}"
    fontSize: 1rem
---

# Personal Projects Portfolio — DESIGN.md

This file is the design contract for the site. An agent reading it should be able to add
a page, a card, a chart or a button that looks and behaves like the rest of the site
without reading `global.css` first.

**Read order.** §Visual Theme & Atmosphere → §Color Palette & Roles → §Typography →
§Layout → §Components. Everything after that is depth for a specific surface.

**Source of truth.** The palette and the hexagon geometry live in `src/lib/brand.ts`;
the CSS custom properties live in `src/styles/global.css` (three theme blocks) and
`src/styles/prose.css` (reading layer). Mechanisms bind the two: `tests/lib/brand.test.ts`
(token parity), `.claude/hooks/contrast-gate.js` (WCAG AA on every edit to `global.css`),
`tests/lib/gradient-tokens.test.ts`, `tests/lib/demo-tokens.test.ts`,
`tests/lib/body-type-scale.test.ts`, `tests/lib/typography-scale.test.ts`. If this document
and a mechanism disagree, the mechanism wins and this document is the bug.

**Three themes, one token set.** Dark (default), light, cyberpunk. Every component reads
semantic tokens only; no component may own a hex. A change that hardcodes a colour in a
component is a defect even if it looks right in one theme.

**The two dark themes are editor palettes, read from the editors themselves.** Dark is
Zed's **One Dark Pro**; cyberpunk is Neovim's **TokyoNight Moon**. Both were ported from
the trainer app (`interview-prep/src/styles/tokens.css`, commit `8e71818`), which read them
out of the live configs rather than from memory. Light is the site's own cream paper and was
already the shape the trainer inherited. Consequence worth knowing before editing: these
palettes are *not* brand colours and they are not bound by `src/lib/brand.ts` — only the
light accent (sienna) and the picture regime still are. AA is enforced by the contrast gate,
which is the stronger contract anyway.

**Visual companion.** `preview.html` renders the palette, type scale, buttons, cards, inputs,
spacing and elevation by *linking* `src/styles/global.css`, `prose.css` and `filter-bar.css`
rather than copying values, so it cannot drift from the tokens. Its contrast table is computed
in the browser from the live tokens; the two seams it will show — One Dark's 1.54:1 border
and TokyoNight's 1.56:1 — are the recorded exception, not a defect in the preview.

---

## Contents

1. [Visual Theme & Atmosphere](#visual-theme--atmosphere)
2. [Color Palette & Roles](#color-palette--roles)
3. [Typography Rules](#typography-rules)
4. [Layout Principles](#layout-principles)
5. [Component Stylings](#component-stylings)
6. [Signature Surfaces](#signature-surfaces)
7. [Depth, Elevation & Motion](#depth-elevation--motion)
8. [Shapes](#shapes)
9. [Do's and Don'ts](#dos-and-donts)
10. [Responsive Behavior](#responsive-behavior)
11. [Agent Prompt Guide](#agent-prompt-guide)
12. [Appendix — Design History](#appendix--design-history)

---

## Visual Theme & Atmosphere

A bilingual (RU/EN) personal portfolio for a product/data analyst, built with Astro and
deployed to GitHub Pages. The design language is a three-theme system: by default Zed's
One Dark Pro (a neutral editor canvas, panel-toned cards, the theme's blue action accent),
light cream paper with a sienna accent, and TokyoNight Moon for cyberpunk. Every theme keeps
stepped surface roles and reserves one accent for interactive semantics. Projects are
presented as a filterable board grouped by track; the homepage is a new-tab surface built
around an RPG-style map of the site's sections. The reading surfaces are editorial — one system monospace stack
(`"Menlo", Monaco, "Courier New", monospace`) over a 66-character measure.

The site is **not** a dashboard of numbers. It is an argument: hypothesis → experiment →
metric → growth. The visual system carries that argument by keeping decoration quiet
(gradients, one glow, one dot grid) and letting measured figures, case text and the board
do the work.

### Atmosphere in one line

Something between a technical notebook and a printed report: a quiet editor ground, neutral
ink, monospace (Menlo) titles, flat cards held by a seam, and one blue thing per screen that
you can click.

### Key characteristics

- **An editor canvas, not a filled colour field.** The dark page is Zed's One Dark Pro
  canvas `#23272e`. A card is the panel tone `#1e2227` — *darker* than the buffer it sits
  on — and the `#3e4452` seam, not the card fill, is what carries the card edge.
- **One accent, semantic.** The theme's blue (`#61afef` on One Dark, `#82aaff` on
  TokyoNight, `#a8331a` sienna on cream) means "this is interactive". It is never a
  content fill, never a chart colour, never a decoration. Images, charts and results have
  their own ink families.
- **System monospace for the site's own UI.** One Menlo stack
  (`"Menlo", Monaco, "Courier New", monospace`) carries display, body and code, and the
  site's own styles declare no `@font-face`. Exceptions that still load webfonts sit outside
  that contract: KaTeX math, iframe-embedded diagrams/demos and `/repo-audit/`. Hierarchy
  comes from size, weight and tracking, not a second face.
- **Flat elevation.** Cards rest on the page with a hairline. Shadow appears only on hover
  or in overlays; there is no ambient drop-shadow layer.
- **Everything is a card, and every content card is the same card.** One recipe
  (`--card-padding`, `--card-radius`, `--gradient-surface`, 1px border) serves project,
  article and dashboard cards.
- **Progressive enhancement is a design rule.** The board, the hero shader, the RPG graph
  and the demo boards all have a no-JS or reduced-motion state that is a complete page, not
  a fallback notice.

### Design principles

1. **One accent = one meaning.** Coral is action. Teal is information. Orange is a measured
   result. If a new element needs a fourth meaning, it gets a neutral, not a hue.
2. **Contrast is measured, never eyeballed.** Every text/background pair is bound to a gate;
   a value that cannot be measured (gradients, blend-mode layers) gets its own test or is
   not shipped.
3. **One role, one size.** Body prose is 1.125rem everywhere it appears. Cards are 16px
   radius everywhere. A second value for the same role is drift, not hierarchy.
4. **Decorate with structure, not with colour.** Density, rules, stepping and type weight
   carry hierarchy. Colour carries meaning.
5. **The reader's preferences win.** `rem` over `px`, `prefers-reduced-motion`,
   `prefers-contrast`, `forced-colors` and print each have a real branch.

### Surfaces at a glance

| Surface | Route | What makes it itself |
|---|---|---|
| Home (new-tab) | `/`, `/en/` | Sticky bar with portrait/clock, WebGPU aurora ground, AJTBD bento, RPG map |
| Project catalogue | `/projects/`, `/en/projects/` | Four lenses: grouped board, cards, rows, table |
| Case study | `/projects/<slug>/` | 66ch prose, article meta strip, fitted dashboard frame |
| Writing archive | `/writing/`, `/en/writing/` | Row list, metadata gutter, no card track |
| Demos hub | `/demos/` | Full-bleed catalogue + standalone boards |
| Knowledge graph | `/graph/` | Bleed layout, categorical dataviz palette |
| Personal layer | `/whois/`, `/value/`, `/work-with-me/` | Same tokens, denser proof blocks |

---

## Color Palette & Roles

### Semantic tokens — all three themes

The frontmatter carries the dark (default) values. Light and cyberpunk re-map the same
names; a component never needs to know which theme is active.

#### 60% — dominant surfaces

| Token | Dark | Light | Cyberpunk |
|---|---|---|---|
| `--background-primary` | `#23272e` | `#f4efca` | `#222436` |
| `--background-secondary` | `#1e2227` | `#ffffff` | `#1e2030` |
| `--card-background` | `#1e2227` | `#f8f2da` | `#1e2030` |
| `--background-tertiary` | `#2c313a` | `#f4f4f5` | `#2f334d` |
| `--surface-secondary` | `#2c313a` | `#ece4bb` | `#2f334d` |
| `--interactive-normal` | `#2c313a` | `#f4f4f5` | `#2f334d` |
| `--interactive-hover` | `#3e4452` | `#e4e4e7` | `#3b4261` |
| `--code-background` | `#1e2227` | `#f4f4f5` | `#1e2030` |
| `--table-header-background` | `#1e2227` | `#f4f4f5` | `#1e2030` |

**The step runs downward on both dark themes and upward on light.** One Dark is a *buffer*
metaphor: the page is the editor canvas `#23272e`, a card is the panel tone `#1e2227`, the
well is the active line `#2c313a`, and the hover is the theme's own seam `#3e4452`. TokyoNight
runs the conventional upward step from its night-blue page `#222436`. The card fill is only
1.07:1 against the One Dark page and 1.05:1 in cyberpunk, which is why the hairline — not the
fill — carries the card edge there, exactly as it did on the indigo ground.

Light's `--surface-secondary` is warmed to `#ece4bb` (the trainer's port): the cool zinc
`#d4d4d8` read as a grey band wedged into the paper. `--border-color` stays zinc — see below.

#### 30% — neutral text and hairlines

| Token | Dark | Light | Cyberpunk |
|---|---|---|---|
| `--text-normal` | `#abb2bf` | `#18181b` | `#c8d3f5` |
| `--text-muted` | `#949aa5` | `#52525b` | `#99a3cc` |
| `--border-color` | `#3e4452` | `#84848b` | `#3b4261` |
| `--border-active` | `#61afef` | `#a8331a` | `#82aaff` |
| `--blockquote-border` | `#3e4452` | `#d8cf9f` | `#3b4261` |
| `--table-border` | `#3e4452` | `#d8cf9f` | `#3b4261` |

`--text-normal` is body prose and headings. `--text-muted` is **metadata only** — dates,
tags, captions, breadcrumbs, footer, counts. The boundary is not "how important it feels":
a paragraph inside a card is still body text, so card descriptions, takeaways and snippets
take `--text-normal`. Measured, that is 7.03:1 versus 5.30:1 in dark.

The dark muted is One Dark's comment grey lifted one step: the source `#7f838c` measures
3.94:1 on the page and 4.21 on a card, under the 4.5 floor; `#949aa5` is 5.30 / 5.65 / 4.62
(page / card / well). Cyberpunk's muted is lifted further — TokyoNight's `#828bb8` is 3.72:1
on the well `#2f334d`, and this site binds every text token against `--surface-secondary`,
so it becomes `#99a3cc` (4.97 there).

The **borders are seams, not edges**: One Dark's `#3e4452` is 1.54:1 on the page, TokyoNight's
`#3b4261` is 1.56:1. That is those themes' own look — panels are separated by tone — so
controls that need a 3:1 boundary use `--text-muted`, never the border.

The light-theme control hairline is `#84848b`, not a zinc step: `#e4e4e7` measured 1.09:1 on
cream, so a control edge had no boundary (WCAG 1.4.11 wants 3:1). `#84848b` is the lightest
zinc that clears 3:1 on page, card, white and tertiary (3.19–3.71:1). This is the one place
the light theme deliberately differs from the trainer, which warms *all* four hairlines to
`#d8cf9f`: there the hairline is only a rule on paper; here the same token is the edge of the
search field and every outlined control, where cream-on-cream measures 1.35:1. The decorative
rules (`--table-border`, `--blockquote-border`) do warm.

#### 10% — accent, action, information

| Token | Dark | Light | Cyberpunk | Role |
|---|---|---|---|---|
| `--text-accent` | `#61afef` | `#a8331a` | `#82aaff` | Links, active nav, focus, borders |
| `--text-accent-hover` | `#74ade8` | `#8a2a16` | `#65bcff` | Hover ink |
| `--accent-ink` | `#23272e` | `#ffffff` | `#222436` | Ink on the accent **used as a fill** |
| `--button-bg` | `#171717` | `#171717` | `#c099ff` | Primary button fill |
| `--button-bg-hover` | `#2e2e2e` | `#2e2e2e` | `#fca7ea` | Primary button hover |
| `--button-ink` | `#f8f2da` | `#f8f2da` | `#222436` | Ink on the button fill |
| `--text-accent-dataviz` | `#56b6c2` | `#0d7377` | `#4fd6be` | Charts only — never a control |
| `--text-accent-figure` | `#fe4e02` | `#f24a00` | `#fe4e02` | Numbers stated as results |
| `--kg-core-articles` | `#8d82ff` | `#1400c3` | *inherits* `#8d82ff` | Graph core node |

Cyberpunk inherits `:root` for `--text-accent-figure` and `--kg-core-articles` (it declares
no override), so both are identical in dark and cyberpunk; only the light theme adapts them.

`--accent-ink` is not constant because the accent fill is not: the dark page ground on One
Dark's blue is 6.34:1, but the same ink on the light theme's sienna is 2.25:1 — under both
the text and the large-text floor — so light takes `#ffffff` (6.66:1). `--button-ink` cannot
serve here: in dark and light the button fill is a near-black neutral, in cyberpunk it is the
theme's magenta; the accent fill is blue/sienna. One token cannot describe both.

**The action accent is now theme-owned, not brand-owned.** `src/lib/brand.ts` still binds the
light accent (sienna) and the whole picture regime, but One Dark's `#61afef` and TokyoNight's
`#82aaff` belong to the editor palettes they come from — `tests/lib/brand.test.ts` deliberately
does not assert them, because asserting the old coral survived would invert the drift gate's
job. AA is still enforced, by the contrast gate.

`--text-accent-figure` is the one addition to the single-accent rule, and it is not a second
*action* accent: nothing clickable takes it. It separates "this is a measured result" from
"this is clickable". It is applied to display figures, to frontmatter strings via
`FigureText.astro`, and — at compile time — to figures inside case prose via
`figures-mdast.ts`. A bare count, year, date or identifier never takes it; the rule lives in
`src/lib/figures.ts`.

### Color Roles — 60-30-10

The palette is formalized against the 60-30-10 rule
(`docs/prd-palette-60-30-10.md`): 60% dominant surfaces, 30% secondary neutrals (text and
borders), 10% accent for interactive semantics. Every token maps to exactly one role;
`--code-background` and `--table-header-background` are aliases of the tertiary surface,
not separate colours.

Application budget: dominant 55–65% of any screen, secondary 25–35%, accent **≤15%**. The
accent is reserved for links, active nav, focus rings, `border-active`, accent bars and
badge pills — never as the fill of a content block.

The primary button **leaves** the accent bucket on purpose in dark and light: it takes the
neutral `#171717`, so it reads as *action*, not as decoration. On the One Dark page that fill
measures 1.28:1 against the ground, so the button is defined by its shape and cream label
rather than by fill contrast. On cream it clears 3:1 easily (15.41:1). Cyberpunk is the
exception and always was: its button is the theme's magenta `#c099ff`, the only saturated
fill in that palette, with the page ground as ink.

```
Dark       60% ▰▰▰▰▰▰▰▰▰▰  #23272e canvas     · 30% ▰▰▰▰▰  #abb2bf ink     · 10% ▰▰  #61afef blue    (button fill: #171717 neutral)
Light      60% ▰▰▰▰▰▰▰▰▰▰  #f4efca cream      · 30% ▰▰▰▰▰  #18181b zinc    · 10% ▰▰  #a8331a sienna  (button fill: #171717 neutral)
Cyberpunk  60% ▰▰▰▰▰▰▰▰▰▰  #222436 night blue · 30% ▰▰▰▰▰  #c8d3f5 ink     · 10% ▰▰  #82aaff blue    (button fill: #c099ff magenta)
```

Bar widths are illustrative; the measured audit is below.

### Color wheel & harmony

- **Dominant + accent = a split that still reads.** On One Dark the neutral canvas and the
  theme's blue sit far enough apart that the 10% accent reads as tension rather than as a
  neighbour of the dominant; on cream the sienna does the same. The mechanism is the same as
  it was with indigo + coral; the hue pair is now the editor's.
- **Secondary is near-achromatic.** Both dark themes carry a neutral ink family with no hue of
  its own, and the light theme keeps zinc. The one load-bearing exception is the dark seam
  (`#3e4452` / `#3b4261`): on a low-contrast ground a neutral hairline at ~1.5:1 is what lets
  the card edge read as a seam at all.
- **Dark ≈ monochrome.** One family of surfaces — canvas, panel, well, seam — with the accent
  reserved for the 10%. The page reads as an editor buffer, not as a filled colour field.
  That is the largest deliberate change from the indigo era.
- **Cyberpunk ≈ the deliberate break.** Night blue instead of neutral black, a magenta button
  fill, the theme's own violet for the threshold line. It is still the documented exception,
  not palette drift.
- **The rule is a guide; contrast is the law.** Deviations are recorded here and in the
  PRD; the contrast gate is non-negotiable.

### Contrast Verification

WCAG AA is bound to a mechanism: `.claude/hooks/contrast-gate.js` is a PostToolUse guard
that checks all three themes and blocks an edit to `global.css` whose text/accent pair drops
below AA (4.5:1 text, 3:1 non-text). The table below is the hand-kept mirror of the gate.

| Pair | Dark | Light | Cyberpunk | Gate |
|---|---|---|---|---|
| text-normal / bg-primary | 7.03:1 | 15.22:1 | 10.26:1 | hook |
| text-muted / bg-primary | 5.30:1 | 6.64:1 | 6.16:1 | hook |
| text-accent / card-background | 6.77:1 | 5.93:1 | 7.01:1 | hook |
| `--button-ink` / button-bg | 15.97:1 | 15.97:1 | 6.73:1 | hook |
| button-bg / bg-primary (3:1) | 1.20:1 | 15.41:1 | 6.73:1 | measured, not gated |
| border-active / bg-primary (3:1) | 6.34:1 | 5.72:1 | 6.66:1 | hook |
| border-color / bg-primary (3:1) | 1.54:1 | 3.19:1 | 1.56:1 | measured, not gated |

Two margins are worth naming: `--text-muted` in cyberpunk at 4.97:1 on the well (its
TokyoNight source `#828bb8` was 3.72 there, under the floor), and the One Dark seam at
1.54:1 — a seam by design, which is why every control that needs a boundary takes
`--text-muted` instead.

Gradients are the one surface the hook cannot see (it resolves solid hex and single-level
`var()`, and skips gradient backgrounds). `tests/lib/gradient-tokens.test.ts` binds that
gap: it parses every `--gradient-*` token per theme, rejects a stop that is not an existing
token or `transparent`, and composites the ramp at 0/25/50/75/100% over the surface it
replaces, asserting the text token there holds AA. The narrowest margin is the light-theme
hero under `--text-accent` at 4.93:1 — raising that tint past ~11% turns the gate red.

### Measured area audit

`scripts/audit-palette-coverage.mjs` (Playwright + pngjs) screenshots `/` at three widths
in all three themes and classifies each pixel to the nearest palette hex (Euclidean RGB,
Δ≤25) into a 60/30/10 bucket. Re-run 2026-10-20: dominant 93.8–97.3%, secondary 2.5–5.4%,
accent 0.2–0.8%, `other` 1.3–6.2%. Evidence class: **Verified** (real rendered pixels).

Read that with the classifier in hand: on a near-neutral page much of the page's own wash
falls into the 30% bucket, and on a saturated ground almost every surface pixel classifies
as dominant. The budget the rule actually protects — accent ≤15% — is met with two orders
of magnitude to spare. Treat the 55–65% row as *not meaningful on a saturated-canvas theme*
until the classifier is normalised (per-role hue distance, not one global threshold).

**Method caveat, stated rather than hidden:** the earlier run's light and cyberpunk rows
moved from ~63/35/2 to ~97/3/0.3 without their palettes changing, so the previous
"PASS across all nine combinations" claim is not reproducible and should not be relied on.
The 2026-10-20 run is the single consistent baseline. Screenshots + `summary.json` →
`reports/palette-audit/`.

### Themes

The default (dark) values live in the frontmatter. Light and cyberpunk re-map the same
semantic tokens; `--shadow-color` is the clearest expression of each theme's temperature:

- **Dark** `rgba(0, 0, 0, 0.4)` — a real shadow on a filled ground.
- **Light** `rgba(0, 0, 0, 0.08)` — a paper shadow.
- **Cyberpunk** `rgba(255, 133, 105, 0.15)` — an accent-tinted glow.

Cyberpunk keeps the dark theme's accent so accent-tint recipes (badges, facets, counts)
pass contrast on both; only the button fill differs — cream with near-black ink.

`localStorage['theme']` is the state. Demos are same-origin browsing contexts, so a write in
the parent fires a `storage` event inside an iframe; no parent-side code is needed.

### Brand source of truth

`src/lib/brand.ts` holds the palette and the hexagon geometry that the site and the OG
banners share. The pixel banner renderer (`scripts/lib/pixel-og.mjs`) derives an eight-step
`RAMP` from these tokens — `#0a0070` shadow → `#f8f2d8` paper — and every banner pixel is
quantised to it.

| Export | Value | Where it lands |
|---|---|---|
| `BRAND_BLUE` | `#1400c3` | the banner/CV marketing surface and banner ink on cream — no longer a site ground |
| `ACCENT_ON_TEAL` | `#ff8569` | retired site accent: kept for the banner/CV history and the figure-ink note, bound to no theme token |
| `ACCENT_ON_TEAL_LIGHT` | `#a8331a` | `--text-accent` (light) |
| `ACCENT_ON_BLUE` | `#fe4e02` | retired as a banner accent — 2.96:1 on cream |
| `BUTTON_FILL` | `#171717` | `--button-bg` (dark + light) |
| `BUTTON_FILL_HOVER` | `#2e2e2e` | `--button-bg-hover` |
| `BUTTON_INK` | `#f8f2da` | `--button-ink` |
| `CREAM` | `#f4efca` | `--background-primary` (light) |
| `CREAM_SURFACE` | `#f8f2d8` | every picture: hero SVGs and all banners |
| `BANNER_INK` | `#1400c3` | banner text on cream — 10.28:1 |
| `BANNER_INK_DEEP` | `#0a0070` | banner values and emphasis — 14.98:1 |
| `BANNER_MUTED` | `#5b4fc4` | banner secondary labels — 5.56:1 |
| `BANNER_ACCENT` | `#b8431f` | banner rules, rings, hexes — 4.84:1 |

`global.css` is hand-written; agreement with `brand.ts` is enforced by
`tests/lib/brand.test.ts`, which parses the `:root`, `[data-theme="light"]` and
`[data-theme="cyberpunk"]` token blocks and fails on any divergence. Banner generators
import the same module, so there are no bare brand hexes outside it.

**Scoped exceptions** (raw hex outside the token system, by technical necessity — not
palette drift):

- `Base.astro` `theme-color` meta + `THEME_COLORS` map — meta content cannot be a CSS
  variable; values mirror the dominant 60% per theme.
- `graph.ts` — the knowledge graph uses a categorical dataviz palette (~20 hues), a
  separate domain from the UI palette.
- `demo.css` — `public/` is copied verbatim and cannot `@import` from `src/styles/`, so the
  demo tokens are restated and `tests/lib/demo-tokens.test.ts` compares them.

### Pictures — the cream image regime

Contract and measured tables: `design-plans/cream-image-regime.md`.

Two audiences, one surface. The **hero illustrations** (`public/images/*.svg`, 32 files, one
per project cover) are hand-authored, so their hexes live in the files; the **banners**
(`public/images/og/*.png`) are generated by scripts that import `brand.ts`. Both paint
`#f8f2d8` and both carry dark ink. A picture cannot inherit a theme: an `<img>` is one set
of pixels in all three themes, so its palette has to be legible on its own surface.

Illustration inks (measured on `#f8f2d8`): primary `#0f2a2b` 13.48:1, muted `#4a6b69`
5.19:1, accent ink `#a8331a` 5.92:1, accent fill `#ff8569` with `#0f2a2b` on top 6.36:1,
data-only accent fill `#d2573a` 3.62:1. The old light inks (`#e4e4e7`, `#a1a1aa`, `#c9d6d5`,
`#8aa3a2`, `#5f7a79`) measure 1.1–2.4:1 on cream and are banned.

`tests/lib/illustration-palette.test.ts` is the ratchet: the 1200×600 surface rect must be
`CREAM_SURFACE`, every `<text>` must declare an allowlisted ink, no `font-size` may fall
below 22 units, and no retired hex may survive anywhere in the file. On cream, `#ff6643`
(the old coral) measures 2.58:1 — which is why it is gone rather than left as a stroke
nobody re-measured.

The **22-unit type floor** exists because a cover is also a thumbnail: at the board-card
width (`clamp(260px, 38%, 420px)`) it renders at ~0.32×, so 22 units land at 7px and
anything smaller is texture rather than a label. `streamlit.svg` was rebuilt for this
reason — it had 13/15px labels that arrived at 3–4px.

Geometry is untouched: `viewBox="0 0 1200 600"` keeps the 2:1 frame (LHCI
`image-aspect-ratio`), and every filename stays put, because `hero:` frontmatter, the LCP
preload and `tests/built/homepage-lcp.test.ts` bind them (volta's case page leads with its
board, so that page deliberately preloads no hero). The hero is also no longer cropped:
`.hero-image` caps width at 720px with `object-fit: contain` instead of capping height at
400px with `cover`, which had sliced 85 SVG units off the top and bottom — enough to cut
axis labels off ten of the covers.

The pixel banner is built on a 240×126 grid of 5×5 px cells: drawn in that grid, rasterised
at `SS=4`, box-downsampled so each 4×4 square becomes one cell, quantised to `RAMP`, then
nearest-upscaled to 1200×630. Typography is the 5×7 bitmap font in
`scripts/lib/pixel-font.mjs` — `glyphRects()` merges each row of ink into `<rect>` runs, so
there is no `<text>`, no TTF and nothing to anti-alias. `renderPixelBanner()` gates the
result: `assertSource` checks the rasteriser canvas and a bare-surface corner,
`assertPalette` throws on any off-ramp pixel, `assertBlocks` throws on any non-uniform 5×5
block. Font-set generators keep `assertContrast()` (4.5:1 text, 3:1 large text).

---

## Typography Rules

### Families

1. **Menlo stack** (`"Menlo", Monaco, "Courier New", monospace`) — one face for display,
   body, UI, labels, buttons, navigation and code. `--font-sans`, `--font-display` and
   `--font-mono` all resolve to this stack in `src/styles/global.css`, and the site's own
   styles declare no `@font-face` (pages do not load webfonts for their own UI). On macOS
   Menlo covers both Latin and Cyrillic (U+0410–044F); the `Courier New` / generic
   `monospace` fallback applies only on platforms without Menlo. Do not add a second family.
2. **Display and body share the stack.** Hierarchy comes from the size, weight and tracking
   table below, never from a second typeface. The previous self-hosted Rubik/Cormorant
   webfonts were removed from the site CSS in commit `051309c` (2026-12-25).
3. **We already ship webfont exceptions — keep them scoped, do not copy them into site
   UI.**
   - **KaTeX math** — `src/components/MathStyles.astro` imports `katex/dist/katex.min.css`
     (20 `@font-face` rules; woff2 files, one inline base64), mounted only on glossary pages whose
     term contains a formula.
   - **Embedded diagrams** — `src/components/ProjectDiagram.astro` renders
     `public/diagrams/*.html` in an iframe; those pages load Google Fonts Cormorant/Inter
     themselves.
   - **Standalone demo** — `public/demos/trino-federation/index.html` carries its own
     `@font-face` / Inter references.
   - **`/repo-audit/`** — references `/fonts/{inter,cormorant}-*.woff2` (files are emitted
     to `dist/fonts`).
   - **OG assets** — `scripts/og-fonts/` holds static Inter and Cormorant TTFs for the
     generated OG banners and graph image (`scripts/generate-graph-og.mjs`); these are
     render-time assets, not loaded by pages.

### Hierarchy

| Token / role | Size | Weight | Line-height | Tracking | Use |
|---|---|---|---|---|---|
| `display-hero` | `clamp(2.5rem, 2.5rem + 0.6vw, 3rem)` (40–48px) | 700 | 1.05 | -0.03em | Hero name, Menlo |
| `page-title` (h1) | same clamp | 700 | 1.05 | -0.02em | Page titles, Menlo (face set by the page component; size by the token) |
| `prose-h1` | same clamp | 700 | 1.2 | -0.02em | The `# Title` that opens a case body, Menlo |
| `section-h2` | `clamp(1.9rem, 2.3vw, 2.4rem)` (30–38px) | 700 | 1.1 | — | Display section headings, Menlo |
| `prose-h2` | `clamp(1.375rem, 1.1rem + 0.9vw, 2rem)` (22–32px) | 600 | 1.2 | -0.015em | Headings inside case/article prose, over a 1px rule |
| `prose-h3` | `clamp(1.125rem, 1.02rem + 0.35vw, 1.375rem)` (18–22px) | 700 | 1.25 | — | Sub-sections inside prose |
| `prose-h4` | `1rem` | 600 | 1.6 (inherited) | 0.04em, uppercase | Fourth level; uppercase is what keeps it distinct |
| `card-title` | `1.25rem` (20px) | 600 | 1.5 (inherited) | — | Project / article card titles |
| `body` | `1.125rem` (18px) | 400 | 1.5 | — | Default UI and card body |
| `prose` | `1.125rem` (18px) | 400 | 1.6 | — | Reading column (66ch) |
| `body-sm` | `0.9375rem` (15px) | 400 | 1.5 | — | Compact secondary text (notes, STAR values) |
| `label` | `0.8125rem` (13px) | 400 | 1.4 | — | Audience bar, fine metadata |
| `micro-label` | `0.72rem` (11.5px) | 500–600 | 1.3 | — | Badges, compact labels — the legibility floor |
| `button` | `0.9rem` (14.4px) | 500 | 1.2 | — | All button labels |
| `mono` | `1em` (inherits) | 400 | 1.5 | — | Code, tabular identifiers |

**The heading registry is intentionally two-level at page scale.** `--type-page-title` has a
minimum (2.5rem) strictly above the section maximum (2.4rem), so a page `<h1>` can never
compute smaller than the `<h2>` under it at any viewport. `tests/lib/typography-scale.test.ts`
freezes the count of `font-size` rules resolving to a page-title level; a component must not
restate a size for those selectors. Size the wrapper, not the heading, when a hero block
needs to scale.

### Prose rules

- **Measure is 66ch on both reading surfaces** — project pages and posts — set by
  `--prose-measure` in `src/styles/prose.css`. The two surfaces used to disagree (84 vs 72
  characters), which read as two type systems. 66ch sits in the centre of the comfortable
  45–75ch band.
- **Prose size is 1.125rem wherever prose appears.** Outside the Markdown layer the same
  value is named `--text-body`. The previous 16px / 16.8px / 15.2px spread was drift.
  Bound by `tests/lib/body-type-scale.test.ts`.
- **Ragged right, not justified.** `text-align: left`, `text-indent: 0`, `hyphens: manual`,
  `text-wrap: pretty`; paragraphs are separated by a 0.9em interval rather than a first-line
  indent. Justification at 66ch opened rivers in Russian text; a ragged edge removes the
  failure mode instead of compensating for it.
- **Headings inside prose are body ink, not the accent.** A column of accent-coloured headings
  spends the accent on navigation and leaves nothing louder for a link. The accent lives in
  the rule beside the heading.
- **Placeholders take `--text-muted`.** The UA default `#757575` measured 2.41:1 on the old
  dark panel — the only label an empty field has must clear AA. The current values are
  measured in the sections above.
- **Numbers stated as results** take `.figure` / `--text-accent-figure` at bold ≥18.75px.
  The size stays load-bearing even though One Dark's ground lifts `#fe4e02` to 4.50:1: the
  light theme's adaptation is 3.14:1, still large-text only, and one rule serves both.

### Type guardrails

- **`rem`, never `px`,** for type sizes. A hard `18px` on `body` throws away a reader's
  raised default.
- **No `-webkit-font-smoothing: antialiased`.** It thins glyphs, and this site's body text
  is light-on-dark — the one case where thinning costs legibility.
- **Do not go below `0.72rem`.** Badge and compact-label styles sat at 0.66–0.68rem
  (10.5–10.9px) before the floor was set.
- **Headings use `text-wrap: balance`; body uses `pretty`.** Already global; do not restate
  per component.

---

## Layout Principles

### Spacing system

Base unit 4px. Every captured value is a multiple of it.

| Token | Value | Token | Value |
|---|---|---|---|
| `--space-1` | 4px | `--space-8` | 32px |
| `--space-2` | 8px | `--space-10` | 40px |
| `--space-3` | 12px | `--space-12` | 48px |
| `--space-4` | 16px | `--space-16` | 64px |
| `--space-5` | 20px | `--space-20` | 80px |
| `--space-6` | 24px | `--page-pad` | 20px |

- Section rhythm uses `--space-8`–`--space-12`; the 64/80px steps are for page-level bands.
- Card interior: `--card-padding` (24px), one value for every repeated card unit.
- Inline clusters (buttons, chips, tags): `--space-2`–`--space-3` between siblings.

### Grid and container

- **Tablet and below:** `body` is capped at 1000px, centred, with `--page-pad` gutters.
- **≥1100px:** the body cap lifts; `main` and `footer` hold `--content-max` (1180px), centred,
  with the same gutter. `.container` also uses 1180px, so every page shares one frame.
- **The reading measure is not the frame.** The 66ch cap lives on the prose elements, so a
  wider container never stretches paragraphs.
- **Project grids use `auto-fit` with a minimum card width**, so cards reflow without a
  media query per breakpoint.
- **The homepage board is the one element with its own width law:** the RPG map caps itself
  at `min(100%, 56rem)` so the heading, the switch and the tiles share one column. It does
  not centre on the viewport.
- **The nav is an off-canvas drawer at every width.** It is fixed at
  `min(320px, 86vw)`, opaque, with a single inline-end hairline, and it holds the page
  scroll only while open. `--rail-w` and `--rail-total` are still declared but nothing
  consumes them; do not reintroduce a reserved rail strip, and do not size the drawer from
  them — the drawer sizes itself.
- **Bleed pages** (`/demos/`, `/graph/`, `/`) set `html.bleed`, which lifts `body`'s and
  `main`'s cap and gutter. Only the grid and panels stretch; lead copy keeps its own measure
  and each demo board caps its prose and charts.

### Whitespace philosophy

Density comes from content, not from padding tricks. A case page is allowed to be long and
tight; the spaces that matter are the ones that separate *kinds* of content — a heading from
its body, a card grid from a lead, a board from the prose that argues about it. The site
does not add air to look premium; it removes air where two elements are the same thing.

### Reading layout (article template)

Ported from a research-article template: hairline-divided meta strip, small-caps labels,
display title over a dek, hairline section rules. What was **not** ported: the monochrome
palette, Source Sans Pro, the centred hero, the interactive banner. Colour and type stay on
this site's tokens — the port is layout and rhythm only.

- `ArticleHero`: eyebrow → `h1` → dek, left-aligned. The size sits on `.post-hero`, and the
  `h1` inherits `1em` — putting it on the heading would add a second registered page-title
  rule.
- `ArticleMeta`: a `<dl>` of four cells (author, published, updated, reading time), divided
  by `border-inline-start` rather than a filled gap, because the page ground is a gradient.
  Below 900px it folds to two columns and stays there down to 320px.
- The left TOC rail starts collapsed on a post by design: the section tabs already index the
  page, and two indexes of one article is a choice the reader should not have to make.
- **The section rail is the page's own navigation.** On a project and on a post the tabs are
  a vertical column at the reading column's start edge at ≥1100px, sticky under the top bar,
  a hairline to their right and a 2px accent segment on the current section — the index rail
  the vacancy map uses. The panel keeps `1fr`: the rail is the 200px the layout gives up, not
  a new measure. Below 1100px the same tablist is a chip strip that pins under the top bar for
  as long as its panel is on screen (the rail does the same in its column), and a post's long
  section names become one native `<select>` on a phone. A nested dashboard (the case sections
  inside the case panel, tracks inside `/talks/`) keeps the chip strip at every width — it is a
  control inside a panel, not the page's navigation.

---

## Component Stylings

Every component below uses tokens only. States are part of the component, not a later pass.

### Buttons

Shared geometry: `display: inline-flex`, `justify-content: center`, gap 8px, radius
`--radius-md` (8px), padding `12px 20px`, `font-size: 0.9rem`, `font-weight: 500`,
`line-height: 1.2`, `white-space: nowrap`, and a **transparent 1px border** so the primary
is not 2px shorter than the bordered secondary and demo it shares a row with.

| Variant | Fill | Ink | Border | Use |
|---|---|---|---|---|
| **Primary** (`button`) | `--gradient-button` (`#171717` → `#2e2e2e`) | `--button-ink` `#f8f2da` | transparent | The one conversion action on a surface |
| **Secondary** (`.button-secondary`) | transparent | `--text-accent` | 1px `--text-accent` | The paired, lighter CTA |
| **Demo** (`.button-demo`) | accent 12% | `--text-accent` | accent 40% | Third action on a card (open a board) |
| **Nav CTA** (`.nav-cta`) | `--cream-surface` `#f8f2d8` | `#1400c3` | brand blue 22% | Persistent nav action; cream plate + brand-blue ink — the pair the light-theme icon plate wears |

States (declared once for the whole family):

- **Hover** — `translateY(-2px)` + `box-shadow: 0 8px 20px accent@25%`; primary steps its
  fill to `--button-bg-hover`. Hover is scoped `:not(:disabled)`.
- **Active** — returns to `translateY(0)` with `0 2px 6px accent@18%`. A press that kept
  lifting would read as a second hover.
- **Disabled** — no lift, no shadow, `opacity: .6`, `cursor: not-allowed`.
- **Focus-visible** — 2px solid `--text-accent` outline, offset 2px (1px border alone is
  below the 2.4.11 indicator size).
- **≤480px** — all buttons get `min-height: 44px`; the CTA row stacks full-width, primary
  first in reading order.
- **200% text** — the card CTA is the one place `nowrap` has nowhere to go; it is measured
  there and allowed to wrap its label.

### Cards

One recipe for project, article and dashboard cards — `tests/lib/card-recipe.test.ts`
binds it.

| Property | Value |
|---|---|
| Surface | `--gradient-surface` (card → 88% card / 12% page; light 94%) |
| Edge | 1px `--border-color` |
| Radius | `--card-radius` (16px) |
| Padding | `--card-padding` (24px) |
| Hover | `translateY(-6px)`, `0 20px 40px shadow@60%`, border accent 30% |
| Cover | 2:1 `aspect-ratio`, `--radius-lg`, scales to 1.03 on hover |
| Focus | `outline: 2px solid accent`, `offset: -2px` |

The card's own edge is the state signal: hover moves the border to accent@30% and lifts the
surface. There is no painted accent bar. A project card previews the **Result** and only the
Result: the compact `StarBlock` drops Situation / Task / Actions, and the surviving sentence
is never clamped (the full skeleton lives on the project page).

### Badges and chips

- **Skill badge** — accent 8% fill, accent text, accent 20% border, full radius, padding
  8px 16px, 0.875rem / 500. Hover: 15% fill, 40% border, `translateY(-2px)`, accent 15%
  shadow. A tool icon inside is sized in `em`, so one class serves badge and chip.
- **Count pill** — full radius, accent-tinted, tabular figures.
- **Provenance pill** — only where provenance is the exception, never on every card.

### Inputs and selects

| Control | Surface | Border | Radius | Type |
|---|---|---|---|---|
| Search / text input | `--background-tertiary` | 1px `--border-color` | 8px | 1rem |
| Topic select | `--background-tertiary` | 1px `--border-color`, full pill | full | 0.82rem (1rem ≤599px) |

The search field is always 1rem; the select is 0.82rem on desktop and steps to 1rem at
≤599px. The step is not a style choice: iOS Safari zooms the viewport on focus of a control
under 16px. Focus uses a 2px accent outline in addition to the border change. `appearance:
none` plus a CSS caret replaces the native select indicator. A selected tag is shown by an
accent border, never by accent text — accent ink on the tertiary surface does not clear AA
at that size. Placeholders use `--text-muted`.

### Navigation

- **Top bar** (`.nav-mobile`, sticky, `z-index: --z-dialog`) — `background-primary` at 88%
  with `backdrop-filter: blur(14px) saturate(1.1)`, a 1px bottom hairline, height
  `--nav-mobile-h` (`65px + env(safe-area-inset-top)`). It is the only blurred surface:
  content scrolls under it.
- **Drawer** (`#site-nav`) — fixed, `min(320px, 86vw)`, opaque `background-primary`, single
  inline-end hairline, no shadow. Opened from the bar; close control lives inside the panel.
- **Brand pill** (`.nav-brand`) — `background-secondary` fill, accent border, Menlo
  wordmark at 1.15rem. It links to About, so it carries a control's affordances.
- **Theme toggle** — 34px circle, `background-secondary`, hairline border; hover rotates
  15° and scales 1.1. The 34px circle is below the 44px touch floor, so coarse pointers get
  an inflated hit area.
- **Search dropdown** — anchors to the left edge of its toggle and opens rightward; inside
  the drawer it fits the drawer width instead of overhanging.
- On the home pages the bar also carries the portrait, clock, compact search, social chips
  and the Telegram CTA; below 768px the clock leaves the row, and below 520px the wordmark is
  clipped (still in the DOM as the link's accessible name) so the portrait alone carries the
  brand link.

### Icon plate

Every glyph is one drawing with two families. `src/lib/icons.ts` holds `GLYPH` — the 24×24
stroke family — and `PIXEL_ICON` — the same drawings quantised onto a 16×16 cell grid
(1.5-unit pixels), **generated** from `GLYPH` by `bun run icons:pixel` and never drawn by hand.
`ICON` pairs them under one name and the stylesheet shows one per theme (`.i-vec` / `.i-px`),
so a component never asks which theme is on. `BRAND_ICON` (GitHub, LinkedIn, Telegram, Hugging
Face, the community bubble) has no pixel twin: a theme recolours a brand logo, it does not
redraw somebody else's letterform.

The plate under the glyph (`.icon-tile`) is part of the palette, so it follows the theme too:

| Theme | Plate `--icon-bed` | Ink `--icon-ink` | Radius | Edge | Glyphs | Contrast |
|---|---|---|---|---|---|---|
| Dark | `--cream-surface` `#f8f2d8` | `#ff4e02` | 24% | none | stroke | 2.95:1 (decorative at 24px) |
| Light | `--card-background` `#f8f2da` | `#1400c3` | 24% | inset 1px brand blue 22% | stroke | 10.29:1 |
| Cyberpunk | `--background-tertiary` `#2f334d` | `--text-accent` `#82aaff` | 0 | inset 1px `--border-color` + 2px hard shadow | pixel | 5.37:1 |

- The dark pair is the mini-favicon family the generated tab icons carry
  (`scripts/generate-icons.mjs`: blue frame, cream cell, orange glyph) — one warm plate, kept.
- The light pair is the `.nav-cta` pair. On cream paper the dark plate is 1.05:1 — a square
  you cannot see — so the glyph takes the brand blue and a hairline carries the edge.
- Cyberpunk drops the cream instead of re-tinting it: forty cream squares were the brightest
  object in the drawer, above the text. The plate squares off, takes a hard pixel shadow, and
  the glyph switches to the pixel family — the same picture, on whole cells.
- Inside a cream button the plate is dropped and only the ink stays (`--icon-bare-ink`).
- Print, `forced-colors` and `prefers-contrast: more` collapse the plate to transparent and
  the ink to `currentColor`.

Cost of the second family, measured on `/`: 16.3 KB raw of `<g class="i-px">` markup for the
48 icons a page inlines, **+3.0 KB gzip** (34 594 → 31 561 bytes with the layer stripped). It
is paid on every theme because the swap is CSS, not JavaScript — the alternative was a
client-side render of the icons, which is exactly what this site does not do.

### Catalogue surfaces

- **Lens switch** (`/projects/`) — four lenses as a segmented control: grouped board
  (default), real-data cards, freshest twelve as rows, table. The board is one `<section>`
  per non-empty track, labelled by an `<h2>` (card titles are `<h3>`), cards in
  `repeat(auto-fill, minmax(min(100%, 320px), 1fr))`. Every lens is server-rendered; three
  panels ship `hidden` and `<noscript>` hides the tablist. `?view=` is client state via
  `history.replaceState`; `?tool=`, `?sphere=`, `?sort=` and `#track-…` survive every write.
- **Table** — eight columns (case · track · data · published · updated · GitHub · repository
  · stack), an em dash plus hidden text for empty cells, one named
  `role="region" tabindex="0"` scrollport. `main table` becomes its own scroller globally;
  this table resets to `display: table` and lets its wrapper scroll.
- **Writing index** — an archive **list**: one row per post, hairline between rows, a
  `border-top` opening the set. Two columns at ≥721px: a fixed 9.5rem metadata gutter
  (category pill, `date · read time` in tabular figures, optional "updated" pill) and the
  reading column. The row is the whole target through a stretched title link; hover tints
  the rule and title, never lifts the row. Below 721px it folds to one column in DOM order.
- **Sticky-note card** (`.board-card`) — a secondary-surface panel with a 12px radius and
  16px padding, used by the value offers, the contact form and the feedback form. Hover is
  `translateY(-2px)` plus `0 8px 20px shadow`, with the border stepping to accent@30%; a
  form overrides the lift so a field does not move under the pointer.

### Feedback and overlays

- **Ask-me toggle** (`/about/`) — the demo recipe (12% fill, 40% border) on an **opaque**
  `color-mix` over `--background-secondary`, because a FAB floats over arbitrary content.
  A labelled pill ≥640px, a 52px icon circle below. Hover steps to 22% / 60% and moves the
  ink to `--text-accent-hover`: accent on the 22% fill is 4.40:1, under AA for 14.4px/500.
- **Shortcut sheet** — a native `<dialog>` opened with `showModal()` (focus trap, inert page,
  Esc for free), on `--background-secondary` over `rgb(0 0 0 / 55%)`, capped at 26rem.
  Closes on Esc, on a click outside its own box (tested with `getBoundingClientRect()`), and
  on its close button. No history entry.
- **Reveal animations** — a reveal never gates content already on screen. The hidden state
  is applied per element by script, only below the fold; a stylesheet-level `opacity: 0`
  would hide the LCP element until the script runs.

---

## Signature Surfaces

These are the site's own surfaces and set pieces. Each has a complete state for when its
enhancement is unavailable — no GPU, no JavaScript, reduced motion, print.

### Gradients

Five named tokens, one family, declared once in `:root`, bound by
`tests/lib/gradient-tokens.test.ts`.

| Token | Composition | Applied to | Text on it |
|---|---|---|---|
| `--gradient-hero` | radial accent tint (10%; 14% cyberpunk) → transparent | `.intro-section::before` | `--text-normal`, `--text-accent` |
| `--gradient-surface` | card → 88% card / 12% page (light 94%) | every repeated card | `--text-normal` |
| `--gradient-button` | `--button-bg` → `--button-bg-hover` at 135° | `.button` | `--button-ink` |
| `--gradient-rule` | accent → transparent at 90° | `#projects > h2::after` | — (hairline) |
| `--gradient-page` | primary → secondary 55% → card 100% at 135° | `html` ground | `--text-normal`, `--text-accent` |

Rules: every stop is an existing token or `transparent`; a theme block may override the
*composition* but never the colour; no gradient paints text (`background-clip: text` is
absent and stays absent — it is unmeasurable and dies under forced-colors); all five
collapse to flat equivalents under `print`, `forced-colors` and `prefers-contrast: more`;
gradients are not transitionable, so hover stays on `transform` and `box-shadow`.

The one animated surface is the homepage ground. Two CSS layers sit behind the new-tab
content: an oversized copy of `--gradient-page` sliding on a 24s closed orbit (a `transform`
on an oversized layer, so it is compositor-only) and a reversed 34s accent bloom at
`opacity` 0.22 (0.28 on cream). `mix-blend-mode` measured inert in that stacking position
(≤2/255 for every mode, against 46/255 for `normal`), so opacity is the only strength lever.
When the WebGPU hero shader is alive it replaces both layers; they stay in the markup and
come back on any decline path. All of it is removed under `print`, `forced-colors`,
`prefers-contrast: more` and `prefers-reduced-motion`.

### Wallpaper

- **Dot grid behind every page since 2026-12-21.** The honeycomb that sat behind every page was
  retired on 2026-11-20; the dot texture kept on the boards is now the page ground too
  (`body::before`). It stays texture — never a surface — and drops out under print, forced
  colours and stronger contrast.
- The recipe has three copies: `body::before` and `.graph-board` in `global.css`, plus
  `body::before` in `public/demos/demo.css`. `tests/lib/demo-tokens.test.ts` binds all three,
  so a cell-size or gradient edit cannot drift.
- The tokens now serve three consumers: the page wallpaper, the OG banners and the
  `.graph-board` dot grid.
- Geometry is still the nav-logo hexagon (flat top/bottom, vertices left/right) at R = 14px,
  so the repeat unit is exactly `3R × √3R` = 42 × 24. A 1px error would read as a visible
  seam every 42px, so the tile is pixel-diffed against a generated reference.
- Colour is one token per theme (`--wallpaper-line`) over one theme-independent tile
  (`--wallpaper-tile`). Alpha stays tiny (0.10 dark, 0.08 cyberpunk, 0.16 light) —
  texture, never a surface. The dark theme's ink changed family with the palette (One
  Dark's foreground, not the old teal), which is why its alpha stepped up. Light keeps the
  teal but needs 0.16: at 0.07 its dot measured 1.09:1 on `#f4efca` and disappeared;
  0.16 measures 1.24:1, matching the dark theme's 1.22:1 dot.

### Demos

The standalone boards under `public/demos/<slug>/` load two shared files from the site
root — `/demos/demo.css` and `/demos/demo-theme.js` — and follow the site's three themes
instead of shipping an ad-hoc palette. A board reaches a reader three ways, independently:
as an iframe in the `Дашборд` panel of its project page, as an iframe an article embeds,
and as the card's `Демо` button. `volta-board/` and `trino-federation/` are generated
dbt-charts exports and are deliberately absent from the gate's slug list.

- Each hand-authored board carries the same interaction layer: focusable marks with
  `data-tip`, a tooltip on hover and focus, arrows/Home/End to walk the marks and Escape to
  hide, plus a `<noscript>` block that keeps every number readable. The tooltip is
  decoration — the numbers exist as text elsewhere.
- Boards that outgrew the 5,000-token commit budget keep their script beside them as
  `<slug>/app.js`, not in `.git/large-files-baseline.txt`.
- The case-body board opts out of the article rule: an iframe carrying `data-demo-fit` is a
  dashboard, so it is fitted like the lead frame. A post embed never carries the attribute.
- `volta-board` is not a raw `dct render` output and must never go back to one: a static
  export carries one tab and links the rest to a parameter only a live host answers.
  `scripts/build-volta-board.mjs` renders every tab, folds five board SVGs into one page
  under `?tab=` links, and keeps one copy of the ~620 KB font/CSS block instead of five.
- The frame is as tall as the board, not a guess. Boards run 322px (`python`) to 2052px
  (`trino-federation`); `lib/demo-frame-fit` measures the same-origin board's `body` and
  re-measures after tab swaps, width changes, font swaps and theme changes. It adds the
  frame's own hairline (`box-sizing: border-box`) and has **no cap** — a cap puts the inner
  scrollbar back on exactly the boards with the most to show. The SSR `height="680"` is the
  no-JS and pre-load reservation; growth happens below the fold, which keeps volta's CLS at 0.
- `--dv-*` is the demos' own dataviz bucket. **It never styles a button, link, focus ring,
  `--border-active` or any hover affordance** — that separation is what keeps the action
  accent at an honest 10%.
- Why a luminance ramp, not the site's alpha idiom: demo cells print `val%` inside them, and
  the middle of a mid-luminance teal is a dead zone (alpha 0.52 reaches 3.5:1 dark / 2.9:1
  cyberpunk). Hence `--dv-seq-1..7` in the light half and one theme-invariant
  `--dv-cell-ink`.
- `--dv-axis` deviates from `--border-color` on purpose: a chart axis is a graphical object
  with no text alternative, so 1.4.11 asks for 3:1. Same reason `--dv-label` is not
  `--text-muted`.
- `--dv-bad` is red, never an action accent: a chart that warns is not a chart that invites a click.
- Canvas (`bayesian`) reads tokens as *specified text*, so no `--dv-*` may contain `var()`
  or `color-mix()`.
- Two deliberate deviations from the prose scale: base 14px/1.5 (dashboard density) and no
  separate display face (demo headings use the same Menlo stack as the site).
- Data colour reaches the DOM through classes (`seq-3`, `cat-7`, `dv-s1`), never inline
  styles, so it re-resolves on a theme change with no JavaScript.

### Hero shader

`HomeNewTab` renders `HeroShader.astro` as a fixed, `aria-hidden` background canvas behind
the RPG board and the AJTBD bento. It is decoration; no content depends on it. The old
pan/zoom canvas hero is gone from `/` — it measured a zero-height band on this page and
pushed the hiring route above the fold.

- One WebGPU instance, four generator passes. The palette is read from the live tokens at
  mount (`--background-primary`, `--background-secondary`, `--card-background`,
  `--border-color`, `--text-accent`, `--text-normal`); the one colour the palette does not
  ship — a curtain core — is mixed in sRGB from those tokens (`lift()`), never a literal.
- **Dark and cyberpunk run an aurora; light runs a curtain with no aurora** and multiplies its
  flow (a curtain light enough to read on cream is a stain, not weather). A theme within a
  family recolours the instance; a family switch remounts it.
- **Decline paths are silent and total:** no WebGPU, terminal GPU failure, reduced motion,
  stronger contrast, forced colours, or the module failing to load. The canvas stays empty
  and the two CSS drift layers are already in the markup, so the page never depends on the
  GPU.
- Cost stays off the critical path: the module is imported after `load` and first idle, and
  the canvas is a fixed background rather than an in-flow element, so it cannot move the
  LCP text or the fold.
- Colour is token-only. No new hex, and no `--dv-*` in the shader.

### RPG map

`HomeRpgMap.astro` is the retired RPG navigation board (unwired from `/` on 2026-12-25);
`src/lib/rpg-*` and their unit tests stay in the repo. It renders one `<ul>` holding every
section except `home`.

- The flat board is a 2×7 plan in `src/lib/rpg-map.ts`: compact buttons — icon, name, count
  — in a full-radius pill, capped by the board's own `min(100%, 56rem)`. The long flavour
  string lives in `title`. The closing tile spans the last row.
- The 3D state is a graph of sections, not a camera over the grid. `rpg-graph.ts` is pure
  (edge model, two-shell layout, `project()`), `rpg-graph-data.ts` is build-time (real
  cross-links from `link-index`), `rpg-graph-client.ts` is the 2.1 KB drag-to-orbit chunk
  loaded on first toggle. SSR and browser call the same `project()` at the same `CAMERA`.
- Every edge has a mechanism: `link` edges are counted cross-links; `composition` edges name
  the page built from another section's collection; `navigation` edges are the site menu
  rows from `Base.astro` (`SECTIONS`). Each carries a one-line `why` in the hover card, and
  `tests/lib/rpg-graph.test.ts` reads the named page off disk — an edge cannot outlive its
  mechanism.
- No three.js, no WebGPU: nodes are `<li>` links translated by `left`/`top`/`scale`; edges
  are `<line>`s in one `viewBox="0 0 100 100"` SVG. 3D is opt-in and SSR ships the flat
  grid; the switch is a visually hidden checkbox read through `:has()`, so it costs no JS.
- The whole 3D block sits inside `@supports selector(:has(*))` and
  `@media (min-width: 761px) and (prefers-reduced-motion: no-preference) and
  (forced-colors: none)`; the switch hides wherever that gate fails.
- Depth is a fade 0.42 → 1 applied to the **circle**, not the node box: at 0.42 the label
  dropped under 4.5:1 in the back of the sphere. `.is-dim` keeps a 0.55 floor.
- Layout is deterministic, not simulated: `seedSectionGraph()` puts `home` at the
  origin and spreads the rest by degree with the golden angle; `relaxPoints()` separates
  overlaps and `fitPoints()` fills 92% of the scene box. A force simulation would make the
  built HTML untestable and the picture different on every build.
- The drag is decoration: no destination is reachable only by rotating, so arrow keys keep
  scrolling the page.

---

## Depth, Elevation & Motion

There is no ambient shadow layer. A card at rest is held by its hairline; shadow is a
*state*, not a surface.

| State | Treatment | Use |
|---|---|---|
| Level 0 — flat | Surface + 1px hairline, no shadow | Every card at rest, bands, the drawer |
| Level 1 — lift | `translateY(-2px)` + `0 8px 20px` accent@25% | Button hover |
| | `translateY(-2px)` + `0 4px 12px` accent@15% | Badge hover |
| | `translateY(-3px)` + `0 14px 36px` shadow | Bento cell hover |
| Level 2 — pressed | `translateY(0)` + `0 2px 6px` accent@18% | Button `:active` |
| Level 3 — raised card | `translateY(-6px)` + `0 20px 40px` shadow@60% | Project card hover |
| Level 4 — overlay | `0 20px 50px` shadow | Search dropdown |
| | `0 12px 40px` shadow | Featured card (the one card that rests elevated) |
| Level 5 — dialog | 1px hairline + `rgb(0 0 0 / 55%)` scrim, **no shadow** | Shortcut sheet |

- Hover lift is `translateY` plus a shadow derived from `--shadow-color` — never scale or
  opacity alone.
- Cards lift more than buttons; buttons get an accent-tinted shadow.
- Reveal motion uses the shared easing with a downward translate and delay classes for
  stagger.
- `--shadow-color` is theme-scoped: black 45% dark, black 8% light, black 45% cyberpunk.

### Motion contract

- Transitions are 0.2s `ease` for interaction; 0.3s for chrome (theme toggle rotation).
- `background-color`, `color`, `border-color` transition globally at 0.2s. A gradient cannot
  join that list, which is why gradient surfaces animate `transform` instead.
- **`prefers-reduced-motion: reduce`** removes the ground drift, the pixel-burst VFX, the
  RPG graph and the reveal motion. It does not remove state changes — a hover still tints.
- **`prefers-contrast: more` / `forced-colors: active` / `print`** collapse gradients to
  flat surfaces. `html:root` wins those blocks on specificity, not source order.

### Pixel VFX on the board

A 23-frame sprite sheet (`public/fx/pixel-burst.png`) steps across a `::after` on `.rpg-card`,
`.nt-hire` and `.rpg-switch` while the pointer or focus is on them, then stops. It is
feedback, not a surface: hover-capable pointers only, 1.15s, `display: none` under print,
forced-colors, stronger contrast and reduced motion. Two sheets, one per ground: the effect
hard-codes a white flash, which cream swallows, so `pixel-burst-light.png` reverses the ramp
to ink — on cream the flash is the darkest value, not the lightest. Zero JS.

---

## Shapes

| Token | Value | Use |
|---|---|---|
| `--radius-sm` | 6px | Tight inline elements |
| `--radius-md` | 8px | Buttons, inputs, nav brand, search |
| `--radius-lg` | 12px | Card covers, nested panels |
| `--radius-xl` | 16px | Every repeated card (`--card-radius`) |
| `--radius-full` | 9999px | Badges, count pills, chips, RPG buttons |

- The card edge is the state signal: hover moves the hairline to accent@30% and lifts the
  surface. Do not paint an accent bar on a card to mark it active.
- Covers keep 2:1 geometry; changing the ratio breaks the LCP preload and the LHCI
  `image-aspect-ratio` assertion.

---

## Do's and Don'ts

### Do

- Use the accent for links, active nav, focus rings, `border-active` and badge pills — and
  for nothing else.
- Put measured results in `--text-accent-figure` at bold ≥18.75px; keep bare counts and
  years in body ink.
- Keep every card on the one recipe: same padding, radius, gradient, hairline.
- Set type in `rem`; let the reader's default font size win.
- Give every interactive element a visible `:focus-visible` outline (2px, offset 2px).
- Verify a colour change through `contrast-gate` and a gradient change through
  `tests/lib/gradient-tokens.test.ts`.
- Keep the no-JS or reduced-motion state a complete page.

### Don't

- **Don't put a `--dv-*` token on anything interactive.** Dataviz colour is information; the
  action accent stays at 10% only if it keeps the affordances to itself.
- **Don't ship a theme colour that fails AA against both the page and the card surface.**
- **Don't use the accent as link text on a light card without measuring it.** A vivid accent
  that works as a button fill often fails as link text.
- **Don't hardcode a hex in a component.** It will be right in one theme and wrong in two.
- **Don't add a webfont or a second type family.** Menlo carries display, body and code;
  a separate display face would reintroduce a webfont download and break the one-stack
  contract.
- **Don't justify prose or enable hyphenation** to fix a ragged edge.
- **Don't step dark-theme surfaces lighter** "for convention" — it drops `--text-muted`
  under AA. The inverted ladder is the fix, not the bug.
- **Don't reintroduce a reserved nav-rail strip.** The nav is a drawer at every width.
- **Don't add `background-clip: text`.** Gradient text is unmeasurable and dies under
  forced-colors.
- **Don't raise a gradient tint past its measured margin** (light hero accent 11%) without
  re-running the gate.

---

## Responsive Behavior

### Breakpoints

| Width | Name | What changes |
|---|---|---|
| < 520px | Small phone | The wordmark leaves the top-bar row (visually clipped, still named); the portrait alone carries the brand link |
| < 480px | Phone | CTA rows stack full-width; buttons get `min-height: 44px` |
| ≤ 599px | Phone | The topic select steps from 0.82rem to 1rem (iOS zoom floor) |
| ≤ 640px | Large phone | Bento grid drops to one column; wide cells stop spanning |
| ≤ 767px | Large phone | Compact board cards stack cover-over-body; the home bar hides the clock |
| ≥ 768px | Tablet | The home bar shows the clock and the persona chips |
| < 900px | Breakpoint | Article meta folds to two columns and stays there down to 320px |
| ≤ 1023px | Small desktop | Top-bar gap tightens to 8px |
| ≤ 1024px | Small desktop | Bento grid drops from three columns to two |
| ≥ 1100px | Wide | `body` cap lifts; `main`/`footer` hold 1180px; TOC rail may appear |
| ≥ 1100px | Wide | Project and article section tabs become the sticky left rail; below it they are the chip strip |
| ≥ 1140px | Large | Grouped board cards drop the cover and take a full-width CTA block so every card in a row is the same height |
| 1440 / 1920px | Wide / ultra-wide | The demo catalogue grid fills the window at 4 / 5 columns (bleed pages only) |

There is no right-hand CTA rail rule any more: `--rail-w` and `--rail-total` are declared
but consumed by nothing, and the drawer sizes itself at `min(320px, 86vw)`.

### Touch targets

- 44×44px floor on coarse pointers. The 34px theme toggle, the compact header chips and the
  52px Ask-me circle all inflate their hit area under `@media (pointer: coarse)`.
- Buttons get `min-height: 44px` at ≤480px, where the CTA row also stacks.
- iOS zoom floor: inputs are 1rem, and the select steps to 1rem at ≤599px.
- `-webkit-tap-highlight-color: transparent` on `html`; the site's own `:hover`/`:active`
  states carry the press, so a rounded chip never gets a square blue box.

### Collapsing strategy

- **Nav** — drawer at every width; the top bar holds brand, persona chips (≥768px) and
  tools. Cards reflow via `auto-fit`, not a breakpoint ladder.
- **RPG map** — 4×4 flat grid, folds to two columns below 761px and hides the 3D switch: a
  projected sphere of thirteen nodes is unreadable at phone width.
- **Article meta** — four cells → two columns at 900px, and stays two down to 320px (four
  stacked rows would put ~900px of metadata between title and first sentence).
- **One column at every width for the reading column** — the measure is fixed by `ch`, so it
  narrows naturally with the font size rather than with a media query.

### Images

- Hero covers: 1200×600 SVG, 2:1, `width: 100%`, no crop; the container caps at 900px.
- Banners: 1200×630 PNG, cream ground, dark ink, quantised to the brand ramp.
- Template thumbnails / card covers keep their ratio; lazy-load below the fold, never the
  LCP image.
- A board in a case page is fitted to its content height; a board in a post keeps its
  authored height (280–540px).

---

## Agent Prompt Guide

### Quick reference

| Need | Use |
|---|---|
| Page ground | `--background-primary` (never a literal) |
| Card | `--gradient-surface`, 1px `--border-color`, 16px radius, 24px padding |
| Body text | `--text-normal`, 1.125rem / 1.5 |
| Metadata | `--text-muted`, ≥0.72rem |
| Link / focus / active | `--text-accent`, `--border-active` |
| Primary action | `.button` (neutral fill, cream ink) |
| Secondary action | `.button.button-secondary` (outline accent) |
| Third action (open board) | `.button-demo` (accent tint) |
| Measured result | `.figure`, `--text-accent-figure`, bold ≥18.75px |
| Chart colour | `--dv-*` (demos) or `--text-accent-dataviz` (site charts) |
| Radius | 8px controls, 16px cards, full pills |
| Spacing | `--space-*` only; 24px card interior, 32–48px between blocks |

### Ready-to-use prompts

**New page**

> Build `src/pages/<slug>.astro` on `Base.astro`. Use `--content-max` for the frame and a
> 66ch prose column for body copy. Title in `--type-page-title`, sections in
> `--type-section-h2`, body at `--text-normal` / 1.125rem. One primary `.button`; any
> secondary action uses `.button-secondary`. No new hex, no new radius, no new shadow. Add
> the route to `src/lib/sections.ts` if it belongs in navigation.

**New card**

> Use the shared card recipe: `--gradient-surface`, 1px `--border-color`, `--card-radius`,
> `--card-padding`, hover `translateY(-6px)` with `0 20px 40px` `--shadow-color` at 60% and
> a 30% accent border. Title at `card-title` (1.25rem / 600), body at `--text-body`. If it is
> a project card, preview only the Result.

**New dashboard / demo board**

> Put it under `public/demos/<slug>/`, load `/demos/demo.css` and `/demos/demo-theme.js`,
> and use `--dv-*` for data colour through classes, never inline styles. Include a `<noscript>`
> table or a table already in the DOM. Focusable marks with `data-tip`, keyboard walk, and
> no `--dv-*` on a button. Add the slug to the demo gate's list only if it is hand-authored.

**Theme-safe change**

> Read the token, not the hex. If a new colour is unavoidable, add it to `brand.ts` and all
> three theme blocks, then run the contrast gate and `tests/lib/brand.test.ts`. If the change
> touches a gradient, run `tests/lib/gradient-tokens.test.ts`. If it changes prose type, run
> `tests/lib/body-type-scale.test.ts` and `tests/lib/typography-scale.test.ts`.

**Fixing a "looks off" surface**

> Check in this order: (1) is the text token `--text-normal` or is metadata wrongly using
> it; (2) is the surface on the card ladder or an ad-hoc tint; (3) is the size from the
> hierarchy table or a literal; (4) does the state exist for hover / focus / disabled;
> (5) does it survive light and cyberpunk. Most "off" is one of those five.

### Pre-flight checklist

- [ ] No literal colour in the component; every value resolves through a token.
- [ ] Works in dark, light and cyberpunk.
- [ ] Text pair ≥4.5:1; non-text ≥3:1; figures ≥3:1 at ≥18.75px.
- [ ] Focus-visible outline present; disabled state drops lift and shadow.
- [ ] Type sizes from the hierarchy table; `rem`, not `px`.
- [ ] `prefers-reduced-motion`, `forced-colors`, `prefers-contrast` and print branches exist
      where motion, gradients or images are involved.
- [ ] No-JS state is a complete page.
- [ ] No second accent, no `--dv-*` on an affordance, no `background-clip: text`.

---

## Appendix — Design History

This is a compressed record of decisions that still shape the current surface. The full
narrative lives in `docs/prd-*.md`; this file describes the system as it is, not the
sequence that produced it.

| When | Decision | Why it still matters |
|---|---|---|
| 2026-09 | Editorial + bento homepage replaced the dashboard stack | The site argues; it does not report counts |
| 2026-10 | Dominant surface moved to signal blue `#1400c3` | Forced the inverted elevation ladder and the periwinkle hairline |
| 2026-10 | Primary button fill moved orange → neutral `#171717` | The accent is action semantics, not the CTA's paint |
| 2026-10 | Banner accent moved to `BANNER_ACCENT` `#b8431f` | The orange measures 2.96:1 on cream |
| 2026-10 | Reading measure unified at 66ch | Two surfaces read as one type system |
| 2026-11 | Prose size raised to 1.125rem, one `--text-body` | Seven drifted sizes collapsed into one role |
| 2026-11 | Figure ink added (`--text-accent-figure`) | Separates "measured result" from "clickable" without a second accent |
| 2026-11 | Page-level honeycomb wallpaper removed | The ground is the surface; texture belongs to boards and banners |
| 2026-11 | Cyberpunk button inverted to cream fill | The theme's documented break from the dark/light pair |
| 2026-11 | Nav became a drawer at every width | Removed the reserved rail strip from the layout |
| 2026-12 | AJTBD bento added to both homepages | Audience and job framing replaced the skills wall |
| 2026-12 | Card recipe unified (`--card-padding`, `--card-radius`) | One card system across `/`, `/projects/`, `/writing/` |
| 2026-12 | Dark theme became Zed One Dark Pro; cyberpunk became TokyoNight Moon | Two editor palettes replace indigo/near-black; the action accent is now theme-owned, only light's sienna stays brand-bound |
| 2026-12 | Dot-grid wallpaper added back to the page ground | Honeycomb stays retired; the dot recipe is shared with boards and demos |
| 2026-12-25 | Site, demos and preview switched to Menlo system monospace (commit `051309c`); DESIGN.md updated | Site CSS: self-hosted Rubik/Cormorant and their LCP preloads removed, one Menlo stack for display, body and code; exceptions remain: KaTeX, frame-embedded diagrams/demos, `/repo-audit/` |

**Open debt, named rather than hidden:** the palette classifier is not normalised, so the
55–65% dominant row is not meaningful on the saturated theme (see §Measured area audit);
`public/demos/demo.css` restates the site tokens because `public/` cannot import them, and
the parity test is the only thing keeping the copy honest; and gradient contrast is measured
and composited by a test, not covered by the contrast hook.
