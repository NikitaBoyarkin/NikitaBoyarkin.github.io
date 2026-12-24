import { describe, it, expect } from 'bun:test';
import fs from 'node:fs';
import path from 'node:path';

/**
 * Binds the prose layer documented in `docs/prd-readability.md` (D16, as amended)
 * to a mechanism.
 *
 * The change this guards is a *deletion*: ~300 lines of prose rules were removed
 * from `global.css` and `blog.css` and replaced by `src/styles/prose.css`, whose
 * selectors are class-scoped. Nothing about that deletion is visible at runtime
 * — a stylesheet that silently lost its heading or table rules still builds, still
 * passes every other test, and still ships 135 green pages. Hence this file.
 *
 * What fails when the claim stops being true:
 *  - a prose rule re-added under the old `#project-content` / `.post-content`
 *    selectors (it would win on specificity and shadow the new layer)
 *  - a wiring site losing `class="prose"`, or losing the id it must keep —
 *    `InnerTOC.astro` defaults to `#project-content`, `Post.astro` passes
 *    `#post-content`, and `tests/built/toc.test.ts` asserts both in built HTML
 *  - a hex literal creeping into `prose.css`, which would take colour out of the
 *    per-theme tokens and off `.claude/hooks/contrast-gate.js`'s inputs (that
 *    hook resolves only solid hex and reads only global.css)
 *  - `prose.css` being imported before the sheets it must win against
 *
 * The same change also collapses the three container widths (`.container` 800px,
 * `.container-wide` 880px, `.container-content`) into one wide frame: `global.css`
 * declares `.container { max-width: var(--content-max) }` and both modifiers are
 * gone from CSS and from every page's markup. The reading measure now lives only
 * on `.prose`; `.post-content` takes the wide frame as well.
 *
 * NOT bound here: the rendered result (does the heading actually look right,
 * is the measure actually ~66ch). That is «Verified by eye» in the PRD, not a test.
 */

const ROOT = path.resolve(import.meta.dir, '../..');
const read = (rel: string) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

/** Comments are dropped so prose that *talks about* the old selectors is not a hit. */
const stripComments = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, '');

const PROSE = 'src/styles/prose.css';
const GLOBAL = 'src/styles/global.css';
const BLOG = 'src/styles/blog.css';

/**
 * Every surface that renders Markdown, the attribute it must carry, and the id it
 * must keep. The id is load-bearing; the class is what styles.
 */
const WIRING_SITES: Array<[file: string, markup: string]> = [
  ['src/pages/projects/[slug].astro', '<article id="project-content" class="prose">'],
  ['src/pages/en/projects/[slug].astro', '<article id="project-content" class="prose">'],
  ['src/pages/projects/volta/[part].astro', '<article id="project-content" class="prose">'],
  ['src/pages/en/projects/volta/[part].astro', '<article id="project-content" class="prose">'],
  ['src/layouts/Post.astro', '<div class="post-body prose" id="post-content" set:html={rendered} />'],
];

