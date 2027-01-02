import { describe, it, expect } from 'bun:test';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Writing index («Статьи») — posts render as grid tiles with their facts on the
// face, not as title-only pills.
//
// The defect this binds, in its second edition. First: `/writing/` was a
// vertical archive of BlogCards (badge, title, date, excerpt per row) and the
// index read faster as a row of 44px pills. Then the pill hid the three things
// a reader chooses a piece by — what kind it is, when it was written, how long
// it takes — so every click was a guess (owner's call, 2027-01). A pill cannot
// hold four facts; a grid tile can. What must stay true either way is that the
// static list and the client-filtered list are the same object, and that the
// author `display` never beats the `[hidden]` the filter toggles.
//
// What fails when the claim stops being true:
//   - a writing page imports BlogCard again;
//   - the tile loses its meta row, or the meta goes back into a
//     `visually-hidden` label;
//   - BlogFilter's client markup drifts to another shape, so a filtered list
//     stops looking like the static one;
//   - the CSS leaves blog.css, stops being a grid, or invents its own padding
//     and radius instead of the card recipe;
//   - the `[hidden]` guard disappears (author `display` beats UA hidden).

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (rel: string) => readFileSync(join(ROOT, rel), 'utf8');

const PAGES = [
  read('src/pages/writing/[...page].astro'),
  read('src/pages/en/writing/[...page].astro'),
  read('src/pages/fr/writing/[...page].astro'),
];
const BUTTON = read('src/components/PostButton.astro');
const FILTER = read('src/components/BlogFilter.astro');
const CSS = read('src/styles/blog.css');

describe('writing index — posts as grid tiles with meta', () => {
  it('renders the three locale pages through PostButton, not the old card list', () => {
    for (const page of PAGES) {
      expect(page).toContain("import PostButton from");
      expect(page).toContain('<PostButton');
      expect(page).toContain('class="post-buttons');
      expect(page).not.toContain('BlogCard');
      expect(page).not.toContain('blog-list--rows');
    }
    expect(BUTTON).toContain('class="post-button"');
    expect(BUTTON).toContain('title={excerpt || undefined}');
    expect(BUTTON).toContain('class="post-button-title"');
    expect(BUTTON).not.toContain('<article');
  });

  it('prints category, date and reading time on the tile, not in a hidden label', () => {
    expect(BUTTON).toContain('class="post-button-meta"');
    expect(BUTTON).toContain('class="post-button-category"');
    expect(BUTTON).toContain('class="post-button-date"');
    expect(BUTTON).toContain('class="post-button-readtime"');
    expect(BUTTON).not.toContain('visually-hidden');
  });

  it('mirrors the same tile markup in the client filter', () => {
    expect(FILTER).toContain('function postButtonHtml(p: Post): string');
    expect(FILTER).toContain('class="post-button"');
    expect(FILTER).toContain('title="${escapeHtml(p.excerpt)}"');
    expect(FILTER).toContain('class="post-button-title"');
    expect(FILTER).toContain('class="post-button-meta"');
    expect(FILTER).toContain('class="post-button-category"');
    expect(FILTER).toContain("results.className = 'post-buttons'");
    expect(FILTER).not.toContain('cardHtml');
    expect(FILTER).not.toContain('blog-card');
    expect(FILTER).toContain("querySelectorAll<HTMLElement>('.post-button')");
  });

  it('lays the tiles out as a grid on the card recipe', () => {
    expect(CSS).toMatch(/\.post-buttons \{[\s\S]*?display: grid;/);
    expect(CSS).toMatch(/\.post-buttons \{[\s\S]*?repeat\(auto-fill, minmax\(/);
    expect(CSS).toMatch(/\.post-button \{[\s\S]*?padding: var\(--card-padding\);/);
    expect(CSS).toMatch(/\.post-button \{[\s\S]*?border-radius: var\(--card-radius\);/);
    expect(CSS).toMatch(/\.post-button-meta \{[\s\S]*?font-size:/);
    // The 44px pill is retired on this surface: a height that cannot hold a
    // title plus two facts is the regression, not the recipe.
    expect(CSS).not.toMatch(/\.post-button \{[\s\S]*?block-size: 2\.75rem;/);
    // Author display beats the UA hidden rule — the old cascade bug.
    expect(CSS).toMatch(/\.post-buttons\[hidden\][\s\S]*?display: none;/);
    expect(CSS).not.toContain('.blog-list--rows');
  });
});
