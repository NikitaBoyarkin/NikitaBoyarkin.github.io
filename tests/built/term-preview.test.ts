// Glossary term preview, against the REAL built HTML (dist/).
//
// The unit test binds the extraction rules; this one binds the wiring: a layout
// that stopped inlining the payload, keyed the wrong slugs, or shipped a card
// without the script would still build green and read fine — the only symptom
// is a hover that does nothing. Counts are bound on both sides: the payload keys
// must equal the glossary links the page actually renders, so a term added to
// an article (or a linker change) turns this red instead of degrading silently.
//
// Requires `bun run build` first (reads dist/).

import { describe, it, expect } from 'bun:test';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const ROOT = resolve(__dirname, '../..');
const DIST = resolve(ROOT, 'dist');

const PAGES = [
  { label: 'RU post', file: 'posts/churn-uplift-discount/index.html', hrefRe: /href="\/glossary\/([a-z0-9-]+)\/"/g },
  { label: 'EN post', file: 'en/posts/ab-calibration-simulation/index.html', hrefRe: /href="\/en\/glossary\/([a-z0-9-]+)\/"/g },
];

function payloadOf(html: string): Record<string, { t: string; d: string }> | null {
  const m = /<script type="application\/json" id="term-preview-data">([\s\S]*?)<\/script>/.exec(html);
  if (!m) return null;
  return JSON.parse(m[1]);
}

describe('glossary term preview on a built article', () => {
  for (const page of PAGES) {
    const file = resolve(DIST, page.file);

    it(`${page.label}: inlines a payload keyed by the page's own glossary links`, () => {
      expect(existsSync(file)).toBe(true);
      const html = readFileSync(file, 'utf8');
      const payload = payloadOf(html);
      expect(payload).not.toBeNull();

      const linked = new Set([...html.matchAll(page.hrefRe)].map((m) => m[1]));
      expect(linked.size).toBeGreaterThan(0);
      expect(Object.keys(payload!).sort()).toEqual([...linked].sort());
    });

    it(`${page.label}: every card carries a title and a description`, () => {
      const payload = payloadOf(readFileSync(file, 'utf8'))!;
      for (const term of Object.values(payload)) {
        expect(term.t.trim().length).toBeGreaterThan(0);
        expect(term.d.trim().length).toBeGreaterThan(0);
      }
    });
  }

  it('ships the tooltip element and the enhancement script', () => {
    const html = readFileSync(resolve(DIST, PAGES[0].file), 'utf8');
    expect(html).toContain('id="term-preview"');
    expect(html).toContain('role="tooltip"');
    expect(html).toContain("'(hover: hover)'");
  });
});
