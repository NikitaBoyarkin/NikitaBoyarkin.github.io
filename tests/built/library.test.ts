// /library/ renders the shelf the collection describes — and every tile stays
// inside its own locale.
//
// The shelf is data now: `src/content/library/*.md` (EN mirror `library-en`) is
// read by ReadingBlock at build time. Nothing in the build complains when a tile
// points at the wrong page — the link simply lands somewhere else, silently.
// `tests/lib/library.test.ts` binds the source side; this binds the output.
//
// Requires `bun run build` first (reads dist/).

import { describe, it, expect, beforeAll } from 'bun:test';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { resolve, join } from 'node:path';

const ROOT = resolve(__dirname, '../..');
const DIST = resolve(ROOT, 'dist');
const CONTENT = resolve(ROOT, 'src', 'content');

const PAGES = [
  { label: 'RU library', path: '/library/index.html', dir: 'library', localeRoot: '' },
  { label: 'EN library', path: '/en/library/index.html', dir: 'library-en', localeRoot: '/en' },
];

/** Frontmatter scalars only — enough to list published books and their routes. */
function publishedSlugs(dir: string): string[] {
  const full = join(CONTENT, dir);
  if (!existsSync(full)) return [];
  return readdirSync(full)
    .filter((f) => /\.mdx?$/.test(f))
    .filter((f) => {
      const raw = readFileSync(join(full, f), 'utf8');
      const block = /^---\r?\n([\s\S]*?)\r?\n---/.exec(raw);
      const draft = block && /^draft:\s*true\s*$/m.test(block[1]);
      return !draft;
    })
    .map((f) => f.replace(/\.mdx?$/, ''));
}

function publishedCount(dir: string): number {
  return publishedSlugs(dir).length;
}

function page(path: string): string {
  const file = resolve(DIST, `.${path}`);
  if (!existsSync(file)) {
    throw new Error(`dist${path} missing — run \`bun run build\` first`);
  }
  return readFileSync(file, 'utf8');
}

/** hrefs of every shelf tile, in document order. */
function tileHrefs(html: string): string[] {
  return [...html.matchAll(/<a\b[^>]*class="book-tile"[^>]*>/g)].map(
    (tag) => /href="([^"]*)"/.exec(tag[0])?.[1] ?? '',
  );
}

/** hrefs of every catalogue card. The index has two renderers since the import:
 *  the methodology shelf is `ReadingBlock` tiles, the 154 imported books are
 *  `LibraryCatalog` cards — and both are links to the same kind of page. */
function cardHrefs(html: string): string[] {
  return [...html.matchAll(/<a\b[^>]*class="catalog-card"[^>]*>/g)].map(
    (tag) => /href="([^"]*)"/.exec(tag[0])?.[1] ?? '',
  );
}

