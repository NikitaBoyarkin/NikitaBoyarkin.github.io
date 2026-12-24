import { describe, it, expect } from 'bun:test';
import fs from 'node:fs';
import path from 'node:path';
import { parse as parseYaml } from 'yaml';

/**
 * The French locale is a *third authored branch*, not a runtime translation of
 * the other two. Two properties make that claim checkable, and both fail
 * silently when they stop being true:
 *
 *   1. **Slug parity.** A French case, term, shelf note or Volta module has the
 *      same slug as its RU and EN twins, because the routes, the sitemap and the
 *      language switcher all derive the twin URL from the slug. A missing slug
 *      renders a dead `/fr/<x>/` link in the switcher, and nothing else notices.
 *   2. **The card still fits its schema.** `description` is 120–200 characters
 *      and the STAR fields are ≤600 — the bounds exist because the card prints
 *      them, and a French translation runs 10–15 % longer than the English it
 *      came from. `astro build` also refuses a violation, but it reports one
 *      file at a time and stops; this lists them all.
 *
 * Deliberately NOT checked: that the French text is a good translation. No test
 * can hold that, and a test that pretends to would be worse than none.
 */

const CONTENT = path.resolve(import.meta.dir, '../../src/content');

const filesOf = (dir: string): string[] => {
  const full = path.join(CONTENT, dir);
  if (!fs.existsSync(full)) return [];
  return fs
    .readdirSync(full)
    .filter((f) => /\.mdx?$/.test(f) && !f.startsWith('_'))
    .sort();
};

const frontmatterOf = (dir: string, file: string): Record<string, unknown> => {
  const raw = fs.readFileSync(path.join(CONTENT, dir, file), 'utf8');
  const block = raw.split('---')[1];
  if (!block) throw new Error(`${dir}/${file} has no frontmatter`);
  return (parseYaml(block) as Record<string, unknown>) ?? {};
};

/** Collection pairs that must carry identical slugs: [french, english, russian]. */
const MIRRORS: [string, string, string][] = [
  ['projects-fr', 'projects-en', 'projects'],
  ['glossary-fr', 'glossary-en', 'glossary'],
  ['library-fr', 'library-en', 'library'],
  ['volta-parts-fr', 'volta-parts-en', 'volta-parts'],
  ['networking-fr', 'networking-en', 'networking'],
  ['achievements-fr', 'achievements-en', 'achievements'],
];

describe('French collections mirror the slugs of their twins', () => {
  for (const [fr, en, ru] of MIRRORS) {
    it(`${fr} has exactly the slugs of ${en} and ${ru}`, () => {
      const french = filesOf(fr);
      expect(french.length).toBeGreaterThan(0);
      expect(french).toEqual(filesOf(en));
      expect(french).toEqual(filesOf(ru));
    });
  }

  it('posts-fr is a subset of the RU posts (a translation, never a new post)', () => {
    const french = filesOf('posts-fr');
    const russian = filesOf('posts');
    expect(french.length).toBeGreaterThan(0);
    for (const file of french) {
      expect(russian).toContain(file);
    }
  });
});

describe('French project cards fit the schema the card prints', () => {
  const projects = filesOf('projects-fr');

  it('every description is 120–200 characters', () => {
    const bad = projects
      .map((file) => {
        const description = String(frontmatterOf('projects-fr', file).description ?? '');
        return { file, length: description.length };
      })
      .filter((x) => x.length < 120 || x.length > 200);
    expect(bad).toEqual([]);
  });

  it('every STAR field stays under 600 characters', () => {
    const bad: { file: string; field: string; length: number }[] = [];
    for (const file of projects) {
      const star = frontmatterOf('projects-fr', file).star as Record<string, string> | undefined;
      if (!star) continue;
      for (const [field, value] of Object.entries(star)) {
        if (typeof value === 'string' && value.length > 600) {
          bad.push({ file, field, length: value.length });
        }
      }
    }
    expect(bad).toEqual([]);
  });

  it('every Volta part description is 120–200 characters', () => {
    const bad = filesOf('volta-parts-fr')
      .map((file) => {
        const description = String(frontmatterOf('volta-parts-fr', file).description ?? '');
        return { file, length: description.length };
      })
      .filter((x) => x.length < 120 || x.length > 200);
    expect(bad).toEqual([]);
  });
});

describe('French content carries no foreign-script corruption', () => {
  /**
   * The vault has a documented corruption mode: CJK glyphs land inside Russian
   * or Latin prose during a bulk write, and the page still renders. A French
   * page has no reason to contain a single Han, Hiragana or Katakana glyph, so
   * any hit is a defect, not content.
   */
  const CJK = /[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/;

  for (const [fr] of MIRRORS) {
    it(`${fr} has no CJK characters`, () => {
      const hits = filesOf(fr).filter((file) =>
        CJK.test(fs.readFileSync(path.join(CONTENT, fr, file), 'utf8')),
      );
      expect(hits).toEqual([]);
    });
  }
});
