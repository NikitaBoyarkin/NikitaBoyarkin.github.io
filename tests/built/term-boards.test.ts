// A glossary term page carries two cross-reference blocks — «Связанные понятия»
// and «Упоминается в» — and both render as compact pill buttons, grouped by
// kind: title only, the target's own one-line description kept as the button's
// tooltip. `tests/lib/glossary.test.ts` proves the helpers carry the brief;
// this proves the built page renders one button per target with that tooltip.
//
// Requires `bun run build` first (reads dist/). Skips cleanly without it.
import { describe, it, expect, beforeAll } from "bun:test";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";

const DIST = resolve(__dirname, "../../dist");

const LABELS = {
  ru: { related: "Связанные понятия", back: "Упоминается в" },
  en: { related: "Related terms", back: "Mentioned in" },
} as const;

/** The first `post-related` section with this aria-label, minus its wrapper. */
function board(html: string, label: string): string | null {
  for (const match of html.matchAll(
    /<section class="post-related[^"]*" aria-label="([^"]*)"[^>]*>([\s\S]*?)<\/section>/g,
  )) {
    if (match[1] === label) return match[2];
  }
  return null;
}

/** Astro scopes styles by attribute, so these classes stay verbatim. */
const count = (block: string, cls: string) =>
  [...block.matchAll(new RegExp(`class="${cls}"`, "g"))].length;

/** Buttons carrying a non-empty `title` tooltip. */
const tooltips = (block: string) =>
  [...block.matchAll(/<a\b[^>]*class="related-board-button"[^>]*\btitle="[^"]+"/g)].length;

interface Page {
  path: string;
  html: string;
  related: string;
  back: string;
}

/** First built term page in `dir` that renders both blocks. */
function pickPage(dir: string, labels: { related: string; back: string }): Page | null {
  const base = join(DIST, dir);
  if (!existsSync(base)) return null;
  for (const slug of readdirSync(base).sort()) {
    const path = join(base, slug, "index.html");
    if (!existsSync(path)) continue;
    const html = readFileSync(path, "utf8");
    const related = board(html, labels.related);
    const back = board(html, labels.back);
    if (related && back) return { path, html, related, back };
  }
  return null;
}

const suite = existsSync(DIST) ? describe : describe.skip;

suite("built term cross-reference boards", () => {
  const pages: Record<"ru" | "en", Page> = {} as Record<"ru" | "en", Page>;

  beforeAll(() => {
    for (const locale of ["ru", "en"] as const) {
      const page = pickPage(locale === "ru" ? "glossary" : "en/glossary", LABELS[locale]);
      if (!page) throw new Error(`no ${locale} term page with both blocks — run \`bun run build\` first`);
      pages[locale] = page;
    }
  });

  for (const locale of ["ru", "en"] as const) {
    it(`${locale}: «${LABELS[locale].related}» renders buttons, every one with a tooltip`, () => {
      const { path, related } = pages[locale];
      const buttons = count(related, "related-board-button");
      expect(buttons, `page ${path}`).toBeGreaterThan(0);
      expect(count(related, "related-board-label"), `page ${path}`).toBeGreaterThan(0);
      expect(tooltips(related), `page ${path}`).toBe(buttons);
      // The card board is gone from term pages.
      expect(count(related, "related-board-card")).toBe(0);
      expect(count(related, "related-board-line")).toBe(0);
    });

    it(`${locale}: «${LABELS[locale].back}» renders buttons, every one with a tooltip`, () => {
      const { path, back } = pages[locale];
      const buttons = count(back, "related-board-button");
      expect(buttons, `page ${path}`).toBeGreaterThan(0);
      expect(tooltips(back), `page ${path}`).toBe(buttons);
      expect(count(back, "related-board-card")).toBe(0);
      expect(count(back, "related-board-line")).toBe(0);
    });
  }

  it("the gate can fail when a block is absent (mutation control)", () => {
    const { html } = pages.ru;
    const stripped = html.replace(
      /<section class="post-related[^"]*" aria-label="Связанные понятия"[^>]*>[\s\S]*?<\/section>/,
      "",
    );
    expect(stripped).not.toBe(html);
    expect(board(stripped, LABELS.ru.related)).toBeNull();
  });

  it("the gate can fail when a button loses its tooltip (mutation control)", () => {
    const { related } = pages.ru;
    const buttons = count(related, "related-board-button");
    const stripped = related.replace(
      /(<a\b[^>]*class="related-board-button"[^>]*?)\s+title="[^"]+"/,
      "$1",
    );
    expect(stripped).not.toBe(related);
    expect(tooltips(stripped)).toBeLessThan(buttons);
  });
});
