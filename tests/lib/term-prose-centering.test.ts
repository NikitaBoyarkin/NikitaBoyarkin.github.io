import { describe, it, expect } from 'bun:test';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Glossary term pages — the definition prose is centered in the content box.
//
// The defect this binds: when page-scoped CSS left Base.astro (e3f6ed0),
// Term.astro was not given prose.css even though it renders the same
// `.post-body.prose` column as Post.astro. Measured at 1440px: #term-content
// ran 1172px wide, flush with the frame, instead of a 66ch measure centered
// on <main>.
//
// What fails when the claim stops being true:
//   - Term.astro stops importing prose.css (styles silently vanish);
//   - the term body stops carrying `.prose`, so the measure never applies;
//   - `.prose` loses `max-width: var(--prose-measure)` or `margin-inline: auto`.

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (rel: string) => readFileSync(join(ROOT, rel), 'utf8');

const TERM = read('src/layouts/Term.astro');
const PROSE = read('src/styles/prose.css');

describe('glossary term pages — centered prose', () => {
  it('loads prose.css on every term route', () => {
    expect(TERM).toContain("import '../styles/prose.css';");
  });

  it('opts the definition body into the prose column', () => {
    expect(TERM).toMatch(/class="post-body prose"[^>]*id="term-content"/);
  });

  it('centers the 66ch measure inside the content box', () => {
    expect(PROSE).toMatch(
      /\.prose \{[\s\S]*?max-width: var\(--prose-measure\);[\s\S]*?margin-inline: auto;/,
    );
  });
});
