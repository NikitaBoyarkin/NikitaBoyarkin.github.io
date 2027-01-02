import { describe, it, expect } from 'bun:test';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  ARTICLE_SECTIONS,
  POST_CATEGORIES,
  articleSectionById,
  articleSectionEntries,
  articleSectionHref,
  sectionRouteParams,
} from '../../src/lib/article-sections';
import { withBase } from '../../src/lib/path';
import { ICON } from '../../src/lib/icons';

// «Статьи» hub ↔ the routes and the taxonomy it claims to describe.
//
// Why this file exists: the section picker (`ArticleSectionPicker`, in the
// toolbar of `/writing/` and of every section page), the section routes
// (`writing/section/<id>/`), the breadcrumbs on those routes and the eyebrow on
// a post page all read ONE registry. Before it they would have been four
// copies, and the failure mode is silent: a row that points at a route nobody
// builds, a count that disagrees with the page behind it, a category added to
// the schema that never appears in the picker.
//
// What fails when the claim stops being true:
//   - the post schema gains a category that `POST_CATEGORIES` never heard of;
//   - a section route disappears from one locale, or from the tree entirely;
//   - a writing page drops the picker, or grows a second section control beside
//     it (the two `<select>`s that retired in 2027-01);
//   - the picker stops being real links, so it dies with scripting off;
//   - `articleSectionEntries` starts printing a section with zero records.

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (rel: string) => readFileSync(join(ROOT, rel), 'utf8');

const PICKER = read('src/components/ArticleSectionPicker.astro');
const BREADCRUMBS = read('src/components/Breadcrumbs.astro');
const CONTENT_CONFIG = read('src/content.config.ts');

const INDEX_PAGES = [
  read('src/pages/writing/[...page].astro'),
  read('src/pages/en/writing/[...page].astro'),
  read('src/pages/fr/writing/[...page].astro'),
];

const SECTION_PAGES = [
  read('src/pages/writing/section/[section].astro'),
  read('src/pages/en/writing/section/[section].astro'),
  read('src/pages/fr/writing/section/[section].astro'),
];

const POST_PAGES = [
  read('src/pages/posts/[slug].astro'),
  read('src/pages/en/posts/[slug].astro'),
  read('src/pages/fr/posts/[slug].astro'),
];

