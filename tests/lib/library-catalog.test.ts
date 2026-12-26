// The shelf catalogue — the 154 imported pages, and the rules the index filters
// with.
//
// The catalogue is no longer a JSON file: each book is a `library` collection
// note (`status: shelf`, with a `section` and a `cover`), so the schema rejects a
// missing field at build time. What no schema can check is the arithmetic a
// reader sees — a section heading saying «24 книги» over 23 cards — or that a
// cover path points at a file that was never written. That is the gap this file
// closes.
//
// `tests/built/library-catalog.test.ts` binds the rendered output; this binds the
// source notes and the pure functions behind the index.
import { describe, it, expect } from 'bun:test';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  CATALOG_SECTIONS,
  CATALOG_STATUS,
  groupSections,
  isCatalogEntry,
  sectionCountLabel,
  sectionCounts,
  toCatalogBook,
  type CatalogBook,
} from '../../src/lib/library-catalog';
import { countLabel, pluralRu } from '../../src/lib/plural';
import { filterBooks, fold, matches } from '../../src/lib/catalog-filter';
import { LIBRARY_SECTION_IDS, SOURCE_STATUSES, type LibrarySectionId } from '../../src/lib/source';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const CONTENT = join(ROOT, 'src', 'content');
const LANGS = { ru: 'library', en: 'library-en' } as const;
type Lang = keyof typeof LANGS;

const read = (rel: string) => readFileSync(join(ROOT, rel), 'utf8');

interface Note {
  slug: string;
  title: string;
  author: string;
  kind: string;
  status: string;
  order: number;
  section: LibrarySectionId;
  cover: string;
  coverW: number;
  coverH: number;
}

/** The import writes JSON-quoted scalars (valid YAML), so a title containing
 *  `:` or `"` survives — parse them the same way. */
function frontmatterOf(dir: string, file: string): Record<string, string> {
  const raw = readFileSync(join(CONTENT, dir, file), 'utf8');
  const block = /^---\r?\n([\s\S]*?)\r?\n---/.exec(raw);
  if (!block) throw new Error(`${dir}/${file}: no frontmatter block`);
  const out: Record<string, string> = {};
  for (const line of block[1].split(/\r?\n/)) {
    const hit = /^([a-zA-Z][\w]*):[ \t]*(.*)$/.exec(line);
    if (!hit) continue;
    out[hit[1]] = hit[2].trim().startsWith('"') ? JSON.parse(hit[2].trim()) : hit[2].trim();
  }
  return out;
}

function filesIn(dir: string): string[] {
  const full = join(CONTENT, dir);
  return existsSync(full) ? readdirSync(full).filter((f) => /\.mdx?$/.test(f)) : [];
}

function notes(lang: Lang): Note[] {
  return filesIn(LANGS[lang])
    .map((file) => {
      const fm = frontmatterOf(LANGS[lang], file);
      return {
        slug: file.replace(/\.mdx?$/, ''),
        title: fm.title,
        author: fm.author,
        kind: fm.kind,
        status: fm.status,
        order: Number(fm.order ?? 0),
        section: fm.section as LibrarySectionId,
        cover: fm.cover,
        coverW: Number(fm.coverW ?? 0),
        coverH: Number(fm.coverH ?? 0),
      };
    })
    .sort((a, b) => a.order - b.order);
}

/** The catalogue half — the notes the import wrote. */
const catalogue = (lang: Lang): Note[] => notes(lang).filter((note) => note.status === CATALOG_STATUS);
const catalogueBooks = (lang: Lang): CatalogBook[] =>
  notes(lang)
    .filter((note) => note.status === CATALOG_STATUS)
    .map((note) => toCatalogBook({ id: `${note.slug}.mdx`, data: note }));

describe('catalogue notes — one page per book', () => {
  it('publishes every book in both locales', () => {
    expect(catalogue('ru').length).toBe(154);
    expect(catalogue('en').length).toBe(154);
  });

  it('gives every book a section from the closed set', () => {
    for (const lang of ['ru', 'en'] as const) {
      for (const note of catalogue(lang)) {
        expect([...LIBRARY_SECTION_IDS], `${lang}/${note.slug}`).toContain(note.section);
      }
    }
  });

  it('ranks the shelf without a tie — paging is order, and a tie is a shuffle', () => {
    for (const lang of ['ru', 'en'] as const) {
      const orders = catalogue(lang).map((note) => note.order);
      expect(new Set(orders).size, `${lang}: ${orders.length} catalogue notes`).toBe(orders.length);
      // …and it does not collide with the hand-authored sources above it.
      const all = notes(lang).map((note) => note.order);
      expect(new Set(all).size).toBe(all.length);
    }
  });

  it('carries the intrinsic size of every cover, so no card can reflow', () => {
    for (const lang of ['ru', 'en'] as const) {
      for (const note of catalogue(lang)) {
        expect(note.coverW, `${lang}/${note.slug}`).toBeGreaterThan(100);
        expect(note.coverH, `${lang}/${note.slug}`).toBeGreaterThan(100);
        expect(Math.abs(note.coverW / note.coverH - 2 / 3), `${lang}/${note.slug}`).toBeLessThan(0.05);
      }
    }
  });

  it('points every cover at a file that exists under public/', () => {
    for (const lang of ['ru', 'en'] as const) {
      for (const note of catalogue(lang)) {
        expect(note.cover.startsWith('images/library/'), `${lang}/${note.slug}`).toBe(true);
        expect(existsSync(join(ROOT, 'public', note.cover)), `${lang}/${note.slug}: ${note.cover}`).toBe(
          true,
        );
      }
    }
  });

  it('mirrors the same slugs in RU and EN', () => {
    const ru = catalogue('ru').map((note) => note.slug).sort();
    const en = catalogue('en').map((note) => note.slug).sort();
    expect(ru).toEqual(en);
  });
});

