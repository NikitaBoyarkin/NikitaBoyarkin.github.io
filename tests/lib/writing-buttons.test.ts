import { describe, it, expect } from 'bun:test';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Writing index («Статьи») — posts render as compact pill buttons, not cards.
//
// The defect this binds: `/writing/` used to render each post as a BlogCard in
// a vertical archive list (`blog-list--rows`): category badge, title, date,
// excerpt per row. The index reads faster as a row of buttons — title only,
// excerpt as the tooltip, category / date / read time in the visually-hidden
// label. The same 44px pill recipe as the glossary, demos and library indexes.
// `/topics/` and the post page keep `.blog-card` unchanged.
//
// What fails when the claim stops being true:
//   - a writing page imports BlogCard again or brings `blog-list--rows` back;
//   - BlogFilter's client markup drifts back to card shape, so the filtered
//     row stops matching the static one;
//   - the CSS leaves blog.css or drops the shared 44px pill recipe;
//   - the `[hidden]` guard disappears (author `display: flex` beats UA hidden).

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

describe('writing index — posts as pill buttons', () => {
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
    expect(BUTTON).toContain('visually-hidden');
    expect(BUTTON).not.toContain('<article');
  });

  it('mirrors the same button markup in the client filter', () => {
    expect(FILTER).toContain('function postButtonHtml(p: Post): string');
    expect(FILTER).toContain('class="post-button"');
    expect(FILTER).toContain('title="${escapeHtml(p.excerpt)}"');
    expect(FILTER).toContain('class="post-button-title"');
    expect(FILTER).toContain("results.className = 'post-buttons'");
    expect(FILTER).not.toContain('cardHtml');
    expect(FILTER).not.toContain('blog-card');
    expect(FILTER).toContain("querySelectorAll<HTMLElement>('.post-button')");
  });

  it('styles the buttons globally with the 44px pill recipe and a wrapping row', () => {
    expect(CSS).toMatch(/\.post-buttons \{[\s\S]*?display: flex;[\s\S]*?flex-wrap: wrap;/);
    expect(CSS).toMatch(/\.post-button \{[\s\S]*?block-size: 2\.75rem;/);
    expect(CSS).toMatch(/\.post-button \{[\s\S]*?border-radius: var\(--radius-full\);/);
    expect(CSS).toMatch(/\.post-button-title \{[\s\S]*?text-overflow: ellipsis;/);
    // Author display beats the UA hidden rule — the old cascade bug.
    expect(CSS).toMatch(/\.post-buttons\[hidden\][\s\S]*?display: none;/);
    expect(CSS).not.toContain('.blog-list--rows');
  });
});
