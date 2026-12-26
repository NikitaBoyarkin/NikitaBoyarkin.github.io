import { describe, it, expect } from 'bun:test';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Словарь index — terms render as compact pill buttons, not bento cards.
//
// The defect this binds: /glossary/ used to render each term as a bordered
// card carrying the full definition. The index reads faster as a row of
// buttons: title only, definition as the tooltip and on the term page.
//
// The styles live in global.css on purpose: GlossaryFilter.astro re-renders
// the groups into #glossary-results, and scoped component styles never reached
// that injected markup (the filtered view shipped unstyled).
//
// What fails when the claim stops being true:
//   - GlossaryIndexPage renders `.term-card` or `.term-blurb` again;
//   - GlossaryFilter's client markup drifts back to card shape, so the
//     filtered list stops matching the static one;
//   - the button CSS leaves global.css or loses the shared 44px pill recipe;
//   - the button drops the description tooltip.

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (rel: string) => readFileSync(join(ROOT, rel), 'utf8');

const PAGE = read('src/components/pages/GlossaryIndexPage.astro');
const FILTER = read('src/components/GlossaryFilter.astro');
const CSS = read('src/styles/global.css');

describe('glossary index — terms as pill buttons', () => {
  it('renders the static terms as buttons with the definition as tooltip', () => {
    expect(PAGE).toContain('class="term-button"');
    expect(PAGE).toContain('class="term-buttons"');
    expect(PAGE).toContain('title={t.description}');
    expect(PAGE).toContain('class="term-button-title"');
    expect(PAGE).not.toContain('term-card');
    expect(PAGE).not.toContain('term-blurb');
    expect(PAGE).not.toContain('term-grid');
  });

  it('mirrors the same button markup in the client filter', () => {
    expect(FILTER).toContain('function buttonHtml(t: Term): string');
    expect(FILTER).toContain('class="term-button"');
    expect(FILTER).toContain('title="${escapeHtml(t.description)}"');
    expect(FILTER).toContain('class="term-button-title"');
    expect(FILTER).toContain('<div class="term-buttons">');
    expect(FILTER).not.toContain('term-card');
    expect(FILTER).not.toContain('term-blurb');
    expect(FILTER).toContain("querySelectorAll('.term-button')");
  });

  it('styles the buttons and their group headings globally, with the pill recipe', () => {
    expect(CSS).toMatch(/\.term-buttons \{[\s\S]*?display: flex;[\s\S]*?flex-wrap: wrap;/);
    expect(CSS).toMatch(/\.term-button \{[\s\S]*?block-size: 2\.75rem;/);
    expect(CSS).toMatch(/\.term-button \{[\s\S]*?border-radius: var\(--radius-full\);/);
    expect(CSS).toMatch(/\.term-button-title \{[\s\S]*?text-overflow: ellipsis;/);
    // Filtered results reuse the same group markup, so its styles must not be
    // scoped back into the page component.
    expect(CSS).toContain('.level-group {');
    expect(CSS).toContain('.level-heading {');
    expect(PAGE).not.toContain('<style>');
  });
});
