// Built-output SEO invariants — the two fixes in this change fail *silently*
// when they regress, so they get a check here.
//
//   1. Sitemap `lastmod` is fabricated if every URL carries the build clock.
//      Asserted against frontmatter dates, read from source so the test does
//      not rot when a post is edited.
//   2. The search index drops a collection when one is left out of the fetch
//      (EN posts were missing from it).
//   3. The projects board carries no CollectionPage/ItemList JSON-LD, so the
//      catalog is invisible to rich results even though the detail pages
//      (Article + FAQPage) are annotated.
//   4. A `faq:` block that does not reach the page as FAQPage JSON-LD is dead
//      weight — the questions are written for rich results and AI citation, so
//      the frontmatter and the emitted graph are asserted to agree.
//
// Requires `bun run build` first (reads dist/).

import { describe, it, expect, beforeAll } from 'bun:test';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { parse as parseYaml } from 'yaml';

const ROOT = resolve(__dirname, '../..');
const DIST = resolve(ROOT, 'dist');

// pathname -> lastmod, or null when the sitemap carries none for that URL.
const lastmods = new Map<string, string | null>();
let searchIndex: Array<{ type: string; locale: string; href: string }> = [];

beforeAll(() => {
  if (!existsSync(resolve(DIST, 'sitemap-0.xml'))) {
    throw new Error('dist/ missing — run `bun run build` first');
  }
  const sitemap = readFileSync(resolve(DIST, 'sitemap-0.xml'), 'utf8');
  for (const block of sitemap.split('<url>').slice(1)) {
    const loc = /<loc>([^<]+)<\/loc>/.exec(block)?.[1];
    if (!loc) continue;
    lastmods.set(new URL(loc).pathname, /<lastmod>([^<]+)<\/lastmod>/.exec(block)?.[1] ?? null);
  }
  searchIndex = JSON.parse(readFileSync(resolve(DIST, 'search-index.json'), 'utf8'));
});

/** `updated ?? date` from a content file's frontmatter, as ISO. */
function frontmatterDate(file: string): string {
  const frontmatter = readFileSync(resolve(ROOT, file), 'utf8').split('---')[1] ?? '';
  const { date, updated } = parseYaml(frontmatter) ?? {};
  return new Date(updated ?? date).toISOString();
}

describe('built sitemap', () => {
  it('dates content URLs from frontmatter, not from the build clock', () => {
    const cases = [
      ['src/content/posts/cohort-retention-guide.md', '/posts/cohort-retention-guide/'],
      ['src/content/posts-en/cohort-triangles-retention.md', '/en/posts/cohort-triangles-retention/'],
    ];
    for (const [file, pathname] of cases) {
      const lastmod = lastmods.get(pathname);
      expect(lastmod).toBeTruthy();
      expect(new Date(lastmod as string).toISOString()).toBe(frontmatterDate(file));
    }
  });

  it('leaves URLs with no content date undated', () => {
    expect(lastmods.has('/writing/')).toBe(true);
    expect(lastmods.get('/writing/')).toBeNull();
  });

  it('emits only parseable lastmod values', () => {
    const dates = [...lastmods.values()].filter((v): v is string => v !== null);
    expect(dates.length).toBeGreaterThan(0);
    for (const value of dates) expect(Number.isNaN(Date.parse(value))).toBe(false);
  });
});

