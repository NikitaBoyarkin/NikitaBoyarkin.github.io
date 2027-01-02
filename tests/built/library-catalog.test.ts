// /library/ renders the catalogue the collection describes — every book, every
// cover, every count — and each cover is a real link to a real page.
//
// Requires `bun run build` first (reads dist/).
//
// The source side (note invariants, pluralisation, matching) is bound in
// `tests/lib/library-catalog.test.ts`. This file binds the output: what a
// crawler and a no-JS reader actually receive.
import { describe, it, expect, beforeAll } from 'bun:test';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { CATALOG_STATUS } from '../../src/lib/library-catalog';

const ROOT = resolve(__dirname, '../..');
const DIST = resolve(ROOT, 'dist');
const CONTENT = resolve(ROOT, 'src', 'content');

const PAGES: Array<{
  label: string;
  path: string;
  dir: string;
  localeRoot: string;
  h1: string;
  firstSection: string;
  countLine: string;
}> = [
  {
    label: 'RU',
    path: '/library/index.html',
    dir: 'library',
    localeRoot: '',
    h1: 'Библиотека',
    firstSection: 'Базовые книги и методологии',
    countLine: '26 книг',
  },
  {
    label: 'EN',
    path: '/en/library/index.html',
    dir: 'library-en',
    localeRoot: '/en',
    h1: 'Library',
    firstSection: 'Foundations and methodologies',
    countLine: '26 books',
  },
];

/** Published catalogue notes: a `status: shelf` frontmatter is what the import
 *  writes, and what `/library/` renders as cards. Returned in shelf order, which
 *  is the order the pages page through — filesystem order is alphabetical and
 *  would make the boundary assertions meaningless. */
function catalogueNotes(dir: string): Array<{ slug: string; order: number }> {
  const full = join(CONTENT, dir);
  if (!existsSync(full)) return [];
  return readdirSync(full)
    .filter((f) => /\.mdx?$/.test(f))
    .flatMap((f) => {
      const raw = readFileSync(join(full, f), 'utf8');
      const block = /^---\r?\n([\s\S]*?)\r?\n---/.exec(raw);
      if (!block || !/^status:\s*"?shelf"?\s*$/m.test(block[1])) return [];
      const order = Number(/^order:\s*(\d+)/m.exec(block[1])?.[1] ?? 0);
      return [{ slug: f.replace(/\.mdx?$/, ''), order }];
    })
    .sort((a, b) => a.order - b.order);
}

const catalogueSlugs = (dir: string): string[] => catalogueNotes(dir).map((note) => note.slug);

/** Every published note on the index shelf: the 154 catalogue books plus the
 *  hand-authored methodology sources, which now share the one catalogue. */
function publishedSlugs(dir: string): string[] {
  const full = join(CONTENT, dir);
  if (!existsSync(full)) return [];
  return readdirSync(full)
    .filter((f) => /\.mdx?$/.test(f))
    .flatMap((f) => {
      const raw = readFileSync(join(full, f), 'utf8');
      const block = /^---\r?\n([\s\S]*?)\r?\n---/.exec(raw);
      if (!block || /^draft:\s*true\s*$/m.test(block[1])) return [];
      const order = Number(/^order:\s*(\d+)/m.exec(block[1])?.[1] ?? 0);
      return [{ slug: f.replace(/\.mdx?$/, ''), order }];
    })
    .sort((a, b) => a.order - b.order)
    .map((note) => note.slug);
}

function page(path: string): string {
  const file = resolve(DIST, `.${path}`);
  if (!existsSync(file)) {
    throw new Error(`dist${path} missing — run \`bun run build\` first`);
  }
  return readFileSync(file, 'utf8');
}