describe('prose layer', () => {
  it('has a stylesheet that defines the measure tokens and the .prose root', () => {
    const css = stripComments(read(PROSE));
    expect(css).toContain('.prose {');
    for (const token of ['--prose-measure', '--prose-size', '--prose-lh', '--prose-indent']) {
      expect(css).toMatch(new RegExp(`${token}\\s*:`));
    }
    // The measure is a `ch` value, which only resolves correctly because the size
    // lives on the same element — see the trap documented in the sheet itself.
    expect(css).toMatch(/--prose-measure:\s*[\d.]+ch/);
    expect(css).toMatch(/\.prose\s*\{[^}]*max-width:\s*var\(--prose-measure\)/);
    expect(css).toMatch(/\.prose\s*\{[^}]*font-size:\s*var\(--prose-size\)/);
  });

  it('keeps every colour on a theme token, so contrast-gate stays on its inputs', () => {
    const css = stripComments(read(PROSE));
    const hex = css.match(/#[0-9a-fA-F]{3,8}\b/g) ?? [];
    expect(hex).toEqual([]);
  });

  it('covers the elements the content actually contains', () => {
    const css = stripComments(read(PROSE));
    for (const sel of [
      '.prose > h1:first-child', // the page heading that had no rule at all
      '.prose h2',
      '.prose h3',
      '.prose p',
      '.prose p + p',
      '.prose a',
      '.prose pre',
      '.prose table',
      '.prose details',
      '.prose summary',
      '.prose iframe',
      '.prose img',
    ]) {
      expect(css).toContain(sel);
    }
    // The scroll + fade-hint recipe for wide tables, at the narrow breakpoint.
    expect(css).toMatch(/@media \(max-width: 768px\)\s*\{[\s\S]*?\.prose table[\s\S]*?overflow-x: auto/);
    expect(css).toMatch(/background-attachment|no-repeat local/);
  });

  it('is scoped to the article layouts, after blog.css', () => {
    // The sheet used to be imported by `Base.astro`, which put 436 lines of
    // article CSS on all 223 pages (100 render `.prose`). It now lives in the
    // templates that produce prose, after `blog.css` so it wins on ties.
    const base = read('src/layouts/Base.astro');
    expect(base, 'prose.css is back in the every-page bundle').not.toContain('styles/prose.css');

    const post = read('src/layouts/Post.astro');
    const blog = post.indexOf('styles/blog.css');
    const prose = post.indexOf('styles/prose.css');
    expect(blog).toBeGreaterThan(-1);
    expect(prose).toBeGreaterThan(blog);

    for (const rel of [
      'src/pages/projects/[slug].astro',
      'src/pages/en/projects/[slug].astro',
      'src/pages/projects/volta/[part].astro',
      'src/pages/en/projects/volta/[part].astro',
    ]) {
      expect(read(rel), `${rel} lost prose.css`).toContain('styles/prose.css');
    }
  });
});

describe('migration — the old ID-scoped blocks are gone, not duplicated', () => {
  // A surviving rule under these selectors outranks `.prose …` at any load order
  // (1-0-0 beats 0-1-0), so a single leftover silently reverts that element.
  it.each([
    [GLOBAL, ['#project-content']],
    [BLOG, ['.post-content h2', '.post-content p', '.post-content pre', '.post-content code', '.post-content li', '.post-content a']],
  ])('%s carries no prose element rules left behind', (file, forbidden) => {
    const css = stripComments(read(file));
    for (const sel of forbidden) {
      expect(css).not.toContain(sel);
    }
  });

  it('gives posts the wide frame while the reading measure stays on .prose', () => {
    const css = stripComments(read(BLOG));
    // Posts share the site-wide wide frame; the ~75ch reading measure lives on
    // `.prose` (see the first describe), so the column no longer carries it.
    expect(css).toMatch(/\.post-content\s*\{[^}]*max-width:\s*var\(--content-max\)/);
    expect(css).toMatch(/\.post-content\s*\{[^}]*font-size:\s*var\(--prose-size\)/);
  });

  it('keeps the prose centred when the TOC rail is hidden', () => {
    const global = stripComments(read(GLOBAL));
    const prose = stripComments(read(PROSE));

    // Posts start with `html.toc-collapsed`. The collapsed rule releases the
    // page frame, but must not release `.prose`'s measure: doing so stretched
    // the article across the viewport instead of centring the text.
    const collapsed = global.match(/html\.toc-collapsed\s+main[\s\S]*?\n  \}/)?.[0] ?? '';
    expect(collapsed).toContain('max-width: none');
    expect(collapsed).toContain('html.toc-collapsed .post-content');
    expect(collapsed).not.toContain('html.toc-collapsed .prose');

    expect(prose).toMatch(/\.prose\s*\{[^}]*max-width:\s*var\(--prose-measure\)/);
    expect(prose).toMatch(/\.prose\s*\{[^}]*margin-inline:\s*auto/);
  });

  it('drops the dead rules the migration replaced', () => {
    expect(stripComments(read(GLOBAL))).not.toContain('#project-title');
    expect(stripComments(read(BLOG))).not.toContain('.now-section');
  });
});

describe('wiring — the class styles, the id stays', () => {
  it.each(WIRING_SITES)('%s renders it', (file, markup) => {
    expect(read(file)).toContain(markup);
  });

  it('binds the single wide container frame and keeps the removed modifiers gone', () => {
    // One frame for every page: the three widths collapsed into `.container`.
    const css = stripComments(read(GLOBAL));
    expect(css).toMatch(/\.container\s*\{[^}]*max-width:\s*var\(--content-max\)/);
    expect(css).not.toContain('.container-wide');
    expect(css).not.toContain('.container-content');

    // The deletion has to reach the markup too. About keeps its body in
    // src/components/, so the scan spans src/pages *and* that file; a single
    // surviving modifier would silently keep a page on the old narrow frame.
    const pages = fs
      .readdirSync(path.join(ROOT, 'src/pages'), { recursive: true, encoding: 'utf8' })
      .filter((f) => f.endsWith('.astro'))
      .map((f) => `src/pages/${f}`);
    const dead = [...pages, 'src/components/AboutPage.astro'].filter((f) =>
      /container-(wide|content)/.test(read(f)),
    );
    expect(dead).toEqual([]);
  });
});
