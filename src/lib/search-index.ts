/**
 * Build-time source of the search index. Two consumers, one builder:
 *
 *   - `src/pages/search-index.json.ts` serves it as `/search-index.json`, which
 *     the header search box and the hero search fetch on first focus.
 *   - `src/pages/search.astro` (and its EN and FR twins) renders it into the
 *     page, so `/search/` has server-rendered results before any script runs.
 *
 * The builder used to live inside the JSON endpoint. Rendering the same records
 * server-side meant a second collection scan with its own body cap, its own
 * markdown stripping and its own sort — three drifts waiting to happen. The
 * endpoint and the page now agree by construction.
 *
 * Shape: one generator per collection, called once per locale that has the
 * collection. A fourth locale is a list entry, not a second copy of eleven
 * record literals.
 */
import { getCollection } from "astro:content";
import { withBase } from "./path";
import { TOPICS, topicBlurb, topicLabel } from "./topics";
import { translitRu } from "./translit";
import type { Locale } from "./i18n";

export interface SearchIndexEntry {
  type: "project" | "part" | "post" | "term" | "source" | "topic" | "achievement";
  locale: Locale;
  title: string;
  desc: string;
  tags: string[];
  tools: string[];
  href: string;
  date: string | null;
  image: string | null;
  /** Cyrillic folded to Latin, so a query typed on a Latin keyboard
   *  ("vozvratnost") still reaches a Russian entry. */
  translit: string;
  /** Long searchable text — the page substance, not just the blurb. Empty for
   *  collections with no body (topics, glossary terms). */
  body: string;
}

const slugOf = (id: string) => id.replace(/\.mdx?$/, "");

/** URL prefix for a locale: empty at the root, `en/` or `fr/` under it. */
const prefixOf = (locale: Locale): string => (locale === "ru" ? "" : `${locale}/`);

/** Shelf notes carry no `description` — the searchable text is the note itself. */
const shelfText = (entry: { body?: string }): string =>
  (entry.body ?? "").replace(/\s+/g, " ").trim().slice(0, 240);

/** Cap on the searchable body. The whole index must stay under 1 MB at build
 *  time (it is fetched on first focus), so the haystack is bounded. */
const BODY_LIMIT = 600;

/**
 * Markdown control syntax → words. A body sliced raw ships punctuation noise
 * (`##`, `![alt](…)`, backticks), so the cut can land inside a code fence and
 * the words that matter never make it into the haystack. Link text is kept
 * because it is the sentence; the URL is not, because nobody searches for one.
 */