describe('catalogue status — the shelf claims nothing it cannot support', () => {
  it('uses a status from the one shared vocabulary', () => {
    expect([...SOURCE_STATUSES]).toContain(CATALOG_STATUS);
    expect(CATALOG_STATUS).toBe('shelf');
  });

  it('labels that status in both languages', () => {
    const lib = read('src/lib/library.ts');
    expect(lib).toMatch(/shelf: 'На полке'/);
    expect(lib).toMatch(/shelf: 'On the shelf'/);
  });

  it('separates a catalogue card from a source mid-authoring', () => {
    const full = {
      id: 'x.mdx',
      data: { title: 'T', author: 'A', mono: 'T', section: 'base' as const, cover: 'c.webp', coverW: 246, coverH: 360 },
    };
    expect(isCatalogEntry(full)).toBe(true);
    expect(isCatalogEntry({ id: 'x.mdx', data: { title: 'T', author: 'A' } })).toBe(false);
    expect(isCatalogEntry({ id: 'x.mdx', data: { title: 'T', author: 'A', section: 'base' } })).toBe(false);
  });

  it('turns a hand-authored source into the same card shape, with its monogram as the cover fallback', () => {
    // The methodology sources have no `section` and no cover art; the merged
    // index puts them at the top of the `base` group and prints their monogram
    // instead of a jacket, so the card type must not require either field.
    const book = toCatalogBook({
      id: 'trustworthy-online-controlled-experiments.mdx',
      data: { title: 'Trustworthy Online Controlled Experiments', author: 'Ron Kohavi', mono: 'K' },
    });
    expect(book.section).toBe('base');
    expect(book.cover).toBe('');
    expect(book.mono).toBe('K');
    expect(book.slug).toBe('trustworthy-online-controlled-experiments');
  });
});

describe('sections — names and counts come from the data, not a stored total', () => {
  it('declares the seven sections in the artifact order', () => {
    expect(CATALOG_SECTIONS.map((section) => section.id)).toEqual([...LIBRARY_SECTION_IDS]);
    expect(CATALOG_SECTIONS[0].title).toBe('Базовые книги и методологии');
  });

  it('counts a section from its own books', () => {
    const books = catalogueBooks('ru');
    const counts = sectionCounts(books);
    expect([...counts.values()].reduce((sum, n) => sum + n, 0)).toBe(books.length);
    expect(counts.get('base')).toBe(24);
    expect(counts.get('mind')).toBe(33);
  });
});

describe('plural — «книга / книги / книг»', () => {
  it('picks the form a Russian speaker expects', () => {
    const cases: Array<[number, ReturnType<typeof pluralRu>]> = [
      [1, 'книга'],
      [2, 'книги'],
      [4, 'книги'],
      [5, 'книг'],
      [11, 'книг'],
      [12, 'книг'],
      [14, 'книг'],
      [21, 'книга'],
      [22, 'книги'],
      [25, 'книг'],
      [101, 'книга'],
      [111, 'книг'],
      [154, 'книги'],
    ];
    for (const [n, form] of cases) {
      // The teens are the trap: 11–14 end in 1–4 and still take «книг».
      expect(pluralRu(n), String(n)).toBe(form);
    }
  });

  it('builds the count line the section headings print', () => {
    expect(countLabel(24, 'ru')).toBe('24 книги');
    expect(countLabel(21, 'ru')).toBe('21 книга');
    expect(countLabel(11, 'ru')).toBe('11 книг');
    expect(countLabel(1, 'en')).toBe('1 book');
    expect(countLabel(154, 'en')).toBe('154 books');
  });
});

describe('search — «Чёрный лебедь» is found by «черный»', () => {
  const blackSwan = { title: 'Черный лебедь', author: 'Нассим Николас Талеб', section: 'mind' };

  it('folds ё to е and case on both sides', () => {
    expect(fold('Чёрный ЛЕБЕДЬ')).toBe('черный лебедь');
    expect(matches(blackSwan, 'ЧЁРНЫЙ')).toBe(true);
    expect(matches(blackSwan, 'черный')).toBe(true);
    expect(matches(blackSwan, 'талеб')).toBe(true);
  });

  it('treats every whitespace-separated token as required, in any order', () => {
    expect(matches(blackSwan, 'лебедь талеб')).toBe(true);
    expect(matches(blackSwan, 'голдратт')).toBe(false);
    expect(matches(blackSwan, '   ')).toBe(true);
  });

  it('filters by section and query together', () => {
    const books = catalogueBooks('ru');
    const onlyMind = filterBooks(books, { section: 'mind', query: '' });
    expect(onlyMind.every((book) => book.section === 'mind')).toBe(true);
    expect(onlyMind.length).toBe(33);

    const none = filterBooks(books, { section: 'mind', query: 'голдратт' });
    expect(none.some((book) => fold(book.title).includes('голдратт'))).toBe(false);
  });
});

