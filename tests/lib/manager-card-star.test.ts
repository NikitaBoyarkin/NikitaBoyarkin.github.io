import { describe, it, expect } from 'bun:test';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// `/projects/` catalogues the cases; `starPreview` lets a caller pick how much
// of the STAR block a card prints (`result`, `task-result`, or `none`).
//
// The defect this binds: with `grouped` or `buttons` leaking onto a board that
// is not the catalogue, a flat curated board loses its own shape. The
// `starPreview` plumbing is still asserted board → card → block below so a
// removed prop cannot silently fall back to the Result row everywhere.
//
// What fails when the claim stops being true:
//   - `groupByYear` stops rendering year groups on a board that asks for them;
//   - the manager/colleague conditional collapses, so `/colleague/` and
//     `/projects/` grow a second row too
//   - `ProjectBoard` / `ProjectCard` drop the prop, and the value never reaches
//     `StarBlock`
//   - `StarBlock`'s `task-result` mapping loses `task`
//
// The rendered rows are asserted by the build (`tests/built`), not here.

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (rel: string) => readFileSync(join(ROOT, rel), 'utf8');

const board = read('src/components/ProjectBoard.astro');
const card = read('src/components/ProjectCard.astro');
const star = read('src/components/StarBlock.astro');
const lib = read('src/lib/projects.ts');

describe('project board — card previews Task + Result when asked', () => {
  it('threads the prop board → card → block', () => {
    expect(board).toMatch(/starPreview\?: StarPreview;/);
    expect(board).toMatch(/starPreview = 'result'/);
    // The board builds one props object and renders it in both layouts (the flat
    // role grid and the grouped catalogue), so the teaser has to ride there —
    // a second copy of the card props is exactly how this would drift.
    expect(board).toMatch(/const cardProps = \([\s\S]*?starPreview,/);
    expect(board.match(/<ProjectCard \{\.\.\.cardProps\(/g) ?? []).toHaveLength(2);
    expect(card).toMatch(/starPreview\?: StarPreview;/);
    expect(card).toMatch(/<StarBlock star=\{star\} lang=\{lang\} compact preview=\{starPreview\} \/>/);
  });

  it('maps `task-result` to the task and result rows, and has no four-row mode', () => {
    expect(lib).toMatch(/export type StarPreview = 'result' \| 'task-result' \| 'none';/);
    expect(star).toMatch(/'task-result': \['task', 'result'\],/);
    expect(star).toMatch(/result: \['result'\],/);
    // No card carries the whole skeleton; the four rows live on the case page.
    expect(star).not.toMatch(/full:/);
  });

  it('defaults to the outcome-only teaser everywhere else', () => {
    expect(star).toMatch(/preview = 'result'/);
    expect(card).toMatch(/starPreview = 'result'/);
    expect(board).toMatch(/starPreview = 'result'/);
  });
});
