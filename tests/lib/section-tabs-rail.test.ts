import { describe, it, expect } from 'bun:test';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Section rail: the project tablists sit as a vertical column at the reading
// column's start edge on a wide screen, instead of a chip strip above the first
// paragraph. Posts have no tablist any more — a TOC, hidden by default, is
// their only in-page index.
//
// Every failure mode here is silent — the page still builds, the tabs still
// switch, and the layout is simply not the one the design contract promises:
//
//   1. a page drops `layout="rail"` and quietly goes back to the chip strip;
//   2. the grid is mirrored (rail on the right) or sized so the panel loses more
//      than the rail's own column;
//   3. the rail stops being sticky, so a long case scrolls it away;
//   4. `aria-orientation` stops following the layout, so a screen reader promises
//      Up/Down arrows to a horizontal strip (or the reverse).
//
// These read source, not dist/: the built-HTML contract (one tab per panel,
// aria-controls wiring, the noscript reveal) is bound separately in
// `tests/built/project-dashboard.test.ts`; the article's no-tabs contract lives
// in `tests/built/post-reading.test.ts`. The assertions below only add
// "…and it is laid out as a rail".

const here = dirname(fileURLToPath(import.meta.url));
const ROOT = join(here, '..', '..');
const read = (rel: string) => readFileSync(join(ROOT, rel), 'utf8');

/** Pages whose page-level dashboard is the page's navigation, not a control. */
const RAIL_PAGES = [
  'src/pages/projects/[slug].astro',
  'src/pages/en/projects/[slug].astro',
  'src/pages/projects/volta/[part].astro',
  'src/pages/en/projects/volta/[part].astro',
];

/** Pages with a second, nested dashboard inside the case panel. */
const NESTED_PAGES = ['src/pages/projects/[slug].astro', 'src/pages/en/projects/[slug].astro'];

describe('section rail layout', () => {
  const component = read('src/components/SectionTabs.astro');

  it('gives the tablist a rail column at the START edge, 200px wide', () => {
    // `200px minmax(0, 1fr)` and not the reverse: the panel keeps the rest, and
    // the rail never grows into the measure.
    expect(component).toContain('grid-template-columns: 200px minmax(0, 1fr)');
    expect(component).toContain(".section-tabs[data-layout='rail'] > .section-panels");
    expect(component).toContain(".section-tabs[data-layout='rail'] > .section-tablist");
  });

  it('only becomes a rail at ≥1100px, where the width exists', () => {
    const start = component.indexOf('@media (min-width: 1100px) {');
    expect(start).toBeGreaterThan(-1);
    const block = component.slice(start, component.indexOf('@media (min-width: 1100px) and'));
    expect(block).toContain('grid-template-columns: 200px minmax(0, 1fr)');
    // The rail undoes the chip capsule, keeps the hairline, and pins itself.
    expect(block).toContain('position: sticky');
    expect(block).toContain('border-inline-start: 1px solid var(--border-color)');
    expect(block).toContain('border-inline-start: 2px solid transparent');
  });

  it('pins the chip strip to the viewport top at every width below the rail', () => {
    const start = component.indexOf('@media (max-width: 1099px) {');
    expect(start).toBeGreaterThan(-1);
    const block = component.slice(start, component.indexOf('@media (max-width: 767px) {', start));
    // No `:not(.section-tabs--sm)`: a nested `--sm` dashboard's chip strip has
    // to pin exactly like a page-level one.
    expect(block).toContain('.section-tabs > .section-tablist');
    expect(block).toContain('position: sticky');
    // `--pinned-top`, not the header height: the site header is in flow
    // (2027-01), so a strip offset by the bar would float 65px down the page.
    expect(block).toContain('top: var(--pinned-top)');
    expect(block).not.toContain('top: var(--nav-mobile-h)');
    expect(block).toContain('background: var(--background-primary)');
  });

  it('renders the opt-in attribute the styles and the controller read', () => {
    expect(component).toContain("data-layout={layout === 'rail' ? 'rail' : undefined}");
    expect(component).toContain("layout?: 'chips' | 'rail'");
    // Default stays chips: a nested dashboard must not inherit a rail.
    expect(component).toContain("layout = 'chips'");
  });

  it('keeps aria-orientation in step with the layout', () => {
    const controller = read('src/lib/section-tabs-controller.ts');
    expect(controller).toContain("root.getAttribute('data-layout') === 'rail'");
    expect(controller).toContain('aria-orientation');
    expect(controller).toContain("'(min-width: 1100px)'");
  });

  it.each(RAIL_PAGES)('%s opts its page-level dashboard into the rail', (page) => {
    // `[\s\S]{0,400}?`, not `[^>]*`: the tag carries `=>` inside its props, so a
    // negated `>` class stops at the first arrow and never sees the layout prop.
    expect(read(page)).toMatch(/<SectionTabs[\s\S]{0,400}?\blayout="rail"/);
  });

  it.each(NESTED_PAGES)('%s keeps the nested case-sections dashboard on chips', (page) => {
    const source = read(page);
    const at = source.indexOf('size="sm"');
    expect(at).toBeGreaterThan(-1);
    // The nested tag is the only `--sm` dashboard on a project page, and it must
    // not pick the rail up: a rail inside the case panel has nowhere to sit.
    expect(source.slice(at, at + 200)).not.toContain('layout="rail"');
  });
});
