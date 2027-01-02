// Article reading layout, against the REAL built HTML (dist/).
//
// A post used to be a tabbed dashboard: `src/lib/post-sections-hast.ts` cut the
// body into one hidden panel per H2 and `Post.astro` wrapped them in
// `SectionTabs`. That is gone. An article is now one continuous scroll, and its
// only in-page index is the TOC — the fixed rail and the in-flow block both
// start collapsed, so the first paint is the prose.
//
// Every failure mode here is silent — the page still builds, the headings are
// still in the DOM, but the reading experience is not the one promised:
//
//   1. a tab widget sneaks back into the article body, hiding all but one
//      section behind a control;
//   2. the panel cutter survives in the pipeline, leaving `[role="tabpanel"]`
//      wrappers with no tabs to open them;
//   3. a heading or the lead is dropped from the body;
//   4. the TOC stops starting collapsed, putting a second index over the text.
//
// The counts are bound on both sides — source markdown H2s and built headings —
// so a heading added to an article without reaching the page turns this red.
//
// Requires `bun run build` first (reads dist/).

import { describe, it, expect } from 'bun:test';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const ROOT = resolve(__dirname, '../..');
const DIST = resolve(ROOT, 'dist');

const PAGES = [
  { label: 'RU post', file: 'posts/bayesian-ab-testing/index.html', source: 'src/content/posts/bayesian-ab-testing.md' },
  {
    label: 'EN post',
    file: 'en/posts/ab-calibration-simulation/index.html',
    source: 'src/content/posts-en/ab-calibration-simulation.md',
  },
];

/** Markdown body: frontmatter is fenced by `---`, so everything after the
 *  second fence is authored prose. */
function sourceBody(source: string): string {
  return readFileSync(resolve(ROOT, source), 'utf8').split(/^---$/m).slice(2).join('---');
}

function sourceH2s(body: string): string[] {
  return [...body.matchAll(/^## (.+)$/gm)].map((m) => m[1].trim());
}

/** Only the article body — not the shortcut dialog's `<h2>` or the site-wide
 *  script that still mentions `[role="tab"]` for project dashboards. */
function articleBody(html: string): string {
  const start = html.indexOf('<div class="post-body prose" id="post-content">');
  const end = html.indexOf('<section class="post-related', start);
  return start === -1 ? '' : html.slice(start, end === -1 ? html.length : end);
}

describe.each(PAGES)('article reading layout ($label)', ({ file, source }) => {
  const path = resolve(DIST, file);
  const html = existsSync(path) ? readFileSync(path, 'utf8') : '';
  const bodySource = existsSync(resolve(ROOT, source)) ? sourceBody(source) : '';
  const h2s = sourceH2s(bodySource);
  const body = articleBody(html);

  it('has been built (run `bun run build`)', () => {
    expect(html).not.toBe('');
    expect(body).not.toBe('');
  });

  it('renders every authored H2 in the article body, in order', () => {
    const headings = [...body.matchAll(/<h2\b[^>]*\bid="([^"]+)"[^>]*>([\s\S]*?)<\/h2>/g)].map((m) => ({
      id: m[1],
      index: m.index ?? -1,
      text: m[2].replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').trim(),
    }));
    expect(headings.length).toBe(h2s.length);
    expect(headings.length).toBeGreaterThan(1);
    expect(headings.map((h) => h.text)).toEqual(h2s);
    expect(headings.map((h) => h.index)).toEqual([...headings.map((h) => h.index)].sort((a, b) => a - b));
  });

  it('keeps the authored lead before the first heading', () => {
    const lead = bodySource.split(/^## /m)[0].trim();
    const firstHeading = body.indexOf('<h2');
    expect(firstHeading).toBeGreaterThan(-1);
    // 2027-01: the body is a board of cards (`src/lib/prose-bento.ts`), so the
    // lead paragraph sits inside `<div class="prose-bento"><section class=
    // "prose-card prose-card--lead">` instead of opening the column itself. The
    // claim is unchanged — the lead ships before the first heading and it is
    // visible text, not dead markup.
    const before = body
      .slice(body.indexOf('>') + 1, firstHeading)
      .replace(/<div class="prose-bento">/g, '')
      .replace(/<section class="prose-card[^"]*">/g, '');
    if (!lead) {
      // A post that opens on its first H2 ships that heading first: nothing but
      // the board's own wrappers sits before it.
      expect(before.trim()).toBe('');
      return;
    }
    expect(before).toMatch(/^\s*<p\b/);
    // The lead is visible content, not dead markup: its opening words shipped.
    expect(before).toContain(lead.slice(0, 32));
  });

  it('ships no section tabs or leftover panels in an article body', () => {
    expect(body).not.toContain('class="section-tabs');
    expect(body).not.toContain('role="tab"');
    expect(body).not.toContain('role="tabpanel"');
    expect(body).not.toContain('data-panel=');
  });

  it('starts with the TOC hidden — rail collapsed, inline block closed', () => {
    const hide = /<button\b[^>]*\bid="toc-hide"[^>]*>/.exec(html)?.[0] ?? '';
    expect(hide).toContain('aria-expanded="false"');
    const inline = /<details\b[^>]*\bid="inline-toc"[^>]*>/.exec(html)?.[0] ?? '';
    expect(inline).not.toMatch(/\bopen(?:=|\s|>)/);
    // The restore control is what opens the index on a first visit.
    expect(html).toContain('id="toc-restore"');
  });
});
