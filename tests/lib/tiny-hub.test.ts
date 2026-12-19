import { describe, it, expect } from 'bun:test';
import fs from 'node:fs';
import path from 'node:path';
import { FILES, START, END, renderBlock } from '../../scripts/gen-tiny-hub.mjs';

/**
 * Binds the tiny-projects hub case to its manifest copy:
 * `src/data/tiny-manifest.json` is a copy of `tiny-projects/manifest.json`
 * (the portfolio root's own gate checks the two stay equal), and the answers
 * block between the markers in both hub files must equal what
 * `scripts/gen-tiny-hub.mjs` renders from it. Edit the block by hand or forget
 * to re-run `bun run tiny:hub` and this turns red.
 */

const ROOT = path.resolve(import.meta.dir, '../..');
const manifest = JSON.parse(
  fs.readFileSync(path.join(ROOT, 'src/data/tiny-manifest.json'), 'utf8'),
);

describe('tiny-projects hub — generated from the manifest', () => {
  for (const lang of ['ru', 'en'] as const) {
    it(`${lang}: the answers block equals renderBlock(manifest)`, () => {
      const md = fs.readFileSync(FILES[lang], 'utf8');
      const start = md.indexOf(START);
      const end = md.indexOf(END);
      expect(start).toBeGreaterThan(-1);
      expect(end).toBeGreaterThan(start);
      const found = md.slice(start + START.length, end).trim();
      expect(found).toBe(renderBlock(manifest, lang).trim());
    });
  }

  it('every answer carries a question and an answer in both locales', () => {
    expect(manifest.answers.length).toBeGreaterThan(0);
    for (const a of manifest.answers) {
      for (const lang of ['ru', 'en'] as const) {
        expect(a.question?.[lang], `${a.id} question.${lang}`).toBeTruthy();
        expect(a.answer?.[lang], `${a.id} answer.${lang}`).toBeTruthy();
      }
      expect(a.path).toMatch(/^tiny\/\d{2}-[a-z0-9-]+$/);
      expect(a.as_of).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });
});
