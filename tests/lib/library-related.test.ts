// Invariants for the Zettelkasten links between shelf books, run against the real
// 154-book catalogue. The contract is the programme board's (`tests/lib/
// talks-related.test.ts`), with one deliberate difference: the section bucket is
// a positional gap-filler, so symmetry is claimed — and held — only for the two
// buckets that assert a relation.
import { describe, it, expect } from 'bun:test';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  MIN_SHARED_THEMES,
  RARE_THEME_SHARE,
  RELATED_K,
  RELATED_MIN,
  relatedBooks,
  sameWork,
  themeIdf,
  type LibraryBookLike,
  type RelatedBundle,
  type RelatedBook,
} from '../../src/lib/library-related';
import { themesOf } from '../../src/lib/library-themes';
import type { LibrarySectionId } from '../../src/lib/source';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const CONTENT = join(ROOT, 'src', 'content');

interface Row extends LibraryBookLike {
  themes: string[];
}

function shelf(dir: string): Row[] {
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
        section: field('section') as LibrarySectionId,
        order: Number(field('order') || 0),
        blurb,
        status: field('status'),
        themes: themesOf(title, blurb),
      };
    })
    .filter((note) => note.status === 'shelf')
    .map(({ status: _status, ...row }) => row as Row);
}

const BOOKS = shelf('library');
const EN_SLUGS = new Set(shelf('library-en').map((book) => book.slug));
const RELATED = relatedBooks(BOOKS);
const bySlug = new Map(BOOKS.map((book) => [book.slug, book]));
const DF = new Map<string, number>();
for (const book of BOOKS) for (const theme of book.themes) DF.set(theme, (DF.get(theme) ?? 0) + 1);

const all = (bundle: RelatedBundle): RelatedBook[] => [...bundle.author, ...bundle.theme, ...bundle.section];

/** Every undirected pair in the two buckets that assert a relation. */
function relationPairs(): Set<string> {
  const pairs = new Set<string>();
  for (const [slug, bundle] of RELATED) {
    for (const rel of [...bundle.author, ...bundle.theme]) {
      pairs.add([slug, rel.slug].sort((a, b) => a.localeCompare(b)).join('|'));
    }
  }
  return pairs;
}

describe('library related — shape', () => {
  it('covers every book and links only to shelf books', () => {
    expect(RELATED.size).toBe(BOOKS.length);
    for (const book of BOOKS) expect(RELATED.has(book.slug)).toBe(true);
    for (const [slug, bundle] of RELATED) {
      for (const rel of all(bundle)) {
        expect(bySlug.has(rel.slug), `${slug} → ${rel.slug}`).toBe(true);
        expect(rel.slug).not.toBe(slug);
        expect(Number.isFinite(rel.score)).toBe(true);
      }
    }
  });

  it('never prints one relation twice under two buckets', () => {
    for (const [slug, bundle] of RELATED) {
      const slugs = all(bundle).map((rel) => rel.slug);
      expect(new Set(slugs).size, `${slug} repeats a neighbour`).toBe(slugs.length);
      for (const list of [bundle.author, bundle.theme, bundle.section]) {
        expect(new Set(list.map((rel) => rel.slug)).size).toBe(list.length);
      }
    }
  });

  it('ranks each bucket, so the order never depends on insertion', () => {
    for (const bundle of RELATED.values()) {
      for (const list of [bundle.theme, bundle.section]) {
        for (let i = 1; i < list.length; i++) {
          expect(list[i - 1].score).toBeGreaterThanOrEqual(list[i].score);
        }
      }
    }
  });

  it('is deterministic', () => {
    const again = relatedBooks(BOOKS);
    expect(JSON.stringify([...again])).toBe(JSON.stringify([...RELATED]));
  });
});