const markdownToText = (md: string): string =>
  md
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/~~~[\s\S]*?~~~/g, " ")
    .replace(/`([^`]*?)`/g, "$1")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/(\*\*|~~|__)/g, "")
    .replace(/^\s{0,3}#{1,6}\s+/gm, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();

/** The searchable body of a collection entry, or "" when it has none. */
const bodyOf = (entry: { body?: string }): string => {
  const text = markdownToText(entry.body ?? "");
  // A fixed-offset cut lands mid-word, and that half-word can never be matched.
  // Only trim when the text was actually truncated, or a short body loses its
  // last real word.
  if (text.length <= BODY_LIMIT) return text;
  return text.slice(0, BODY_LIMIT).replace(/\s+\S*$/, "");
};

/** Frozen `translit` shape: title + desc + tags + tools, space-joined. */
const translitOf = (title: string, desc: string, tags: string[], tools: string[]): string =>
  translitRu(`${title} ${desc} ${tags.join(" ")} ${tools.join(" ")}`);

/** Type order is fixed so the payload is build-to-build stable; consumers do
 *  their own sorting — this only removes diff churn. */
const TYPE_ORDER: SearchIndexEntry["type"][] = [
  "topic",
  "project",
  "part",
  "post",
  "term",
  "source",
  "achievement",
];

// Structural shapes, not `CollectionEntry` literals: the three locales share a
// schema, so one generator serves all of them and a new locale adds no cast.
interface ProjectLike {
  id: string;
  body?: string;
  data: { title: string; description: string; tools?: string[]; hero?: string };
}
interface PartLike {
  id: string;
  body?: string;
  data: { title: string; description: string; tools?: string[]; part: string };
}
interface PostLike {
  id: string;
  body?: string;
  data: { title: string; excerpt: string; tags?: string[]; date: Date; image?: string };
}
interface TermLike {
  id: string;
  data: { title: string; description: string; tags?: string[] };
}
interface ShelfLike {
  id: string;
  body?: string;
  data: { title: string };
}
interface AchievementLike {
  id: string;
  body?: string;
  data: { title: string; description: string; skills?: string[]; date: Date };
}

const projectEntries = (items: readonly ProjectLike[], locale: Locale): SearchIndexEntry[] =>
  items.map((p) => ({
    type: "project",
    locale,
    title: p.data.title,
    desc: p.data.description,
    tags: [],
    tools: p.data.tools ?? [],
    href: withBase(`${prefixOf(locale)}projects/${slugOf(p.id)}/`),
    date: null,
    image: p.data.hero ? withBase(p.data.hero) : null,
    translit: translitOf(p.data.title, p.data.description, [], p.data.tools ?? []),
    body: bodyOf(p),
  }));

/** Volta sub-parts. These are full project pages with their own routes, and the
 *  deepest content on the site; omitting them meant site search could not reach
 *  the flagship case's method pages at all. The route param is `part`, not the
 *  file name. */
const partEntries = (items: readonly PartLike[], locale: Locale): SearchIndexEntry[] =>
  items.map((p) => ({
    type: "part",
    locale,
    title: p.data.title,
    desc: p.data.description,
    tags: [],
    tools: p.data.tools ?? [],
    href: withBase(`${prefixOf(locale)}projects/volta/${p.data.part}/`),
    date: null,
    image: null,
    translit: translitOf(p.data.title, p.data.description, [], p.data.tools ?? []),
    body: bodyOf(p),
  }));

const postEntries = (items: readonly PostLike[], locale: Locale): SearchIndexEntry[] =>
  items.map((p) => ({
    type: "post",
    locale,
    title: p.data.title,
    desc: p.data.excerpt,
    tags: p.data.tags ?? [],
    tools: [],
    href: withBase(`${prefixOf(locale)}posts/${slugOf(p.id)}/`),
    date: p.data.date.toISOString(),
    image: p.data.image ? withBase(p.data.image) : null,
    translit: translitOf(p.data.title, p.data.excerpt, p.data.tags ?? [], []),
    body: bodyOf(p),
  }));

/** Glossary terms. `href` is derived from the entry id, matching the
 *  `termHref` shape the term routes emit, so every index href resolves to a
 *  built page (`tests/built/seo.test.ts`). A term's `description` already is the
 *  definition, so it carries no body. */
const termEntries = (items: readonly TermLike[], locale: Locale): SearchIndexEntry[] =>
  items.map((p) => ({
    type: "term",
    locale,
    title: p.data.title,
    desc: p.data.description,
    tags: p.data.tags ?? [],
    tools: [],
    href: withBase(`${prefixOf(locale)}glossary/${slugOf(p.id)}/`),
    date: null,
    image: null,
    translit: translitOf(p.data.title, p.data.description, p.data.tags ?? [], []),
    body: "",
  }));

/** Shelf notes. `desc` is the note body, not a frontmatter field — the shelf
 *  schema has no `description`, and the body is the searchable evidence. */
const shelfEntries = (items: readonly ShelfLike[], locale: Locale): SearchIndexEntry[] =>
  items.map((s) => ({
    type: "source",
    locale,
    title: s.data.title,
    desc: shelfText(s),
    tags: [],
    tools: [],
    href: withBase(`${prefixOf(locale)}library/${slugOf(s.id)}/`),
    date: null,
    image: null,
    // Shelf entries have no frontmatter text to fold, so the note excerpt is the
    // source of `translit`. `body` is already transliterated as its own haystack
    // — folding it in again only doubled the payload.
    translit: translitRu(`${s.data.title} ${shelfText(s)}`),
    body: bodyOf(s),
  }));

/** Certificates. `skills` doubles as the searchable tags: the badges name exactly
 *  the methods a reader would query ("CUPED", "NDCG@10"). */
const achievementEntries = (
  items: readonly AchievementLike[],
  locale: Locale,
): SearchIndexEntry[] =>
  items.map((a) => ({
    type: "achievement",
    locale,
    title: a.data.title,
    desc: a.data.description,
    tags: a.data.skills ?? [],
    tools: [],
    href: withBase(`${prefixOf(locale)}achievements/${slugOf(a.id)}/`),
    date: a.data.date.toISOString(),
    image: null,
    translit: translitOf(a.data.title, a.data.description, [], []),
    body: bodyOf(a),
  }));

/**
 * Every indexable record on the site, in a deterministic order (fixed type
 * order, then href). Sorting here — rather than on `Promise.all` completion —
 * keeps `/search-index.json` byte-stable between builds, so a content change
 * shows as a content diff only.
 */
export async function buildSearchIndex(): Promise<SearchIndexEntry[]> {
  const [
    ruProjects,
    enProjects,
    frProjects,
    ruParts,
    enParts,
    frParts,
    ruPosts,
    enPosts,
    frPosts,
    ruTerms,
    enTerms,
    frTerms,
    ruShelf,
    enShelf,
    frShelf,
    ruAchievements,
    enAchievements,
    frAchievements,
  ] = await Promise.all([
    getCollection("projects", (p) => !p.data.draft),
    getCollection("projects-en", (p) => !p.data.draft),
    getCollection("projects-fr", (p) => !p.data.draft),
    getCollection("volta-parts", (p) => !p.data.draft),
    getCollection("volta-parts-en", (p) => !p.data.draft),
    getCollection("volta-parts-fr", (p) => !p.data.draft),
    getCollection("posts", (p) => !p.data.draft),
    getCollection("posts-en", (p) => !p.data.draft),
    getCollection("posts-fr", (p) => !p.data.draft),
    getCollection("glossary", (p) => !p.data.draft),
    getCollection("glossary-en", (p) => !p.data.draft),
    getCollection("glossary-fr", (p) => !p.data.draft),
    getCollection("library", (p) => !p.data.draft),
    getCollection("library-en", (p) => !p.data.draft),
    getCollection("library-fr", (p) => !p.data.draft),
    getCollection("achievements", (p) => !p.data.draft),
    getCollection("achievements-en", (p) => !p.data.draft),
    getCollection("achievements-fr", (p) => !p.data.draft),
  ]);

  const entries: SearchIndexEntry[] = [
    // Topic hubs, one record per locale: all three trees now mirror
    // `topics/<key>/`, so each locale's search results land on its own page.
    ...(["ru", "en", "fr"] as const).flatMap((locale) =>
      TOPICS.map<SearchIndexEntry>((t) => {
        const title = topicLabel(t, locale);
        const desc = topicBlurb(t, locale);
        return {
          type: "topic",
          locale,
          title,
          desc,
          tags: [...t.tags, t.labelEn],
          tools: [],
          href: withBase(`${prefixOf(locale)}topics/${t.key}/`),
          date: null,
          image: null,
          translit: translitOf(title, desc, [...t.tags, t.labelEn], []),
          // A topic hub has no body of its own — it collects links.
          body: "",
        };
      }),
    ),
    ...projectEntries(ruProjects, "ru"),
    ...projectEntries(enProjects, "en"),
    ...projectEntries(frProjects, "fr"),
    ...partEntries(ruParts, "ru"),
    ...partEntries(enParts, "en"),
    ...partEntries(frParts, "fr"),
    ...postEntries(ruPosts, "ru"),
    ...postEntries(enPosts, "en"),
    ...postEntries(frPosts, "fr"),
    ...termEntries(ruTerms, "ru"),
    ...termEntries(enTerms, "en"),
    ...termEntries(frTerms, "fr"),
    ...shelfEntries(ruShelf, "ru"),
    ...shelfEntries(enShelf, "en"),
    ...shelfEntries(frShelf, "fr"),
    ...achievementEntries(ruAchievements, "ru"),
    ...achievementEntries(enAchievements, "en"),
    ...achievementEntries(frAchievements, "fr"),
  ];

  entries.sort((a, b) => {
    const byType = TYPE_ORDER.indexOf(a.type) - TYPE_ORDER.indexOf(b.type);
    if (byType !== 0) return byType;
    return a.href < b.href ? -1 : a.href > b.href ? 1 : 0;
  });

  return entries;
}