describe('built search index', () => {
  it('covers posts in both locales', () => {
    const posts = searchIndex.filter((entry) => entry.type === 'post');
    expect(posts.filter((entry) => entry.locale === 'ru').length).toBeGreaterThan(0);
    expect(posts.filter((entry) => entry.locale === 'en').length).toBeGreaterThan(0);
  });

  it('links every entry to a built page', () => {
    for (const entry of searchIndex) {
      const pathname = entry.href.endsWith('/') ? entry.href : `${entry.href}/`;
      expect(existsSync(resolve(DIST, `.${pathname}index.html`))).toBe(true);
    }
  });

  it('indexes every Volta sub-part and the topic hubs', () => {
    // Both were invisible to site search: the fetch list simply omitted the
    // collections, so the flagship case's 23 method pages and the topic hubs
    // could not be found from the search panel at all.
    const countIn = (dir: string) =>
      readdirSync(resolve(ROOT, 'src', 'content', dir)).filter((f) => f.endsWith('.md')).length;
    const parts = searchIndex.filter((entry) => entry.type === 'part');
    expect(parts.filter((entry) => entry.locale === 'ru').length).toBe(countIn('volta-parts'));
    expect(parts.filter((entry) => entry.locale === 'en').length).toBe(countIn('volta-parts-en'));
    expect(parts.some((entry) => entry.locale === 'en')).toBe(true);

    const topics = searchIndex.filter((entry) => entry.type === 'topic');
    expect(topics.length).toBeGreaterThan(0);
    expect(topics.every((entry) => entry.href.startsWith(`/${entry.locale === 'ru' ? '' : `${entry.locale}/`}topics/`))).toBe(true);
  });
});

describe('built head directives and feeds', () => {
  it('noindexes the 404 from <head>, where crawlers actually read it', () => {
    const html = readFileSync(resolve(DIST, '404.html'), 'utf8');
    const headEnd = html.indexOf('</head>');
    expect(html.slice(0, headEnd)).toContain('name="robots" content="noindex');
    expect(html.slice(headEnd)).not.toContain('name="robots"');
  });

  it('blocks nothing — the CV Disallow left with the PDF on 2026-10-24', () => {
    // Groups stay blank-line separated (RFC 9309) so each named crawler group
    // still parses as its own group.
    const txt = readFileSync(resolve(DIST, 'robots.txt'), 'utf8');
    const groups = txt.split(/\n\s*\n/).filter((g) => /^User-agent:/m.test(g));
    expect(groups.length).toBeGreaterThan(1);
    expect(txt).not.toContain('Disallow:');
  });

  it('dates a revised post by its edit, and never stamps the build clock', () => {
    const rss = readFileSync(resolve(DIST, 'rss.xml'), 'utf8');
    expect(rss).not.toContain('<lastBuildDate>');
    const cases = [
      ['src/content/posts/sql-window-functions.md', 'sql-window-functions'],
      ['src/content/posts/bayesian-ab-testing.md', 'bayesian-ab-testing'],
    ];
    for (const [file, slug] of cases) {
      const frontmatter = readFileSync(resolve(ROOT, file), 'utf8').split('---')[1] ?? '';
      const { date, updated } = parseYaml(frontmatter) ?? {};
      expect(updated).toBeTruthy();
      const item = new RegExp(`<item>(?:(?!</item>).)*${slug}.*?</item>`, 's').exec(rss)?.[0] ?? '';
      expect(item).toContain(`<pubDate>${new Date(updated).toUTCString()}</pubDate>`);
      expect(item).not.toContain(`<pubDate>${new Date(date).toUTCString()}</pubDate>`);
    }
  });
});

/** Every JSON-LD node embedded in a built page (a page emits several scripts). */
function jsonLdNodes(html: string): Record<string, unknown>[] {
  const matches = html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g);
  return [...matches].map((m) => JSON.parse(m[1]) as Record<string, unknown>);
}

