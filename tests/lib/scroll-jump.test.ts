import { describe, it, expect } from 'bun:test';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// The header is in flow, and the page has a way back to its edges.
//
// Two decisions from 2027-01 that only make sense together, which is why they
// share a file.
//
// 1. The top bar (`.nav-mobile`) is NOT sticky. It was a floating pill pinned
//    `--space-2` from the viewport edge; on a long read that is a translucent
//    band over the text, and the reading surfaces are what this site is for.
//    The consequence is not cosmetic: everything that pinned itself "under the
//    bar" was offset by `--nav-mobile-h` (65px), so a sub-bar that still did
//    would float 65px down the viewport with page content visible above it.
//    Those offsets now read `--pinned-top`, which is zero.
//
// 2. `ScrollJump` puts two buttons in the bottom-right corner: to the top, to
//    the end. With the bar gone, the reader needs them; they must also work
//    without JavaScript (real anchors) and must not offer a no-op button at the
//    end of the page.
//
// What fails when the claim stops being true:
//   - `.nav-mobile` goes back to `position: sticky` and nobody notices the
//     header covering prose again;
//   - a pinned offset keeps `--nav-mobile-h`, so the filter bar or the section
//     strip hangs 65px below the viewport edge;
//   - the jump buttons stop being anchors, so they die with scripting off;
//   - the `[hidden]` guard disappears and the disabled button stays clickable;
//   - the control starts printing on paper.

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (rel: string) => readFileSync(join(ROOT, rel), 'utf8');
const stripComments = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, '');

const GLOBAL = stripComments(read('src/styles/global.css'));
const JUMP = read('src/components/ScrollJump.astro');
const BASE = read('src/layouts/Base.astro');

/** The body of the LAST `selector { … }` block — the pinned variant of a rule
 *  that is declared twice (base layout, then inside a media query). */
function blockOfLast(css: string, selector: string): string {
  const at = css.lastIndexOf(selector);
  expect(at, `no ${selector} block`).toBeGreaterThan(-1);
  const open = css.indexOf('{', at);
  const close = css.indexOf('}', open);
  return css.slice(open + 1, close);
}

/** The body of the first `selector { … }` block. */
function blockOf(css: string, selector: string): string {
  const at = css.indexOf(selector);
  expect(at, `no ${selector} block`).toBeGreaterThan(-1);
  const open = css.indexOf('{', at);
  const close = css.indexOf('}', open);
  return css.slice(open + 1, close);
}

describe('header — in flow, not pinned', () => {
  it('does not stick, and keeps the floating-pill surface', () => {
    const bar = blockOf(GLOBAL, '.nav-mobile {');
    expect(bar).toContain('position: relative;');
    expect(bar).not.toContain('position: sticky;');
    // The pill recipe is unchanged: a pinned bar was a look, not a layout.
    expect(bar).toContain('border-radius: var(--radius-xl);');
    expect(bar).toContain('box-shadow: var(--shadow-popup);');
  });

  it('defines the pinned offset once, and it is not the bar height', () => {
    expect(GLOBAL.match(/--pinned-top:/g)).toHaveLength(1);
    // Zero, plus the notch inset for a `viewport-fit=cover` phone — never the
    // header height, which is what made pinned chrome float below the edge.
    expect(GLOBAL).toMatch(/--pinned-top:\s*env\(safe-area-inset-top, 0px\);/);
    // The bar height token survives — the homepage hero measures the header —
    // but nothing pins with it any more.
    const pinnedWithBarHeight = [...GLOBAL.matchAll(/top:\s*(?:calc\()?var\(--nav-mobile-h\)/g)];
    expect(pinnedWithBarHeight, 'sticky offsets still using the header height').toEqual([]);
  });

  it('pins the filter bar and the section strip at the viewport top', () => {
    // The sticky rule lives in a `@media` block further down the sheet, so the
    // LAST `.project-filter-bar {` is the pinned one; the first is the base
    // layout it inherits.
    const filter = blockOfLast(GLOBAL, '.project-filter-bar {');
    expect(filter).toContain('position: sticky;');
    expect(filter).toContain('top: var(--pinned-top);');
    // The explorer's side rail keeps its own breathing space under the edge.
    expect(GLOBAL).toMatch(/top: calc\(var\(--pinned-top\) \+ var\(--space-4\)\);/);
    // And the dashboard chip strip, which pins in its own component.
    const sectionTabs = stripComments(read('src/components/SectionTabs.astro'));
    expect(sectionTabs).toContain('top: var(--pinned-top);');
    expect(sectionTabs).not.toContain('top: var(--nav-mobile-h);');
  });

  it('opens the drawer from the page edge, not from a bar that scrolled away', () => {
    const drawer = blockOf(GLOBAL, '#site-nav {');
    expect(drawer).toContain('position: fixed;');
    expect(drawer).not.toContain('--bar-h');
    expect(drawer).toContain('env(safe-area-inset-top)');
  });
});

describe('scroll jump — bottom-right, works without JS', () => {
  it('is rendered once, on every page, with an end-of-page marker', () => {
    expect(BASE).toContain("import ScrollJump from '../components/ScrollJump.astro'");
    expect(BASE).toContain('<ScrollJump lang={lang} />');
    expect(BASE).toContain('id="page-bottom"');
    // The marker must come before the control in the document, so the anchor
    // exists by the time the button is reachable.
    expect(BASE.indexOf('id="page-bottom"')).toBeLessThan(BASE.indexOf('<ScrollJump'));
  });

  it('offers both directions as real anchors', () => {
    expect(JUMP).toContain('href="#"');
    expect(JUMP).toContain('href="#page-bottom"');
    expect(JUMP).toContain('data-jump="top"');
    expect(JUMP).toContain('data-jump="bottom"');
    // Labels are locale copy, not hardcoded Russian on /en/ and /fr/.
    expect(JUMP).toContain('pick(lang, {');
    expect(JUMP).toContain('aria-label={topLabel}');
    expect(JUMP).toContain('aria-label={bottomLabel}');
  });

  it('sits in the bottom-right corner, below every dialog', () => {
    expect(JUMP).toMatch(/\.scroll-jump \{[\s\S]*?position: fixed;/);
    expect(JUMP).toMatch(/\.scroll-jump \{[\s\S]*?inset-block-end: calc\(var\(--space-4\) \+ env\(safe-area-inset-bottom\)\);/);
    expect(JUMP).toMatch(/\.scroll-jump \{[\s\S]*?inset-inline-end: calc\(var\(--space-4\) \+ env\(safe-area-inset-right\)\);/);
    expect(JUMP).toMatch(/\.scroll-jump \{[\s\S]*?z-index: var\(--z-float\);/);
  });

  it('takes 44px targets, never prints, and respects reduced motion', () => {
    expect(JUMP).toMatch(/inline-size: 2\.75rem;/);
    expect(JUMP).toMatch(/block-size: 2\.75rem;/);
    expect(JUMP).toContain('@media print');
    expect(JUMP).toContain('prefers-reduced-motion: reduce');
    expect(JUMP).toContain("reduceMotion.matches ? 'auto' : 'smooth'");
  });

  it('hides the button that would do nothing at each end', () => {
    expect(JUMP).toContain('[hidden] {');
    expect(JUMP).toContain('display: none;');
    expect(JUMP).toContain('if (up) up.hidden = y <= 1;');
    expect(JUMP).toMatch(/if \(down\) down\.hidden = max <= 1 \|\| y >= max - 1;/);
  });
});