// A one-way "see also" is a recommendation; a two-way link is a backlink. The
// section bucket is excluded on purpose and says so on the page («рядом на
// полке»): it is a positional fact, not a similarity claim.
describe('library related — symmetry', () => {
  it('links both ways inside the author and theme buckets', () => {
    const forward = new Set<string>();
    for (const [slug, bundle] of RELATED) {
      for (const rel of [...bundle.author, ...bundle.theme]) forward.add(`${slug}|${rel.slug}`);
    }
    for (const key of forward) {
      const [a, b] = key.split('|');
      expect(forward.has(`${b}|${a}`), `${a} → ${b} has no backlink`).toBe(true);
    }
  });

  it('keeps the same score in both directions', () => {
    for (const [slug, bundle] of RELATED) {
      for (const rel of [...bundle.author, ...bundle.theme]) {
        const back = all(RELATED.get(rel.slug)!).find((other) => other.slug === slug);
        expect(back, `${rel.slug} does not link back to ${slug}`).toBeDefined();
        expect(back!.score).toBe(rel.score);
      }
    }
  });
});

// Every pair must be explainable in words, otherwise the board prints a
// recommendation dressed as a relation.
describe('library related — reasons', () => {
  it('gives every theme pair two shared themes, or one that is rare', () => {
    for (const [slug, bundle] of RELATED) {
      for (const rel of bundle.theme) {
        expect(rel.sharedThemes.length).toBeGreaterThan(0);
        const rarest = Math.min(...rel.sharedThemes.map((theme) => (DF.get(theme) ?? 0) / BOOKS.length));
        const qualifies = rel.sharedThemes.length >= MIN_SHARED_THEMES || rarest <= RARE_THEME_SHARE;
        expect(qualifies, `${slug} ~ ${rel.slug}: ${rel.sharedThemes.join(', ')}`).toBe(true);
      }
    }
  });

  it('only ever names themes both books actually have', () => {
    for (const [slug, bundle] of RELATED) {
      const own = new Set(bySlug.get(slug)!.themes);
      for (const rel of bundle.theme) {
        const theirs = bySlug.get(rel.slug)!.themes;
        for (const theme of rel.sharedThemes) {
          expect(own.has(theme)).toBe(true);
          expect(theirs).toContain(theme);
        }
      }
    }
  });

  it('orders shared themes rarest first', () => {
    const idf = themeIdf(BOOKS);
    for (const bundle of RELATED.values()) {
      for (const rel of bundle.theme) {
        const weights = rel.sharedThemes.map((theme) => idf.get(theme) ?? 0);
        for (let i = 1; i < weights.length; i++) {
          expect(weights[i - 1]).toBeGreaterThanOrEqual(weights[i]);
        }
      }
    }
  });

  it('puts an author pair in the author bucket and nowhere else', () => {
    // The regression this guards: an author's own books outscoring everything in
    // the theme bucket and shoving the content signal out of the block.
    for (const [slug, bundle] of RELATED) {
      const book = bySlug.get(slug)!;
      const expected = BOOKS.filter(
        (other) => other.slug !== slug && other.author === book.author && !sameWork(book, other),
      )
        .map((other) => other.slug)
        .sort();
      expect(bundle.author.map((rel) => rel.slug).sort()).toEqual(expected);
      for (const rel of bundle.theme) expect(rel.sameAuthor).toBe(false);
    }
  });

  it('only fills from the section when the block is below the floor', () => {
    for (const [slug, bundle] of RELATED) {
      const book = bySlug.get(slug)!;
      if (bundle.section.length > 0) {
        expect(bundle.author.length + bundle.theme.length).toBeLessThan(RELATED_MIN);
        for (const rel of bundle.section) {
          expect(bySlug.get(rel.slug)!.section).toBe(book.section);
          expect(rel.sharedThemes).toEqual([]);
          expect(rel.sameSection).toBe(true);
        }
      }
    }
  });

  it('does not present a second edition of the same work as a related book', () => {
    // The shelf carries «The Heart of Enterprise» and its «(другое издание)».
    // Listing one under the other reads as a bug, so `sameWork` drops the pair
    // from both buckets — it is one work, listed twice.
    const bundle = RELATED.get('the-heart-of-enterprise')!;
    expect(all(bundle).some((rel) => rel.slug === 'the-heart-of-enterprise-drugoe-izdanie')).toBe(false);
    expect(sameWork(bySlug.get('the-heart-of-enterprise')!, bySlug.get('the-heart-of-enterprise-drugoe-izdanie')!)).toBe(true);
    expect(sameWork(bySlug.get('the-heart-of-enterprise')!, bySlug.get('the-fifth-discipline')!)).toBe(false);
  });

  it('has no hub that swallows the shelf', () => {
    // 154 books, 357 pairs in all. The most-linked book may be a genuine hub —
    // «Think Again» at 12 — but not a third of the shelf, which is what a hairlass
    // looks like on this board.
    const inbound = new Map<string, number>();
    for (const bundle of RELATED.values()) {
      for (const rel of all(bundle)) inbound.set(rel.slug, (inbound.get(rel.slug) ?? 0) + 1);
    }
    expect(Math.max(...inbound.values())).toBeLessThan(BOOKS.length / 4);
  });
});

