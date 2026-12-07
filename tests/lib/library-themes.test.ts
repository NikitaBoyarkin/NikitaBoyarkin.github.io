// The shelf's concept vocabulary, run against the real 154-book shelf.
//
// `library-themes.ts` turns a title + blurb into theme ids, and that derivation
// is the only signal the "related books" block has for content. Nothing in the
// build complains when a matcher stops firing or starts swallowing the shelf —
// the block would simply print worse neighbours on 154 pages, silently. This
// file binds the distribution instead: the ceiling, the floor, and the exact
// document frequency of every theme, so an edit to an alternation turns a test
// red and the numbers get re-measured by hand (the same ratchet
// `tests/lib/talks-related.test.ts` uses for the programme).
import { describe, it, expect } from 'bun:test';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  LIBRARY_THEMES,
  LIBRARY_THEME_IDS,
  THEME_MAX_SHARE,
  THEME_MIN_DF,
  foldLibraryText,
  themeLabel,
  themesOf,
} from '../../src/lib/library-themes';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const CONTENT = join(ROOT, 'src', 'content');

interface Note {
  slug: string;
  title: string;
  author: string;
  section: string;
  order: number;
  status: string;
  blurb: string;
  themes: string[];
}

/** Frontmatter scalars plus the body — the body is what the matcher reads, so it
 *  is part of the fixture, not an afterthought. */
function shelf(dir: string): Note[] {
  const full = join(CONTENT, dir);
  if (!existsSync(full)) return [];
  return readdirSync(full)
    .filter((file) => /\.mdx?$/.test(file))
    .map((file) => {
      const raw = readFileSync(join(full, file), 'utf8');
      const block = /^---\r?\n([\s\S]*?)\r?\n---/.exec(raw);
      const fm = block?.[1] ?? '';
      const blurb = block ? raw.slice(block[0].length).trim() : '';
      const field = (key: string) => {
        const hit = new RegExp(`^${key}:[ \\t]*(.*)$`, 'm').exec(fm);
        const value = (hit?.[1] ?? '').trim();
        return value.startsWith('"') ? JSON.parse(value) : value;
      };
      const title = field('title');
      return {
        slug: file.replace(/\.mdx?$/, ''),
        title,
        author: field('author'),
        section: field('section'),
        order: Number(field('order') || 0),
        status: field('status'),
        blurb,
        themes: themesOf(title, blurb),
      };
    });
}

const RU = shelf('library').filter((note) => note.status === 'shelf');
const EN = shelf('library-en').filter((note) => note.status === 'shelf');

function documentFrequency(notes: Note[]): Map<string, number> {
  const df = new Map<string, number>();
  for (const note of notes) for (const theme of note.themes) df.set(theme, (df.get(theme) ?? 0) + 1);
  return df;
}

const DF = documentFrequency(RU);

describe('library themes — vocabulary', () => {
  it('declares a closed, unique set with both labels present', () => {
    expect(LIBRARY_THEMES.length).toBe(18);
    expect(new Set(LIBRARY_THEME_IDS).size).toBe(LIBRARY_THEMES.length);
    for (const theme of LIBRARY_THEMES) {
      expect(theme.label.length).toBeGreaterThan(0);
      expect(theme.labelEn.length).toBeGreaterThan(0);
      // A matcher that is not a regex would read as `true` for every book.
      expect(theme.match).toBeInstanceOf(RegExp);
    }
  });

  it('labels every declared id in both languages, and falls back to the id', () => {
    for (const theme of LIBRARY_THEMES) {
      expect(themeLabel(theme.id, 'ru')).toBe(theme.label);
      expect(themeLabel(theme.id, 'en')).toBe(theme.labelEn);
    }
    expect(themeLabel('no-such-theme', 'ru')).toBe('no-such-theme');
  });

  it('folds case, ё and long dashes before matching', () => {
    expect(foldLibraryText('СИСТЕМНОЕ  Мышление — ёмкость')).toBe('системное мышление - емкость');
    // The same book written with «ё» and without must land on the same themes.
    expect(themesOf('Ёмкость', '')).toEqual(themesOf('Емкость', ''));
  });
});

describe('library themes — distribution on the real shelf', () => {
  it('reads the whole catalogue', () => {
    expect(RU.length).toBe(154);
    expect(EN.length).toBe(154);
  });

  // Pinned, not derived: a lexicon edit is supposed to make this file red so the
  // distribution is re-read. A theme that quietly doubles is the failure mode of
  // the whole block — a theme on half the shelf relates everything to everything.
  it('keeps every theme inside its measured band', () => {
    expect(Object.fromEntries(LIBRARY_THEME_IDS.map((id) => [id, DF.get(id) ?? 0]))).toEqual({
      systems: 37,
      complexity: 9,
      'lean-agile': 9,
      product: 22,
      strategy: 17,
      management: 33,
      culture: 21,
      change: 23,
      learning: 23,
      thinking: 20,
      decision: 39,
      psychology: 43,
      influence: 13,
      communication: 7,
      teams: 38,
      execution: 24,
      philosophy: 14,
      evidence: 20,
    });
  });

  it('never lets one theme swallow the shelf', () => {
    for (const [theme, count] of DF) {
      expect(count / RU.length, `${theme} on ${count} of ${RU.length}`).toBeLessThanOrEqual(THEME_MAX_SHARE);
    }
    // The widest theme is the one the calibration pass had to split: `thinking`
    // started at 61 of 154 (40 %) before `decision` and `communication` were
    // carved out of it, which is the same failure as the `ai` tag on 52 of 91.
    expect(Math.max(...DF.values())).toBe(43);
  });

  it('has no matcher that fires on a single book', () => {
    for (const theme of LIBRARY_THEMES) {
      expect(DF.get(theme.id) ?? 0, `${theme.id} is a shelf of one`).toBeGreaterThanOrEqual(THEME_MIN_DF);
    }
  });

  it('leaves no book without a theme', () => {
    // An untagged book prints an empty "related" block — the one thing a note
    // page must not do. The eight blanks in the first draft were all
    // communication/consulting books, which is what `communication` was added for.
    const blank = RU.filter((note) => note.themes.length === 0).map((note) => note.slug);
    expect(blank).toEqual([]);
  });

  it('gives a book between one and six themes', () => {
    const sizes = RU.map((note) => note.themes.length);
    expect(Math.min(...sizes)).toBe(1);
    expect(Math.max(...sizes)).toBe(6);
  });

  it('finds the same subjects in the EN mirror', () => {
    // The translation is not word-for-word, so the sets are not identical; the
    // block itself is computed from the RU corpus (`lib/library.ts`), and this
    // only proves the lexicon is not Russian-only by accident.
    const agree = RU.map((note) => {
      const en = EN.find((other) => other.slug === note.slug)!;
      const union = new Set([...note.themes, ...en.themes]);
      const shared = note.themes.filter((theme) => en.themes.includes(theme));
      return union.size === 0 ? 1 : shared.length / union.size;
    });
    const mean = agree.reduce((sum, value) => sum + value, 0) / agree.length;
    expect(mean).toBeGreaterThan(0.5);
  });
});