describe.each(PAGES)('library page contract ($label)', ({ path, dir, localeRoot }) => {
  let html = '';
  let hrefs: string[] = [];

  beforeAll(() => {
    html = page(path);
    hrefs = tileHrefs(html);
  });

  it('indexes every published note — a tile for the shelf, a card for the catalogue', () => {
    // Every note is reachable from the index exactly once; which renderer it
    // gets is decided by `status` (shelf notes are the imported catalogue).
    const cards = cardHrefs(html);
    expect(hrefs.length + cards.length).toBe(publishedCount(dir));
  });

  it('emits every tile and card with a real destination', () => {
    for (const href of [...hrefs, ...cardHrefs(html)]) {
      expect(href, `${path}: entry without href`).not.toBe('');
    }
  });

  it('never sends a reader into the other locale', () => {
    // The rule that catches a wrong `href`: strip this page's own locale prefix
    // and the page behind the link must exist in dist under that same prefix.
    // An EN tile carrying the bare `now/` resolves to dist/en/now/ — absent —
    // and the reader lands on the Russian page instead.
    for (const href of [...hrefs, ...cardHrefs(html)]) {
      const withoutHash = href.split('#')[0].split('?')[0];
      const inLocale = withoutHash.startsWith(`${localeRoot}/`)
        ? withoutHash.slice(localeRoot.length + 1)
        : withoutHash.replace(/^\//, '');
      const target = resolve(DIST, localeRoot.replace(/^\//, ''), inLocale, 'index.html');
      expect(existsSync(target), `${path}: ${href} resolves outside ${localeRoot || '/'}`).toBe(
        true,
      );
    }
  });

  it('leads with the shelf heading', () => {
    // Scoped styles put `data-astro-cid-*` on the element, so match the text
    // between the tags rather than the bare `<h1>text</h1>` form.
    const Heading = localeRoot ? 'Library' : 'Библиотека';
    expect(html).toMatch(new RegExp(`<h1[^>]*>${Heading}</h1>`));
  });

  it('keeps every «Applied in» link inside this locale', () => {
    // The block renders only when a project lists this note in `sources:`
    // (projectSchema). No project does today, so the body is a no-op now — and
    // the moment the owner wires one, a project href built for the other locale
    // turns this red instead of silently sending the reader across the tree.
    // The source half (a slug that names no note) is bound in tests/lib/library.test.ts.
    for (const slug of publishedSlugs(dir)) {
      const file = resolve(DIST, localeRoot.replace(/^\//, ''), 'library', slug, 'index.html');
      if (!existsSync(file)) continue;
      const sourceHtml = readFileSync(file, 'utf8');
      const section = /<section[^>]*class="source-applied"[\s\S]*?<\/section>/.exec(sourceHtml)?.[0];
      if (!section) continue;

      const links = [...section.matchAll(/href="([^"]*)"/g)].map((m) => m[1]);
      expect(links.length, `${slug}: «Applied in» rendered with no link`).toBeGreaterThan(0);
      for (const href of links) {
        const withoutHash = href.split('#')[0].split('?')[0];
        const inLocale = withoutHash.startsWith(`${localeRoot}/`)
          ? withoutHash.slice(localeRoot.length + 1)
          : withoutHash.replace(/^\//, '');
        const target = resolve(DIST, localeRoot.replace(/^\//, ''), inLocale, 'index.html');
        expect(existsSync(target), `${slug}: ${href} resolves outside ${localeRoot || '/'}`).toBe(true);
      }
    }
  });
});

// The Zettelkasten block on a book's own page. `tests/lib/library-related.test.ts`
// binds the relation itself; this binds what a crawler and a reader actually get:
// the block is rendered, it is not empty, and none of its links crosses into the
// other locale. The block is the only way out of a book other than «← →», so a
// page that silently lost it would still look fine in the build log.
describe.each(PAGES)('book page «related» block ($label)', ({ dir, localeRoot }) => {
  const labels = localeRoot ? ['Related books'] : ['Связанные книги'];

  /** The block is for the catalogue (`status: shelf`) only: a methodology note
   *  has no section and no cover, so it is not one of the 154 and the relation
   *  engine never sees it. */
  const catalogue = publishedSlugs(dir).filter((slug) => {
    const file = readdirSync(join(CONTENT, dir)).find((name) => name.replace(/\.mdx?$/, '') === slug);
    if (!file) return false;
    const block = /^---\r?\n([\s\S]*?)\r?\n---/.exec(readFileSync(join(CONTENT, dir, file), 'utf8'));
    return Boolean(block && /^status:\s*"?shelf"?\s*$/m.test(block[1]));
  });

  it('renders a non-empty block on every book page, inside this locale', () => {
    let checked = 0;
    for (const slug of catalogue) {
      const file = resolve(DIST, localeRoot.replace(/^\//, ''), 'library', slug, 'index.html');
      if (!existsSync(file)) continue;
      const html = readFileSync(file, 'utf8');
      checked++;

      const block = labels
        .map((label) => {
          const match = new RegExp(`<section[^>]*aria-label="${label}"[^>]*>([\\s\\S]*?)</section>`).exec(html);
          return match?.[1] ?? null;
        })
        .find(Boolean);
      expect(block, `${slug}: no «related» block`).toBeTruthy();

      const links = [...block!.matchAll(/class="related-board-title"[^>]*href="([^"]*)"/g)].map((m) => m[1]);
      const altLinks = [...block!.matchAll(/href="([^"]*)"[^>]*class="related-board-title"/g)].map((m) => m[1]);
      const hrefs = links.length > 0 ? links : altLinks;
      expect(hrefs.length, `${slug}: block rendered with fewer than 3 links`).toBeGreaterThanOrEqual(3);

      for (const href of hrefs) {
        const withoutHash = href.split('#')[0].split('?')[0];
        expect(withoutHash.startsWith(localeRoot || '/library/'), `${slug}: ${href} leaves ${localeRoot || '/'}`).toBe(true);
        const inLocale = withoutHash.replace(/^\//, '');
        const target = resolve(DIST, inLocale, 'index.html');
        expect(existsSync(target), `${slug}: ${href} resolves to a missing page`).toBe(true);
      }
    }
    expect(checked).toBeGreaterThan(0);
  });
});