describe.each(PAGES)('library catalogue ($label)', ({ path, dir, localeRoot, h1, firstSection, countLine }) => {
  let html = '';
  let slugs: string[] = [];
  let catalogue: string[] = [];
  beforeAll(() => {
    html = page(path);
    slugs = publishedSlugs(dir);
    catalogue = catalogueSlugs(dir);
  });

  it('renders one button per published note — methodology sources included — server-side', () => {
    const buttons = html.match(/data-catalog-button/g) ?? [];
    expect(buttons.length).toBe(slugs.length);
    expect(buttons.length).toBe(156);
    expect(catalogue.length).toBe(154);
  });

  it('makes every button a link into this locale', () => {
    const hrefs = [...html.matchAll(/<a\b[^>]*class="catalog-button"[^>]*>/g)].map(
      (tag) => /href="([^"]*)"/.exec(tag[0])?.[1] ?? '',
    );
    expect(hrefs.length).toBe(slugs.length);
    for (const href of hrefs) {
      expect(href, `${path}: card without href`).not.toBe('');
      const withoutHash = href.split('#')[0].split('?')[0];
      const inLocale = withoutHash.startsWith(`${localeRoot}/`)
        ? withoutHash.slice(localeRoot.length + 1)
        : withoutHash.replace(/^\//, '');
      const target = resolve(DIST, localeRoot.replace(/^\//, ''), inLocale, 'index.html');
      expect(existsSync(target), `${path}: ${href} has no page`).toBe(true);
    }
  });

  it('names the shelf in the breadcrumb trail, not in the body', () => {
    expect(html).not.toMatch(/<h1[\s>]/);
    expect(html).toContain(`aria-current="page">${h1}</span>`);
  });

  it('groups the cards into the seven sections, with counted headings', () => {
    const groups = html.match(/data-catalog-group/g) ?? [];
    expect(groups.length).toBe(7);
    expect(html).toContain(firstSection);
    expect(html).toContain(countLine);
  });

  it('renders compact title buttons — no cover images, no card markup', () => {
    expect(html).not.toContain('images/library/');
    expect(html).not.toContain('catalog-card');
    expect(html).not.toContain('catalog-cover');
    const buttons = [...html.matchAll(/<a\b[^>]*class="catalog-button"[^>]*>/g)].map((m) => m[0]);
    expect(buttons.length).toBe(156);
    for (const tag of buttons) {
      expect(tag, tag).toMatch(/title="[^"]+ — [^"]+"/);
    }
    expect(html.match(/class="catalog-button-title"/g)?.length).toBe(156);
  });

  it('ships the section control in HTML — one select with every section and its count', () => {
    // The taxonomy is one native select, not a row of chips: the closed control
    // is the only place a section's size is visible before the reader scrolls,
    // so every option must carry its own number.
    const select = /<select[^>]*data-catalog-section[\s\S]*?<\/select>/.exec(html)?.[0];
    expect(select, 'no [data-catalog-section] select in the shelf page').toBeDefined();

    const options = [...select!.matchAll(/<option[^>]*value="([^"]+)"[^>]*>([^<]*)</g)];
    expect(options.length).toBe(8);
    expect(options[0][1]).toBe('all');
    expect(options[0][0]).toMatch(/\bselected\b/);
    expect(options.slice(1).filter((option) => /\bselected\b/.test(option[0])).length).toBe(0);

    for (const [, value, label] of options) {
      expect(label.trim(), `${value}: option without a count`).toMatch(/\(\d+\)$/);
    }
  });

  it('binds the control to a visible label', () => {
    // The control has no accessible name of its own, and a `visually-hidden`
    // label would leave a sighted reader with an unlabelled pill.
    expect(html).toMatch(/<label[^>]*for="catalog-section"[^>]*>[^<]+<\/label>/);
    expect(html).toMatch(/<select[^>]*id="catalog-section"/);
  });

  it('renders the search field as a labelled, typed input', () => {
    expect(html).toMatch(/<input[^>]*type="search"[^>]*data-catalog-search/);
    expect(html).toMatch(/class="visually-hidden"[^>]*>(Search the book shelf|Поиск по полке книг)</);
  });

  it('keeps the lightbox out — the card is the page now', () => {
    expect(html).not.toContain('data-catalog-dialog');
  });

  it('declares the shelf as a CollectionPage with every book in an ItemList', () => {
    expect(html).toContain('"@type":"CollectionPage"');
    const count = /"numberOfItems":(\d+)/.exec(html)?.[1];
    expect(Number(count)).toBe(slugs.length);
    const items = html.match(/"@type":"ListItem"/g) ?? [];
    expect(items.length).toBe(slugs.length);
  });
});

describe('book pages — every card lands on a page that renders the edition', () => {
  it('gives each catalogue book a page with its cover and its section', () => {
    const slugs = catalogueSlugs('library');
    // Sample rather than walk 154 pages: the card-href test above already
    // proves the other 152 resolve, and this checks what a page contains.
    for (const slug of [slugs[0], slugs[Math.floor(slugs.length / 2)], slugs[slugs.length - 1]]) {
      const html = page(`/library/${slug}/index.html`);
      expect(html).toContain('images/library/');
      expect(html).toMatch(/class="source-cover"/);
      expect(html).toMatch(/<h1[^>]*class="source-title"/);
      // The «← →» paging the index used to put in a modal is on the page now.
      expect(html).toMatch(/source-paging/);
      expect(html).toContain('"@type":"Book"');
    }
  });

  it('pages through the shelf: the ends lose one arrow, the middle keeps both', () => {
    const slugs = catalogueSlugs('library');
    // Match the anchor markup, not the class name: the page inlines every
    // scoped rule, so `source-paging-prev` also appears as CSS text.
    const prevMarkup = 'class="source-paging-link source-paging-prev"';
    const nextMarkup = 'class="source-paging-link source-paging-next"';

    const first = page(`/library/${slugs[0]}/index.html`);
    expect(first).toContain(nextMarkup);
    expect(first).not.toContain(prevMarkup);

    const last = page(`/library/${slugs[slugs.length - 1]}/index.html`);
    expect(last).toContain(prevMarkup);
    expect(last).not.toContain(nextMarkup);

    const middle = page(`/library/${slugs[Math.floor(slugs.length / 2)]}/index.html`);
    expect(middle).toContain(prevMarkup);
    expect(middle).toContain(nextMarkup);
  });

  it('keeps the methodology shelf out of the catalogue paging', () => {
    const methodology = page('/library/trustworthy-online-controlled-experiments/index.html');
    // No paging block at all — only the CSS rule name would match a bare
    // `source-paging`, which is exactly the false positive this avoids.
    expect(methodology).not.toContain('<nav class="source-paging"');
    // …and it still carries its own «Applied in» contract from the project side.
    expect(methodology).toContain('Библиотека');
  });
});

describe('library catalogue — the two locales describe the same shelf', () => {
  it('names the same number of books on both pages', () => {
    const ru = (page('/library/index.html').match(/data-catalog-button/g) ?? []).length;
    const en = (page('/en/library/index.html').match(/data-catalog-button/g) ?? []).length;
    expect(ru).toBe(en);
  });

  it('puts the methodology sources inside the same catalogue on both pages', () => {
    for (const { path } of PAGES) {
      const html = page(path);
      // No second shelf: one heading, one grid, one filter.
      expect(html, path).not.toContain('class="book-tile');
      expect(html, path).not.toContain('id="methodology-title"');
      expect(html.match(/data-catalog-group/g)?.length, path).toBe(7);
      // The two hand-authored sources lead the base group as the same buttons.
      const firstButton = /<a[^>]*class="catalog-button"[^>]*href="([^"]*)"/.exec(html)?.[1] ?? '';
      expect(firstButton, path).toContain('designing-machine-learning-systems');
    }
  });

  it('marks the catalogue with the status the shelf claims', () => {
    expect(CATALOG_STATUS).toBe('shelf');
  });
});