describe('article section registry', () => {
  it('matches the post category enum in the content schema', () => {
    // The schema is the source of truth for what a post may be; the hub is the
    // surface. A new `category` value has to be added here too, or the section
    // exists in the data and nowhere a reader can reach it.
    const enumMatch = CONTENT_CONFIG.match(/category: z\.enum\(\[([^\]]+)\]\)/);
    expect(enumMatch, 'postSchema lost its category enum').not.toBeNull();
    const fromSchema: string[] = enumMatch![1]
      .split(',')
      .map((value) => value.trim().replace(/^['"]|['"]$/g, ''))
      .sort();
    expect([...POST_CATEGORIES].sort() as string[]).toEqual(fromSchema);
  });

  it('has one row per section, each with a real glyph and a backing', () => {
    const ids = ARTICLE_SECTIONS.map((section) => section.id);
    expect(new Set(ids).size).toBe(ids.length);
    const missingGlyph = ARTICLE_SECTIONS.filter((section) => !(section.icon in ICON)).map(
      (section) => `${section.id}: ${section.icon}`,
    );
    expect(missingGlyph, `sections naming an undefined icon:\n  ${missingGlyph.join('\n  ')}`).toEqual(
      [],
    );
    for (const section of ARTICLE_SECTIONS) {
      expect(['posts', 'library']).toContain(section.backing);
      for (const locale of ['ru', 'en', 'fr'] as const) {
        expect(section.label[locale].length).toBeGreaterThan(0);
        expect(section.description[locale].length).toBeGreaterThan(0);
      }
    }
  });

  it('addresses each section inside its own locale tree', () => {
    expect(articleSectionHref('ru', 'guide')).toBe(withBase('writing/section/guide/'));
    expect(articleSectionHref('en', 'guide')).toBe(withBase('en/writing/section/guide/'));
    expect(articleSectionHref('fr', 'note')).toBe(withBase('fr/writing/section/note/'));
    // `library` is its own catalogue, not a segment of the writing tree.
    expect(articleSectionHref('ru', 'library')).toBe(withBase('library/'));
    expect(articleSectionHref('en', 'library')).toBe(withBase('en/library/'));
    // Every posts-backed section has a route param; the shelf does not.
    expect(sectionRouteParams().map((params) => params.section)).toEqual([...POST_CATEGORIES]);
  });

  it('counts from the collections and drops what has no records', () => {
    const posts = [
      { data: { category: 'guide' } },
      { data: { category: 'guide' } },
      { data: { category: 'note' } },
    ];
    const rows = articleSectionEntries('ru', posts, 156);
    const counts = Object.fromEntries(rows.map((row) => [row.id, row.count]));
    expect(counts.guide).toBe(2);
    expect(counts.note).toBe(1);
    expect(counts.library).toBe(156);
    // A category with zero posts gets no button at all — a button promising an
    // empty page is worse than its absence.
    expect(counts).not.toHaveProperty('framework');
    expect(counts).not.toHaveProperty('decision-log');
    expect(rows.every((row) => row.count > 0)).toBe(true);
  });

  it('resolves a registry id and refuses an unknown one', () => {
    expect(articleSectionById('guide')?.backing).toBe('posts');
    expect(articleSectionById('library')?.backing).toBe('library');
    expect(articleSectionById('nope')).toBeUndefined();
  });
});

describe('article section routes', () => {
  it('builds one section route per posts-backed section, in every locale', () => {
    for (const rel of [
      'src/pages/writing/section/[section].astro',
      'src/pages/en/writing/section/[section].astro',
      'src/pages/fr/writing/section/[section].astro',
    ]) {
      expect(existsSync(join(ROOT, rel)), `${rel} is missing`).toBe(true);
    }
  });

  it('derives its paths from the registry, never from a hand-written list', () => {
    for (const page of SECTION_PAGES) {
      expect(page).toContain('sectionRouteParams()');
      expect(page).toContain('articleSectionById');
      // The subsection is a catalogue: same pills as the index, not cards.
      expect(page).toContain('<PostButton');
      expect(page).toContain('class="post-buttons');
    }
  });
});

describe('writing index — the section picker', () => {
  it('is the one section control, in the toolbar of every locale index', () => {
    for (const page of INDEX_PAGES) {
      expect(page).toContain("import ArticleSectionPicker from");
      expect(page).toContain('<ArticleSectionPicker');
      expect(page).toContain('sections={sections}');
      expect(page).toContain('total={allPosts.length}');
      // Slotted into the toolbar, so sections and search sit on one row.
      expect(page).toMatch(/<BlogFilter lang=[^>]*>\s*<ArticleSectionPicker/);
      expect(page).toContain('articleSectionEntries(');
    }
  });

  it('replaced the two selects instead of sitting beside them', () => {
    for (const page of INDEX_PAGES) {
      expect(page).not.toContain('data-category-select');
      expect(page).not.toContain('data-tag-select');
      expect(page).not.toContain('tags={tags}');
    }
    // The pill row that used to hold the same five sections is gone: one
    // section control, not two.
    expect(existsSync(join(ROOT, 'src/components/ArticleSections.astro'))).toBe(false);
  });

  it('renders its rows as real links with a count and a description', () => {
    // Every row is an `<a href>` into the registry's router — no JS popup, so
    // the menu works with scripting off and can be linked to.
    expect(PICKER).toContain('articleSectionHref(lang, section.id)');
    expect(PICKER).toContain('section-picker-row');
    expect(PICKER).toMatch(/<a[\s\S]*?data-section-row=/);
    expect(PICKER).not.toContain('<button');
    expect(PICKER).toContain('section-picker-row-desc');
    expect(PICKER).toContain('section-picker-row-count');
    // The "all posts" row leads back to the archive itself.
    expect(PICKER).toMatch(/const allHref = withBase/);
  });

  it('marks the reader’s current section as the active record', () => {
    expect(PICKER).toContain('aria-current=');
    expect(PICKER).toContain('is-current');
    for (const page of SECTION_PAGES) {
      expect(page).toContain('current={entry.id}');
      expect(page).toContain('<ArticleSectionPicker');
    }
  });

  it('borrows the toolbar pill rather than inventing a control shape', () => {
    expect(PICKER).toContain('class="tag-select section-picker-trigger"');
    expect(PICKER).toContain('<details');
    expect(PICKER).toContain('<summary');
  });
});

describe('breadcrumbs and post eyebrow follow the same registry', () => {
  it('names a section page with the registry label, not a humanized slug', () => {
    expect(BREADCRUMBS).toContain("from '../lib/article-sections'");
    expect(BREADCRUMBS).toMatch(/second === 'section' && third/);
    expect(BREADCRUMBS).toContain('articleSectionById(third)');
  });

  it('links the post eyebrow to its section and prints its place in it', () => {
    for (const page of POST_PAGES) {
      expect(page).toContain('articleSectionHref(');
      expect(page).toContain('sectionHref={sectionHref}');
      expect(page).toContain('sectionPosition={sectionPosition}');
      expect(page).toContain('sectionTotal={sectionTotal}');
    }
    const layout = read('src/layouts/Post.astro');
    expect(layout).toContain('eyebrowHref={sectionHref}');
    expect(layout).toMatch(/sectionPosition && sectionTotal/);
  });
});
