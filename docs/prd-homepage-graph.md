# PRD — Homepage section graph (the «Граф» toggle)

Status: implemented 2026-11-28. Owner's request: «Включить 3D на главной был вид Графа чтобы понимать
как связаны разделы». The switch was renamed «Граф» (EN «Graph», off-state «Кнопки»/«Buttons») the same
day, and the flat board became a matrix of compact buttons — the label names the view, and the board is
navigation, not content.

## Problem

`/` carries a navigation board (`HomeRpgMap.astro`) whose 3D state was an isometric camera over the same
tiles. It looked like depth and said nothing: the thirteen sections were arranged by a hand-written 4×4
grid, so the picture encoded no relation between them. The reader could move around the board without
learning how the site is built.

## Decision

The 3D state is a **graph**: sections are nodes, a real relation is an edge, and the reason is written on
the node.

| Question | Answer |
|---|---|
| What is a node? | A section from `src/lib/sections.ts`, minus `home` (the reader stands on it) — plus «Найм», which is a slot. |
| What is an edge? | One of three kinds, each with a mechanism (below). No decorative edges. |
| How is it laid out? | Deterministically at build time: `navigation` at the origin, the rest on two shells by degree, spread with the golden angle. Then two pure passes: `relaxPoints()` separates overlapping circles, `fitPoints()` scales and centres the world points so the drawing fills 92% of the scene box. No force simulation. |
| How does the reader tell the kinds apart? | A legend of three chips under the scene — dash pattern, sentence, and a count computed from `graph.edges`. Same media/`@supports` gate as the graph, so it exists exactly where the graph does. |
| Where does the rotation live? | A 2.1 KB lazy module, imported on the first toggle. SSR ships the same view, so 3D-off and JS-off are the flat grid. |
| How does the reader learn the "why"? | A hover/focus card on each node listing its relations and the reason for each. |

## Edge kinds and the mechanism behind each

| Kind | Line | Mechanism | Can it rot? |
|---|---|---|---|
| `link` | solid, accent | counted cross-links between entries, from `link-index` | no — the count is computed at build |
| `composition` | dashed | the page is built from that section's collection (`/graph/`, `/explorer/`, `/topics/`, `/demos/`, `/talks/`) | guarded — `tests/lib/rpg-graph.test.ts` reads the builder file off disk |
| `navigation` | dotted | `/navigation/` is rendered from `SECTIONS` itself | guarded — the same test asserts the import |

The twelve `navigation` spokes are **texture by design**: every section carries one, so a heavier line
would say nothing while out-weighing the four counted cross-links. They stay the thinnest stroke in the
graph and are explained by the legend rather than made legible on their own.

A pair that would appear twice (a declared relation *and* counted links) keeps the declared edge only:
one line, one sentence, not two lines saying the same thing.

## Non-goals

- No WebGL, no three.js, no scene loader. `docs/spec-homepage-performance.md` (2026-09-20) keeps 3D off
  the homepage's critical path, and a GL scene is exactly the payload that decision rules out.
- No edge the site cannot justify. A "looks connected" line is worse than a sparse graph.
- No keyboard orbit. Rotation is decoration; no destination is reachable only by rotating, so the arrow
  keys must keep scrolling the page.
- No persistence of the camera angle across visits. The view starts where the build put it.

## Verification

| Claim | Mechanism |
|---|---|
| edge endpoints are registry sections; no self/duplicate pairs; every node connected | `tests/lib/rpg-graph.test.ts` |
| each `composition` edge's page still reads that collection | same file, reads the page source |
| layout is a function: same input, same coordinates | same file |
| no two circles overlap at the default camera; relaxation clears a forced overlap | same file |
| every circle stays inside the scene box and the drawing fills ≥ 85% of it | same file |
| projection is periodic in yaw | same file |
| built payload matches the drawn lines; every node is a real href; the legend's counts equal the payload's edges per kind; orbit chunk is lazy | `tests/built/homepage-graph.test.ts` |
| the drag rotates, a click still navigates, no console errors, labels at opacity 1, legend visible with matching counts, reduced motion and phone keep the flat board and no legend | `bun run verify:home-graph` (Playwright) |
| design rationale and limits | `DESIGN.md` § "RPG map (homepage nav)" |

## Known limits

- Thirteen nodes on two shells is close to the readable density for labelled dots. A fourteenth section
  will crowd the outer shell; the fix is a third shell (one constant), not a new renderer.
- The hover card can cover a neighbouring node on a narrow desktop window. It is `pointer-events: none`,
  so it never blocks a click, and the flat grid remains the complete navigation.
- `prefers-reduced-motion: reduce` hides the switch entirely rather than showing a toggle that does
  nothing — the same rule the phone breakpoint already followed.
- Relaxation is measured at the default camera. Rotating can bring two circles onto each other again;
  the picture the reader arrives on is the one that has to be legible, and the client re-places labels
  every frame anyway.
- A far node is drawn at `scale ≈ 0.78`, so its label renders around 10 px. It is legible (full opacity,
  high-contrast colour) but reads quieter than a near one — an accepted consequence of carrying depth as
  size. Compensating the label size would break the box `labelBox()` reserves and the tests that bind it.