describe('library related — coverage', () => {
  it('leaves nobody without a link', () => {
    const orphans = [...RELATED].filter(([, bundle]) => all(bundle).length === 0).map(([slug]) => slug);
    expect(orphans).toEqual([]);
    for (const [slug, bundle] of RELATED) {
      expect(all(bundle).length, `${slug} is below the floor`).toBeGreaterThanOrEqual(RELATED_MIN);
    }
  });

  it('stays inside the measured size of the shelf', () => {
    // Pinned like the programme's 103 edges: a lexicon or content change that
    // re-wires the shelf is supposed to make this file red.
    expect(BOOKS.length).toBe(154);
    const author = [...RELATED.values()].reduce((sum, bundle) => sum + bundle.author.length, 0);
    const theme = [...RELATED.values()].reduce((sum, bundle) => sum + bundle.theme.length, 0);
    const section = [...RELATED.values()].reduce((sum, bundle) => sum + bundle.section.length, 0);
    expect({ author, theme, section }).toEqual({ author: 100, theme: 614, section: 36 });

    const sizes = [...RELATED.values()].map((bundle) => all(bundle).length).sort((a, b) => a - b);
    expect(Math.min(...sizes)).toBe(3);
    expect(Math.max(...sizes)).toBe(11);
    expect(sizes[Math.floor(sizes.length / 2)]).toBe(5);
    expect(relationPairs().size).toBe(357);
  });

  it('reaches across sections — it is not a re-listing of the section', () => {
    let cross = 0;
    let total = 0;
    for (const [slug, bundle] of RELATED) {
      const section = bySlug.get(slug)!.section;
      for (const rel of bundle.theme) {
        total++;
        if (bySlug.get(rel.slug)!.section !== section) cross++;
      }
    }
    expect(total).toBe(614);
    expect(cross / total).toBeGreaterThan(0.5);
  });

  it('names only books the EN shelf also has', () => {
    // The block on `/en/library/<slug>/` is the RU relation with EN titles. A
    // slug missing from the mirror would silently shrink the English board.
    for (const bundle of RELATED.values()) {
      for (const rel of all(bundle)) expect(EN_SLUGS.has(rel.slug)).toBe(true);
    }
  });
});

describe('library related — k parameter', () => {
  it('narrows the shelf when asked for fewer neighbours', () => {
    const two = relatedBooks(BOOKS, 2);
    const pairs = (map: Map<string, RelatedBundle>) =>
      new Set([...map].flatMap(([slug, b]) => b.theme.map((r) => [slug, r.slug].sort().join('|')))).size;
    expect(pairs(two)).toBeLessThan(pairs(RELATED));
    expect(RELATED_K).toBe(3);
  });
});
