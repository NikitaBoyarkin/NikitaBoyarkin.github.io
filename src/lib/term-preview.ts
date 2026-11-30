/**
 * Glossary term preview — the data side of the hover/focus card an article
 * shows over an auto-linked glossary term.
 *
 * The linker (`glossary-linker.ts`) already turned the first mention of a term
 * into a plain `<a href="/glossary/<slug>/">`. Those links carry no hook, and
 * they should not: the card is progressive enhancement, so the markup keeps
 * working as a plain link with JavaScript off, and the link's own href stays
 * the single source of truth for where a click lands.
 *
 * This module is deliberately Astro-free (`node:fs` and `astro:content` stay in
 * the layout) so the extraction and payload rules are unit-testable:
 *
 *  - only `<a href>` counts — a glossary URL inside a code block or a plain
 *    sentence is not a term link;
 *  - the prefix must be a path prefix, not a substring: on `/en/posts/*` the
 *    links are `/en/glossary/<slug>/`, and `/glossary/` must not match them;
 *  - the glossary *index* (`/glossary/`) has no slug and never earns a card;
 *  - a slug the glossary collection does not know is dropped rather than
 *    shipped as an empty card.
 */

/** One card's content. Single-letter keys keep the inlined JSON small. */
export interface TermPreview {
  /** Term title, as authored in the glossary frontmatter. */
  t: string;
  /** 60–200-character description — the same string the term's page uses. */
  d: string;
}

export type TermPreviewPayload = Record<string, TermPreview>;

/** The subset of a glossary collection entry the payload needs. */
export interface TermPreviewEntry {
  slug: string;
  title: string;
  description: string;
}

/** Root-relative pathname of an href, without query/hash. Anything else (an
 *  absolute or relative URL) is not a site glossary link and returns null. */
function pathOf(href: string): string | null {
  if (!href.startsWith('/')) return null;
  return href.split(/[?#]/)[0];
}

/**
 * Slugs of every glossary term linked from `html`, in first-mention order,
 * deduplicated. `hrefPrefix` is the locale's glossary root (`/glossary/` or
 * `/en/glossary/`).
 */
export function collectGlossarySlugs(html: string, hrefPrefix = '/glossary/'): string[] {
  const prefix = hrefPrefix.endsWith('/') ? hrefPrefix : `${hrefPrefix}/`;
  const slugs: string[] = [];
  const seen = new Set<string>();
  const anchors = /<a\b[^>]*\bhref="([^"]+)"/g;
  let match: RegExpExecArray | null;
  while ((match = anchors.exec(html))) {
    const pathname = pathOf(match[1]);
    if (!pathname || !pathname.startsWith(prefix)) continue;
    const rest = pathname.slice(prefix.length);
    // `/glossary/p-value/` → `p-value`; `/glossary/` → '' (the index, no card).
    const slug = rest.split('/')[0];
    if (!slug || seen.has(slug)) continue;
    seen.add(slug);
    slugs.push(slug);
  }
  return slugs;
}

/**
 * Payload for the inlined `<script type="application/json">`: only slugs that
 * both appear in the article and resolve to a glossary entry. Order follows
 * the article, so the JSON reads in the same order the reader meets the terms.
 */
export function buildTermPreviewPayload(
  slugs: readonly string[],
  entries: Iterable<TermPreviewEntry>,
): TermPreviewPayload {
  const bySlug = new Map<string, TermPreviewEntry>();
  for (const entry of entries) bySlug.set(entry.slug, entry);

  const payload: TermPreviewPayload = {};
  for (const slug of slugs) {
    const entry = bySlug.get(slug);
    if (!entry) continue;
    payload[slug] = { t: entry.title, d: entry.description };
  }
  return payload;
}

/**
 * JSON for `set:html`. `<` is escaped because a description containing
 * `</script>` would otherwise close the element the payload lives in — the same
 * escape `Base.astro` applies to its JSON-LD blocks.
 */
export function serializeTermPreviewPayload(payload: TermPreviewPayload): string {
  return JSON.stringify(payload).replace(/</g, '\\u003c');
}