describe('grouping — sections keep the artifact order and drop when empty', () => {
  const books = catalogueBooks('ru');

  it('renders all seven groups in declared order by default', () => {
    const groups = groupSections(books, 'ru');
    expect(groups.map((group) => group.section.id)).toEqual([...LIBRARY_SECTION_IDS]);
    expect(groups.reduce((sum, group) => sum + group.books.length, 0)).toBe(books.length);
  });

  it('narrows to one section, and to none when the query matches nothing', () => {
    expect(groupSections(books, 'ru', { section: 'meta', query: '' }).length).toBe(1);
    expect(groupSections(books, 'ru', { section: 'all', query: 'zzzzz' })).toEqual([]);
    // An unknown hash is a reader's typo, not a crash.
    expect(groupSections(books, 'ru', { section: 'nope', query: '' })).toEqual([]);
  });

  it('translates section names for the EN page and keeps the edition titles', () => {
    const ru = groupSections(books, 'ru')[0];
    const en = groupSections(catalogueBooks('en'), 'en')[0];
    expect(ru.title).toBe('Базовые книги и методологии');
    expect(en.title).toBe('Foundations and methodologies');
    expect(ru.books[0].title).toBe(en.books[0].title);
  });

  it('prints the count line from the filtered rows, not the section total', () => {
    const group = groupSections(books, 'ru', { section: 'culture', query: 'Coyle' })[0];
    expect(sectionCountLabel(group, 'ru')).toBe(countLabel(group.books.length, 'ru'));
  });
});

describe('catalogue wiring — the page cannot quietly drop a mechanism', () => {
  const component = read('src/components/LibraryCatalog.astro');

  it('links every card to its own book page', () => {
    expect(component).toContain('sourceHref(lang, book.slug)');
    expect(component).toContain('<a');
    expect(component).not.toContain('<dialog');
  });

  it('renders no cover images — every book is a compact title button', () => {
    expect(component).not.toContain('withBase(book.cover)');
    expect(component).not.toContain('<img');
    expect(component).toContain('class="catalog-button"');
    expect(component).toContain('catalog-button-title');
    expect(component).toContain('title={`${book.title} — ${book.author}`}');
  });

  it('server-renders the sections, the buttons and the counts', () => {
    expect(component).toContain('groupSections(books, lang)');
    expect(component).toContain('data-catalog-group');
    expect(component).toContain('data-catalog-button');
    expect(component).toContain('data-catalog-count');
  });

  it('keeps the section state on the control and the live region', () => {
    // The selected section *is* the select's value — there is no parallel
    // `aria-pressed` bookkeeping to drift from what the reader sees.
    expect(component).toContain('data-catalog-section');
    expect(component).toContain("addEventListener('change'");
    expect(component).toContain('role="status"');
  });

  it('never lets an author `display:` beat the hidden attribute', () => {
    // The repo has met this cascade trap twice (`.project-more-panel[hidden]`,
    // `.glossary-alpha[hidden]`); the filter hides rows with `hidden`. The rules
    // live in the component's stylesheet since the markup crossed the file
    // budget — the component imports it, and the rules must be there.
    const css = read('src/styles/library-catalog.css');
    expect(css).toContain('.catalog-item[hidden]');
    expect(css).toContain('.catalog-group[hidden]');
    expect(component).toContain("import '../styles/library-catalog.css'");
  });

  it('mounts on both locales of /library/', () => {
    expect(read('src/pages/library.astro')).toContain('<LibraryCatalog');
    expect(read('src/pages/en/library.astro')).toContain('<LibraryCatalog');
  });

  it('takes its books from the collection loader, never from the network', () => {
    expect(component).not.toMatch(/fetch\(/);
    expect(read('src/pages/library.astro')).toContain('loadAllBooks(');
  });

  it('styles the library buttons with the shared 44px pill recipe', () => {
    const css = read('src/styles/library-catalog.css');
    expect(css).toContain('.catalog-button {');
    expect(css).toContain('block-size: 2.75rem');
    expect(css).toContain('border-radius: var(--radius-full)');
    expect(css).toContain('flex-wrap: wrap');
    expect(css).toContain('prefers-reduced-motion: reduce');
    expect(css).not.toContain('.catalog-card');
    expect(css).not.toContain('.catalog-cover');
  });

  it('keeps the search + sections bar static — not pinned under the sticky header', () => {
    const css = read('src/styles/library-catalog.css');
    expect(css).not.toContain('position: sticky');
    expect(css).toContain('.catalog-bar {');
  });
});
