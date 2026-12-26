import { describe, it, expect } from 'bun:test';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Glossary term cross-references («Связанные понятия» / «Упоминается в») render
// as compact pill buttons instead of described cards, while the same shared
// board keeps cards on project, post and library pages.
//
// The defect this binds: the board was switched globally to buttons (or the
// term page stopped opting in and grew its six cards back). The `buttons` prop
// is the seam: RelatedBoard owns the pill markup + CSS; Backlinks forwards the
// prop; only Term.astro opts in.

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (rel: string) => readFileSync(join(ROOT, rel), 'utf8');

const BOARD = read('src/components/RelatedBoard.astro');
const BACKLINKS = read('src/components/Backlinks.astro');
const TERM = read('src/layouts/Term.astro');

describe('glossary term cross-references — buttons, not cards', () => {
  it('RelatedBoard exposes an opt-in buttons prop with pill markup and tooltips', () => {
    expect(BOARD).toMatch(/buttons\?: boolean;/);
    expect(BOARD).toContain('class="related-board-buttons"');
    expect(BOARD).toContain('class="related-board-button"');
    expect(BOARD).toContain('title={item.brief || undefined}');
    expect(BOARD).toContain('class="related-board-button-title"');
    // Cards stay for the other callers.
    expect(BOARD).toContain('class="related-board-cards"');
  });

  it('styles the buttons with the shared 44px pill recipe', () => {
    expect(BOARD).toMatch(/\.related-board-buttons \{[\s\S]*?display: flex;[\s\S]*?flex-wrap: wrap;/);
    expect(BOARD).toMatch(/\.related-board-button \{[\s\S]*?block-size: 2\.75rem;/);
    expect(BOARD).toMatch(/\.related-board-button \{[\s\S]*?border-radius: var\(--radius-full\);/);
    expect(BOARD).toMatch(/\.related-board-button-title \{[\s\S]*?text-overflow: ellipsis;/);
  });

  it('Backlinks forwards the flag and only Term.astro opts in', () => {
    expect(BACKLINKS).toMatch(/buttons\?: boolean;/);
    expect(BACKLINKS).toContain('buttons={buttons}');
    expect(TERM).toMatch(/<RelatedBoard[^>]*\bbuttons\b/);
    expect(TERM).toMatch(/<Backlinks[\s\S]*?\bbuttons\b[\s\S]*?\/>/);
    // Other callers keep described cards.
    expect(read('src/layouts/Post.astro')).not.toMatch(/<Backlinks[^>]*\bbuttons\b/);
    expect(read('src/pages/projects/[slug].astro')).not.toMatch(/<Backlinks[^>]*\bbuttons\b/);
    expect(read('src/pages/projects/[slug].astro')).not.toMatch(/<RelatedBoard[^>]*\bbuttons\b/);
    expect(read('src/components/BookRelated.astro')).not.toMatch(/<RelatedBoard[^>]*\bbuttons\b/);
  });
});