describe('built projects index', () => {
  // Published cards, counted from source rather than pinned to a literal.
  // `test:built` reads whatever dist/ is on disk and never rebuilds it, so a
  // hardcoded count passes against a stale build and fails only in CI — which
  // is how 18 outlived the four cards that made it 22.
  const cardsIn = (dir: string) =>
    readdirSync(resolve(ROOT, 'src', 'content', dir)).filter((f) => f.endsWith('.md')).length;
  const cases: Array<[string, number]> = [
    ['projects', cardsIn('projects')],
    ['en/projects', cardsIn('projects-en')],
    ['fr/projects', cardsIn('projects-fr')],
  ];

  it('emits CollectionPage + ItemList for the catalog', () => {
    for (const [dir] of cases) {
      const html = readFileSync(resolve(DIST, dir, 'index.html'), 'utf8');
      const collection = jsonLdNodes(html).find((node) => node['@type'] === 'CollectionPage');
      expect(collection).toBeTruthy();
      const list = collection?.mainEntity as Record<string, unknown> | undefined;
      expect(list?.['@type']).toBe('ItemList');
    }
  });

  it('lists every project as a 1-based ListItem', () => {
    for (const [dir, count] of cases) {
      const html = readFileSync(resolve(DIST, dir, 'index.html'), 'utf8');
      const collection = jsonLdNodes(html).find((node) => node['@type'] === 'CollectionPage');
      const list = collection?.mainEntity as {
        numberOfItems: number;
        itemListElement: Array<Record<string, unknown>>;
      };
      expect(list.numberOfItems).toBe(count);
      expect(list.itemListElement.length).toBe(count);
      expect(list.itemListElement.map((item) => item.position)).toEqual(
        Array.from({ length: count }, (_, i) => i + 1),
      );
      for (const item of list.itemListElement) {
        expect(item['@type']).toBe('ListItem');
        expect(String(item.url)).toMatch(/^https:\/\/[^ ]+\/projects\//);
      }
    }
  });
});

/** `faq:` from a content file's frontmatter, as an array of Q/A pairs. */
function sourceFaq(file: string): Array<{ question: string; answer: string }> {
  const frontmatter = readFileSync(resolve(ROOT, file), 'utf8').split('---')[1] ?? '';
  const { faq } = parseYaml(frontmatter) ?? {};
  return Array.isArray(faq) ? faq : [];
}

describe('built project FAQ', () => {
  // The five cases that carry a `faq:` block, in both locales.
  const slugs = ['volta', 'sql', 'cohort', 'ab', 'churn'];

  it('emits a FAQPage whose Question count matches the frontmatter', () => {
    for (const slug of slugs) {
      for (const [dir, content] of [
        ['projects', `src/content/projects/${slug}.md`],
        ['en/projects', `src/content/projects-en/${slug}.md`],
        ['fr/projects', `src/content/projects-fr/${slug}.md`],
      ] as Array<[string, string]>) {
        const expected = sourceFaq(content);
        expect(expected.length).toBeGreaterThan(0);

        const html = readFileSync(resolve(DIST, dir, slug, 'index.html'), 'utf8');
        const faqPage = jsonLdNodes(html)
          .flatMap((node) => (Array.isArray(node['@graph']) ? (node['@graph'] as Record<string, unknown>[]) : [node]))
          .find((node) => node['@type'] === 'FAQPage');
        expect(faqPage).toBeTruthy();

        const questions = faqPage?.mainEntity as Array<Record<string, unknown>>;
        expect(questions.length).toBe(expected.length);
        for (const question of questions) {
          expect(question['@type']).toBe('Question');
          expect(expected.map((pair) => pair.question)).toContain(String(question.name));
        }
      }
    }
  });

  it('carries a faq in both locales for every slug that has one', () => {
    for (const slug of slugs) {
      const ru = sourceFaq(`src/content/projects/${slug}.md`).length;
      const en = sourceFaq(`src/content/projects-en/${slug}.md`).length;
      expect([slug, ru > 0, en > 0]).toEqual([slug, true, true]);
    }
  });
});

/** Per-entity share cards for LinkedIn/Telegram (checked on built HTML, not frontmatter).
 *
 * A project's frontmatter can declare `ogImage` while the template forgets to
 * pass it to <Base> — that is exactly how the 70 EN/FR project pages shipped a
 * generic section banner even though their Article JSON-LD named the right PNG.
 * The only place crawler and human agree is the emitted <head>.
 */
const SHARE_DIRS = [
  'projects',
  'en/projects',
  'fr/projects',
  'posts',
  'en/posts',
  'fr/posts',
  'projects/volta',
  'en/projects/volta',
  'fr/projects/volta',
] as const;

const VOLTA_BANNER = '/images/og/volta-neobank-case-study.png';

function builtPages(dir: string): string[] {
  const full = resolve(DIST, dir);
  if (!existsSync(full)) return [];
  return readdirSync(full, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && existsSync(resolve(full, entry.name, 'index.html')))
    .map((entry) => resolve(full, entry.name, 'index.html'));
}

function pngDimensions(file: string): [number, number] | null {
  if (!existsSync(file)) return null;
  const buf = readFileSync(file);
  if (buf.subarray(1, 4).toString() !== 'PNG') return null;
  return [buf.readUInt32BE(16), buf.readUInt32BE(20)];
}

describe('built social preview covers every project and article', () => {
  const dimensions = new Map<string, [number, number] | null>();

  it('emits a real, per-entity 1200x630 banner for every shareable URL', () => {
    let checked = 0;
    for (const dir of SHARE_DIRS) {
      const pages = builtPages(dir);
      expect(pages.length).toBeGreaterThan(0);
      for (const file of pages) {
        const html = readFileSync(file, 'utf8');
        const ogImage = /<meta property="og:image" content="([^"]+)"/.exec(html)?.[1];
        expect(ogImage, `${dir}: missing og:image`).toBeTruthy();
        const imageUrl = new URL(ogImage as string);
        expect(imageUrl.protocol).toBe('https:');
        expect(imageUrl.host).toBe('nikitaboyarkin.github.io');
        expect(imageUrl.searchParams.get('v'), `${dir}: cache-busting hash`).toMatch(/^[0-9a-f]{8}$/);
        expect(imageUrl.pathname, `${dir}: generic fallback on ${file}`).not.toMatch(
          /\/images\/og\/(section-|portfolio-banner-v2)/,
        );
        expect(/<meta name="twitter:image" content="([^"]+)"/.exec(html)?.[1]).toBe(ogImage);
        expect(html).toContain('<meta name="twitter:card" content="summary_large_image">');
        expect(html).toContain('<meta property="og:image:width" content="1200">');
        expect(html).toContain('<meta property="og:image:height" content="630">');

        if (!dimensions.has(imageUrl.pathname)) {
          dimensions.set(imageUrl.pathname, pngDimensions(resolve(ROOT, 'public', imageUrl.pathname.slice(1))));
        }
        expect(dimensions.get(imageUrl.pathname), `${dir}: ${imageUrl.pathname}`).toEqual([1200, 630]);
        checked++;
      }
    }
    expect(checked).toBeGreaterThan(200);
  });

  it('agrees with frontmatter on every project and with Volta on every part', () => {
    const projectDirs: Array<[string, string]> = [
      ['projects', 'projects'],
      ['en/projects', 'projects-en'],
      ['fr/projects', 'projects-fr'],
    ];
    for (const [dir, contentDir] of projectDirs) {
      for (const file of builtPages(dir)) {
        const slug = file.split('/').at(-2) as string;
        const frontmatter = readFileSync(resolve(ROOT, 'src', 'content', contentDir, `${slug}.md`), 'utf8').split('---')[1] ?? '';
        const { ogImage } = parseYaml(frontmatter) ?? {};
        expect(ogImage, `${dir}/${slug}: frontmatter ogImage`).toBeTruthy();
        const html = readFileSync(file, 'utf8');
        const pathname = new URL(/<meta property="og:image" content="([^"]+)"/.exec(html)?.[1] as string).pathname;
        expect(pathname, `${dir}/${slug}`).toBe(ogImage);
        // Article JSON-LD advertises the same URL the social crawler gets.
        const article = jsonLdNodes(html)
          .flatMap((node) => (Array.isArray(node['@graph']) ? (node['@graph'] as Record<string, unknown>[]) : [node]))
          .find((node) => node['@type'] === 'Article');
        expect(String(article?.image), `${dir}/${slug}: JSON-LD image`).toContain(pathname);
        expect(html).not.toContain('<meta property="og:image:alt" content="Nikita Boyarkin — Product / Data Analyst. Portfolio.">');
      }
    }
    for (const dir of ['projects/volta', 'en/projects/volta', 'fr/projects/volta']) {
      for (const file of builtPages(dir)) {
        const html = readFileSync(file, 'utf8');
        const pathname = new URL(/<meta property="og:image" content="([^"]+)"/.exec(html)?.[1] as string).pathname;
        expect(pathname, `${dir}: Volta case banner`).toBe(VOLTA_BANNER);
      }
    }
  });
});
