# Morph: NB hexagon → ↗ arrow — rendered assets

Rendered 2026-12-07 from the geometry of `design-plans/morph-studio-hex-to-arrow*.md`.
No After Effects involved: `scripts/morph-hex-arrow.mjs` computes the blend, Playwright
(Chromium) rasterises the SVG frames, ffmpeg encodes.

## Files

| File | What it is |
|---|---|
| `plate-9x16.mp4`, `plate-16x9.mp4` | 3 plates → 3 bars, **no cream**, on `#f8f2d8`. The ship candidate. |
| `two-*.mp4` / `two-*-alpha.mov` | same geometry **with** the cream ribbons — for alpha over a dark/blue background |
| `single-*.mp4` / `single-*-alpha.mov` | 12-vertex hexagon → 12-vertex arrow silhouette, one path |
| `*-alpha.mov` | ProRes 4444, `yuva444p12le`, alpha preserved |
| `*-contact.png` | 8 frames at 1/4 scale: 0, 15, 29, 35, 45, 59, 75, 89 |
| `frames/<variant>-<aspect>/f_###.png` | 90 PNGs per set, straight alpha — the montage input |

All: 90 frames, 1.5 s, 60 fps, hold 0–29 · morph 30–59 · hold 60–89.

## What was measured, not assumed

```
hexagon 149 649 px² · 3 rhombi tile it exactly (49 883 each) · 3 bars 25 456 / 18 000 / 19 800 px²
cream ribbon 21.6 px wide across a 60 px bar (19.2 inset each side)
pair travel 187 / 139 / 285 px after rotating each bar's point list
no self-intersecting polygon in 31 morph frames × 2 variants × 2 aspects, worst fold 0.00 px²
mid-morph area (single 9:16): 149 649 → 51 438 → 48 985 px² = 105 % of the smaller end
```

## Verdict per variant

Measured on frame strips 31–47, not on the 10-frame contact sheet (which hides seams):

- **`draw`** — **the one to ship.** The plate holds, collapses toward its centre while the
  arrow draws itself (shaft first, then the head's two arms outward from the corner) and
  thickens to its final stroke; the last of the plate fades inside the arrow. No correspondence,
  so no seams, holes or lumps at any frame. `plate` and `single` are kept only as the measured
  negative results below.
- **`plate`** — three rhombi flying to their bars. Rejected: the seams between the plates open
  as thin slits from **frame 34**, and no hairline stroke can close them once the plates separate
  — they must separate, because the targets are far apart. Staggering (`plate-stagger`, +0/+2/+4
  frames, farthest first) moves the slits but does not remove them.
- **`two`** — the same plus cream ribbons. On a cream background the cream is invisible, so any
  cream escaping the blue reads as a bite taken out of the mark. Alpha-only.
- **`single`** — one continuous path, no seams, no holes, mid area 105 % of the smaller end — but
  the silhouette visibly *thins* into a comma, because the target glyph carries a third of the
  plate's ink. Continuous does not mean readable.

The through-line: a vertex morph cannot bridge a solid plate and a two-stroke icon, because the
intermediate has to carry an ink weight that belongs to neither. `draw` sidesteps the weight
problem instead of interpolating through it.

## What AE would add that this cannot

`Shape Path Bounce` and `Offset`. Without them the transition is a pure eased blend —
30 frames at 60 fps with a 0.42/0/0.58/1 curve, no overshoot.

## Re-run

```bash
cd "/Users/nikitaboarkin/Desktop/00 ide/00 portfolio/NikitaBoyarkin.github.io"
bun scripts/morph-hex-arrow.mjs                  # all variants, both aspects
bun scripts/morph-hex-arrow.mjs --variant=plate  # one variant
bun scripts/morph-hex-arrow.mjs --no-letter      # drop the NB lettermark
```

The script fails before rendering if any geometry check or fold check fails, so a green
run is the evidence that the numbers above still hold.

## Known limits of `draw`

- The plate's translucency over the shaft is visible for ~4 frames near f40 as a small ghost
  hexagon riding the stroke. Reads as a detail, not a defect; remove it by fading the plate
  before the shaft reaches it if it bothers you.
- The final arrow is 52 px thick at 9:16 (the icon's own 2-unit stroke at ×26), not the site's
  1.5 px hairline. That is intentional at this frame size.
