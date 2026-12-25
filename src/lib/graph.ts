// Knowledge-graph builder for /graph.json and /graph-en.json.
// Nodes = projects (group by track), posts (group by category), glossary terms,
// volta parts and topics. Edges = related links, volta children, post/term↔topic
// (tag match), project↔topic (signal match) and project↔project via shared topics.
//
// Every node carries a `url` (relative, locale-prefixed) so the client can
// navigate from the graph. Every edge carries a `weight` (strength) and a
// `type` so the force layout can pull strong links closer and style them.
//
// Decoupled from astro:content via minimal structural interfaces so it stays
// portable and testable (same pattern as lib/topics.ts).
import { TOPICS, topicLabel, type Topic } from "./topics";
import type { Locale } from "./i18n";

export interface GraphNode {
  id: string;
  label: string;
  /** Taxonomy bucket — the project track, the post category, `topic`,
   *  `glossary`. `layoutGraph` clusters by it, so it stays the taxonomy and is
   *  deliberately NOT what a node is painted: see `section`. */
  group: string;
  /** The section the node reads as — its colour and legend key. Hub and members
   *  share one value, so a project shows as "Проекты" wherever it sits. */
  section: string;
  /** Relative page URL (no base, locale-prefixed), e.g. `projects/volta/`. */
  url: string;
  /** Node radius in world units, derived from kind + degree (hub ≈ bigger). */
  size?: number;
  /** Emergent community id (greedy modularity), 0-based. Cuts across `group`. */
  community?: number;
  /** Human-readable community name (per-locale), e.g. "Аналитический тулкит". */
  communityLabel?: string;
  /** Layout position in world (viewBox) units. Filled by `layoutGraph` at build
   *  time so the SVG can be server-rendered; absent before layout. */
  x?: number;
  y?: number;
}

export type LinkType = "related" | "children" | "topic" | "shared" | "core";

/** Edge types that carry a meaningful direction (source → target). Lateral
 *  `shared` edges are symmetric — they must never get arrowheads. `core` edges
 *  point from a group hub to its members. */
export const DIRECTED_TYPES: ReadonlySet<LinkType> = new Set([
  "related",
  "children",
  "topic",
  "core",
]);

/** Runtime predicate on edge types (client data arrives as loose strings). */
export const isDirected = (type: string): boolean =>
  DIRECTED_TYPES.has(type as LinkType);

export interface GraphLink {
  source: string;
  target: string;
  /** Edge strength 0..1. Drives ideal spring length in the layout. */
  weight: number;
  type: LinkType;
}

export interface GraphData {
  nodes: GraphNode[];
  links: GraphLink[];
}

/** The single root of the graph — the person / portfolio itself. It is the one
 *  center the layout pins, and every other node radiates from it: hubs on the
 *  first ring, content on the next, topics on the last. */
export const ROOT_ID = "core:me";
export const isRootNode = (id: string): boolean => id === ROOT_ID;

/** Section colors shared by the SSR legend and the client-side renderer. One
 *  key per section, not per taxonomy bucket: every project paints as «Проекты»
 *  and every post as «Статьи», so the graph reads as four sections around the
 *  root instead of a nine-hue taxonomy. */
export const GRAPH_SECTION_COLORS: Record<string, string> = {
  // Cyan, not lavender: `topic` is the class a reader meets most often in the
  // dense ring, and at #b48ce0 it sat 10° from `engineering`'s violet — the two
  // were indistinguishable in the graph.
  topic: '#38b2c4',
  // Sections — the "00" index notes and everything filed under them. Saturated
  // so they read clearly in both themes. `articles` is a theme token, not a
  // hex: the brand #1400c3 sits at 1.30:1 on the One Dark page, so dark and
  // cyberpunk lighten it to #8d82ff while light keeps the exact hex.
  projects: '#ff4e02',
  articles: 'var(--kg-core-articles)',
  // The single root of the graph (the person / portfolio itself). Teal so the
  // one center reads as its own thing against every section hue.
  root: 'var(--text-accent-dataviz)',
  // Glossary terms (and their hub). Magenta-pink — a hue none of the sections
  // use; 4.51:1 on the One Dark page and 4.60 on the TokyoNight one, so term
  // nodes clear the 3:1 graphical floor in every theme (6.9 on cream).
  glossary: '#e0609b',
  // Conference programme (src/lib/talks-graph.ts). Three hues outside the
  // content-graph palette, so a talks graph never reads as portfolio content.
  talks: '#6c8ae0',
  track: '#c9a24a',
  theme: '#5db8b0',
};

/** Display names for a section. The palette above is keyed by raw slugs
 *  (`root`, `articles`); printing those to a reader is what made the Russian
 *  legend read «Root Projects Articles Topic». One map, so the server-rendered
 *  legend, the client's re-render on the colour switch and the no-JS index
 *  cannot word the same section three ways. */
export const SECTION_LABELS: Record<string, Record<Locale, string>> = {
  root: { ru: 'Ядро', en: 'Core', fr: 'Noyau' },
  projects: { ru: 'Проекты', en: 'Projects', fr: 'Projets' },
  articles: { ru: 'Статьи', en: 'Articles', fr: 'Articles' },
  glossary: { ru: 'Словарь', en: 'Glossary', fr: 'Glossaire' },
  topic: { ru: 'Темы', en: 'Topics', fr: 'Thèmes' },
  talks: { ru: 'Доклады', en: 'Talks', fr: 'Conférences' },
  track: { ru: 'Треки', en: 'Tracks', fr: 'Pistes' },
  theme: { ru: 'Темы докладов', en: 'Talk themes', fr: 'Thèmes des conférences' },
};

export const labelForSection = (section: string, lang: Locale = 'ru'): string =>
  SECTION_LABELS[section]?.[lang] ?? section;

/** Obsidian-style visual tokens, shared by the full graph and the per-project
 *  mini-graph so both read as one system. */
export const NODE_SIZE = 1.06; // node radius multiplier
export const LINK_THICKNESS = 0.1; // link width multiplier (hairline links)

/** Per-type edge dash pattern (empty string = solid). */
export const GRAPH_EDGE_STYLE: Record<string, string> = {
  related: '',
  children: '',
  topic: '6 4',
  shared: '2 3',
  core: '',
};

/** Per-type edge color, resolved against the theme tokens. Thematic and hub
 *  edges are deliberately faint — they carry the layout but shouldn't compete
 *  with the explicit related links for attention. */
export const GRAPH_EDGE_COLOR: Record<string, string> = {
  related: 'color-mix(in srgb, var(--text-accent) 65%, transparent)',
  children: 'color-mix(in srgb, var(--text-normal) 55%, transparent)',
  topic: 'color-mix(in srgb, var(--text-muted) 30%, transparent)',
  shared: 'color-mix(in srgb, var(--text-muted) 35%, transparent)',
  core: 'color-mix(in srgb, var(--text-accent) 25%, transparent)',
};

/** Hairline link width, weight-scaled like the Obsidian graph. */
export const edgeWidth = (weight = 1): number =>
  LINK_THICKNESS * (0.6 + 1.6 * weight) + 0.4;

/** Community palette — 10 distinct hues for the emergent clusters. Hex (not
 *  CSS vars) so community colors stay distinguishable in both themes. */
export const GRAPH_COMMUNITY_COLORS = [
  '#e06c6c', // red
  '#5b9bd5', // blue
  '#4caf78', // green
  '#c9a24a', // gold
  '#9d7bd8', // purple
  '#5db8b0', // teal
  '#e08a5b', // orange
  '#b48ce0', // lavender
  '#6c8ae0', // indigo
  '#8fa3b8', // slate
];

interface ProjectLike {
  id: string;
  data: {
    title: string;
    track?: string;
    related?: string[];
    children?: string[];
    tools?: string[];
    description?: string;
  };
}

interface PostLike {
  id: string;
  data: {
    title: string;
    category?: string;
    tags?: string[];
    related?: string[];
    /** Optional URL override — used by the EN graph for untranslated posts so
     *  they link to the RU page instead of a missing EN page. */
    url?: string;
  };
}

interface PartLike {
  id: string;
  data: { title: string };
}

/** Minimal shape of a glossary term entry (collection `glossary` /
 *  `glossary-en`). Decoupled from astro:content so this module stays portable
 *  and testable. */
interface GlossaryLike {
  id: string;
  data: {
    title: string;
    category?: string;
    tags?: string[];
    related?: string[];
    /** Optional URL override — mirrors PostLike.url, used when a locale falls
     *  back to the other locale's term page. */
    url?: string;
  };
}

/** A hub that lives outside this content graph — the conference programme
 *  graph (`lib/talks-graph.ts`) is the first one. Declaring it here lets a
 *  content node point at the other graph without this module importing its
 *  builder, so the two graphs stay independent and `buildGraph` keeps its
 *  signature for every existing caller (the list defaults to empty). */
export interface ExternalHub {
  /** Node id in this graph — must not collide with `p:`/`post:`/`core:` ids. */
  id: string;
  label: string;
  /** Site-relative and locale-prefixed (`talks/`, no base) or absolute
   *  (`https://…`) — `withBase` passes the latter through untouched. A hub
   *  without a url is skipped: every node in this graph must be navigable. */
  url: string;
  /** Section key for colour/legend; must exist in GRAPH_SECTION_COLORS. */
  section: string;
  /** Content node in THIS graph that links to the hub, e.g. `p:mm-program-page`.
   *  Skipped when absent from the graph, so a hub can never arrive orphaned.
   *  The edge reuses `related`: a real cross-reference a reader can follow,
   *  which keeps the hub visible in the project mini-graph. */
  from: string;
}

const slugOf = (id: string) => id.replace(/\.md$/, "");

/** Map a parsed related-path to its graph node id. An explicit switch (not a
 *  ternary) so a new kind can never silently collapse into a `post:` id. */
export function relatedNodeId(parsed: {
  type: "project" | "post" | "glossary";
  slug: string;
}): string {
  switch (parsed.type) {
    case "project":
      return `p:${parsed.slug}`;
    case "post":
      return `post:${parsed.slug}`;
    case "glossary":
      return `g:${parsed.slug}`;
  }
}

/** Parse a related-path entry into a typed internal target, or null if it is
 *  an external URL or not a project/post/glossary path. Handles both locales. */
export function parseRelatedPath(
  path: string,
): { type: "project" | "post" | "glossary"; slug: string } | null {
  const m = path.match(/^\/(?:en\/)?(projects|posts|glossary)\/([^/]+)\/?$/);
  if (!m) return null;
  const type =
    m[1] === "projects" ? "project" : m[1] === "posts" ? "post" : "glossary";
  return { type, slug: m[2] };
}

/** Merge EN posts with RU fallback so both locale graphs stay in sync: a post
 *  that has an EN translation keeps its EN title and EN page URL; an
 *  untranslated post falls back to the RU entry (RU title, RU page URL) — the
 *  same convention the EN project pages already use for related links. */
export function mergePostsForLocale(
  ruPosts: PostLike[],
  enPosts: PostLike[],
): PostLike[] {
  const enBySlug = new Map(enPosts.map((p) => [slugOf(p.id), p]));
  return ruPosts.map((p) => {
    const slug = slugOf(p.id);
    const en = enBySlug.get(slug);
    if (en) return en;
    return { ...p, data: { ...p.data, url: `posts/${slug}/` } };
  });
}

/** Extract the `hops`-hop neighborhood of a node from a full graph. Used by the
 *  per-project mini-graph: the project node plus everything it links to.
 *  BFS by frontier: each hop expands only from nodes added in the previous hop,
 *  so a 1-hop subgraph never cascades into 2-hop nodes. */
export function subgraphAround(
  graph: GraphData,
  centerId: string,
  hops = 1,
): GraphData {
  if (!graph.nodes.some((n) => n.id === centerId)) {
    return { nodes: [], links: [] };
  }
  // Hub ("core") edges are meta-structure, not content connections — the
  // per-project mini-graph shouldn't show the group hub as a neighbor.
  const contentLinks = graph.links.filter((l) => l.type !== "core");
  const include = new Set<string>([centerId]);
  let frontier = new Set<string>([centerId]);
  for (let h = 0; h < hops; h++) {
    const next = new Set<string>();
    for (const l of contentLinks) {
      if (frontier.has(l.source) && !include.has(l.target)) {
        include.add(l.target);
        next.add(l.target);
      }
      if (frontier.has(l.target) && !include.has(l.source)) {
        include.add(l.source);
        next.add(l.source);
      }
    }
    frontier = next;
  }
  return {
    nodes: graph.nodes.filter((n) => include.has(n.id)),
    links: graph.links.filter((l) => include.has(l.source) && include.has(l.target)),
  };
}

/** The sections that get a graph of their own on /graph/. */
export const GRAPH_SECTIONS = ["projects", "glossary", "articles"] as const;
export type GraphSection = (typeof GRAPH_SECTIONS)[number];

/** One section plus the topic nodes that actually touch it. Topics are the
 *  vocabulary the three sections share, so they appear in every section graph
 *  they have an edge to — but never a topic nobody links to. */
export function sectionSubgraph(
  graph: GraphData,
  section: GraphSection,
): GraphData {
  const byId = new Map(graph.nodes.map((n) => [n.id, n]));
  const own = new Set(
    graph.nodes.filter((n) => n.section === section).map((n) => n.id),
  );
  // Only topics join, and only when an edge ties them to one of the section's
  // own nodes. Deciding that from the section's links (not from a widened set)
  // keeps out a topic that touches this section solely through a node of
  // another section.
  const include = new Set(own);
  for (const l of graph.links) {
    for (const [from, to] of [
      [l.source, l.target],
      [l.target, l.source],
    ] as const) {
      if (!own.has(from) || own.has(to)) continue;
      if (byId.get(to)?.section === "topic") include.add(to);
    }
  }
  return {
    nodes: graph.nodes.filter((n) => include.has(n.id)),
    links: graph.links.filter((l) => include.has(l.source) && include.has(l.target)),
  };
}

/** Edges leaving a node's own section graph, per destination section. Drawn as
 *  a `→N` badge instead of a line: at 30% of all edges the bridges are what a
 *  single combined graph was made of, and splitting without a trace of them
 *  would silently delete a third of the structure. */
export function bridgeCounts(
  graph: GraphData,
  section: GraphSection,
): Record<string, Record<string, number>> {
  const inside = new Set(sectionSubgraph(graph, section).nodes.map((n) => n.id));
  const sectionOf = new Map(graph.nodes.map((n) => [n.id, n.section]));
  const out: Record<string, Record<string, number>> = {};
  for (const l of graph.links) {
    const pairs: [string, string][] = [
      [l.source, l.target],
      [l.target, l.source],
    ];
    for (const [from, to] of pairs) {
      if (!inside.has(from) || inside.has(to)) continue;
      const per = (out[from] ??= {});
      const key = sectionOf.get(to) ?? "other";
      per[key] = (per[key] ?? 0) + 1;
    }
  }
  return out;
}

/** Which nodes a `→N` badge points at, per destination section. The client
 *  scrolls to that section's block and flashes these nodes; counts alone would
 *  say "3 bridges" without saying which three. */
export function bridgeTargets(
  graph: GraphData,
  section: GraphSection,
): Record<string, Record<string, string[]>> {
  const inside = new Set(sectionSubgraph(graph, section).nodes.map((n) => n.id));
  const sectionOf = new Map(graph.nodes.map((n) => [n.id, n.section]));
  const out: Record<string, Record<string, string[]>> = {};
  for (const l of graph.links) {
    for (const [from, to] of [
      [l.source, l.target],
      [l.target, l.source],
    ] as const) {
      if (!inside.has(from) || inside.has(to)) continue;
      const key = sectionOf.get(to) ?? "other";
      const per = (out[from] ??= {});
      (per[key] ??= []).push(to);
    }
  }
  return out;
}

/** Topics that must not get project edges via the `tools` signal — tool names
 *  (Python, SQL) appear in nearly every project and would turn these nodes
 *  into black holes. They are still matched by post tags. */
const TOOL_TOPICS = new Set(["python", "sql"]);

/** Lateral edge weight when two nodes share `n` signals (topics/tags/tools).
 *  Salience grows with evidence, mirroring the vault linker's scoring. */
const sharedSignalWeight = (n: number) => Math.min(1, 0.4 + 0.15 * n);

/** Community labels keyed by a representative node id per cluster. Resolved at
 *  build time by finding which representative each community contains, so labels
 *  survive community renumbering when content changes. Fallback: `#<id>`. */
const COMMUNITY_LABELS: Record<Locale, [string, string][]> = {
  ru: [
    // Cores are isolated in the community graph (their edges are excluded from
    // clustering), so each is its own singleton community — label them.
    ['core:me', 'Ядро'],
    ['core:projects', 'Проекты'],
    ['core:posts', 'Статьи'],
    ['core:glossary', 'Словарь'],
    ['p:site', 'Карьера и портфолио'],
    ['p:sql', 'Аналитический тулкит'],
    ['p:volta', 'Эксперименты и петля Volta'],
  ],
  en: [
    ['core:me', 'Core'],
    ['core:projects', 'Projects'],
    ['core:posts', 'Articles'],
    ['core:glossary', 'Glossary'],
    ['p:bot', 'Automation'],
    ['p:sql', 'Analytics toolkit'],
    ['p:site', 'Portfolio & site'],
    ['p:volta', 'Experiments & Volta loop'],
  ],
  fr: [
    ['core:me', 'Noyau'],
    ['core:projects', 'Projets'],
    ['core:posts', 'Articles'],
    ['core:glossary', 'Glossaire'],
    ['p:bot', 'Automatisation'],
    ['p:sql', 'Boîte à outils analytique'],
    ['p:site', 'Portfolio et site'],
    ['p:volta', 'Expérimentations et boucle Volta'],
  ],
};

/** Greedy modularity maximization (Clauset–Newman–Moore) for community
 *  detection. Deterministic: pairs are scanned in a fixed order and ties break
 *  to the first pair, so the result is reproducible across builds. Modularity
 *  explicitly penalizes oversized communities, so high-degree topic hubs
 *  (sql, python) don't sweep the whole graph the way label propagation does.
 *  Communities are renumbered by first-seen order → small, stable ids.
 */
export function detectCommunities(
  nodes: { id: string }[],
  links: { source: string; target: string }[],
): Map<string, number> {
  const m = links.length;
  const result = new Map<string, number>();
  if (m === 0) {
    nodes.forEach((n, i) => result.set(n.id, i));
    return result;
  }

  // Undirected adjacency (deduped).
  const adj = new Map<string, Set<string>>();
  for (const n of nodes) adj.set(n.id, new Set());
  for (const l of links) {
    adj.get(l.source)?.add(l.target);
    adj.get(l.target)?.add(l.source);
  }

  // Start: every node is its own community.
  const comm = new Map<string, number>();
  nodes.forEach((n, i) => comm.set(n.id, i));
  const members = nodes.map((n) => new Set([n.id]));
  const L = nodes.map(() => 0); // internal edges per community
  const K = nodes.map(() => 0); // degree sum per community
  for (const n of nodes) K[comm.get(n.id)!] = adj.get(n.id)!.size;
  for (const l of links) {
    if (comm.get(l.source) === comm.get(l.target)) L[comm.get(l.source)!]++;
  }
  // Edges between communities (upper triangle).
  const E: number[][] = nodes.map(() => nodes.map(() => 0));
  for (const l of links) {
    const a = comm.get(l.source)!;
    const b = comm.get(l.target)!;
    if (a !== b) E[Math.min(a, b)][Math.max(a, b)]++;
  }

  // Greedy merge loop: repeatedly merge the pair with the largest ΔQ > 0.
  for (;;) {
    let bestDelta = 0;
    let bestA = -1;
    let bestB = -1;
    for (let a = 0; a < nodes.length; a++) {
      if (members[a].size === 0) continue;
      for (let b = a + 1; b < nodes.length; b++) {
        if (members[b].size === 0 || E[a][b] === 0) continue;
        // ΔQ of merging communities a and b:
        //   e_ab/m − K_a·K_b/(2m²)
        // The old expression doubled the whole bracket, which inflated the
        // gain term *and* left the penalty at half strength — so pairs cleared
        // the > 0 threshold at roughly half the correct modularity and the
        // graph over-merged into a few giant communities.
        const delta = E[a][b] / m - (K[a] * K[b]) / (2 * m * m);
        if (delta > bestDelta) {
          bestDelta = delta;
          bestA = a;
          bestB = b;
        }
      }
    }
    if (bestA < 0) break;
    // Merge bestB into bestA.
    for (const id of members[bestB]) {
      comm.set(id, bestA);
      members[bestA].add(id);
    }
    members[bestB].clear();
    L[bestA] += L[bestB] + E[bestA][bestB];
    K[bestA] += K[bestB];
    for (let c = 0; c < nodes.length; c++) {
      if (c === bestA || members[c].size === 0) continue;
      const eBc = E[Math.min(bestB, c)][Math.max(bestB, c)];
      if (eBc > 0) {
        E[Math.min(bestA, c)][Math.max(bestA, c)] += eBc;
        E[Math.min(bestB, c)][Math.max(bestB, c)] = 0;
      }
    }
    E[bestA][bestB] = 0;
  }

  // Renumber by first-seen order so ids are stable and compact.
  const idByComm = new Map<number, number>();
  for (const n of nodes) {
    const c = comm.get(n.id)!;
    if (!idByComm.has(c)) idByComm.set(c, idByComm.size);
    result.set(n.id, idByComm.get(c)!);
  }
  return result;
}

export interface BuildGraphOptions {
  projects: ProjectLike[];
  posts: PostLike[];
  parts: PartLike[];
  topics?: Topic[];
  lang?: Locale;
  /** Glossary terms for this locale (`glossary` / `glossary-en` collections).
   *  Optional — graphs built without it (project mini-graphs, older callers)
   *  simply contain no term nodes. */
  glossary?: GlossaryLike[];
  /** Hubs that belong to a sibling graph (the conference programme). Each one
   *  becomes a node wired to `from` by a `related` edge; empty by default, so
   *  every existing caller's graph is unchanged. */
  externalHubs?: ExternalHub[];
}

// `getStaticPaths` calls `buildGraph` once per project and glossary page in all
// three locales (~180 identical full-graph builds for one `astro build`). The
// graph is a pure function of these fields, so memoise by a structural key; the
// cap keeps the cache bounded in long-running dev servers. Callers only read
// the returned arrays (`subgraphAround`, `layoutGraph` and `layoutRadial` copy),
// so sharing the immutable result is safe.
const graphCache = new Map<string, GraphData>();
const GRAPH_CACHE_CAP = 12;

function graphCacheKey(opts: BuildGraphOptions): string {
  const {
    projects,
    posts,
    parts,
    topics = TOPICS,
    lang = "ru",
    glossary = [],
    externalHubs = [],
  } = opts;
  return JSON.stringify({
    lang,
    projects: projects.map((p) => [
      p.id,
      p.data.title,
      p.data.track,
      p.data.description,
      p.data.tools,
      p.data.related,
      p.data.children,
    ]),
    posts: posts.map((p) => [
      p.id,
      p.data.title,
      p.data.category,
      p.data.url,
      p.data.tags,
      p.data.related,
    ]),
    parts: parts.map((p) => [p.id, p.data.title]),
    glossary: glossary.map((g) => [
      g.id,
      g.data.title,
      g.data.url,
      g.data.tags,
      g.data.related,
    ]),
    topics: topics.map((t) => [t.key, t.match, t.label]),
    externalHubs: externalHubs.map((h) => [h.id, h.label, h.url, h.section, h.from]),
  });
}

export function buildGraph(opts: BuildGraphOptions): GraphData {
  const key = graphCacheKey(opts);
  const cached = graphCache.get(key);
  if (cached) return cached;
  const result = computeGraph(opts);
  if (graphCache.size >= GRAPH_CACHE_CAP) graphCache.delete(graphCache.keys().next().value!);
  graphCache.set(key, result);
  return result;
}

function computeGraph(opts: BuildGraphOptions): GraphData {
  const {
    projects,
    posts,
    parts,
    topics = TOPICS,
    lang = "ru",
    glossary = [],
    externalHubs = [],
  } = opts;
  const nodes: GraphNode[] = [];
  const links: GraphLink[] = [];
  const nodeById = new Map<string, GraphNode>();
  const linkKey = new Set<string>();

  const addNode = (n: GraphNode) => {
    if (!nodeById.has(n.id)) {
      nodeById.set(n.id, n);
      nodes.push(n);
    }
  };

  const addLink = (
    a: string,
    b: string,
    weight: number,
    type: LinkType,
  ) => {
    if (a === b || !nodeById.has(a) || !nodeById.has(b)) return;
    const key = [a, b].sort().join("\u0000");
    if (linkKey.has(key)) return;
    linkKey.add(key);
    links.push({ source: a, target: b, weight, type });
  };

  const localePrefix = lang === "ru" ? "" : `${lang}/`;
  /** Two labels are the same word in EN and FR ("Articles"), so the branch is
   *  "Russian or not" rather than a third table. */
  const label = (ru: string, en: string, fr: string) =>
    lang === "ru" ? ru : lang === "fr" ? fr : en;

  // Node pass.
  // The single root — the person. It owns the one center the radial index
  // layout pins; the type hubs hang off it on the first ring.
  addNode({
    id: ROOT_ID,
    label: label("Никита Бояркин", "Nikita Boyarkin", "Nikita Boyarkin"),
    group: "root",
    section: "root",
    url: `${localePrefix}about/`,
  });
  // Core (hub) nodes — the "00" index notes of the graph. Each aggregates a
  // content type: every project links to the projects core, every post to the
  // posts core. Strong (weight 1) edges pull each group's members toward its
  // core in the force layout.
  addNode({
    id: "core:projects",
    label: label("Проекты", "Projects", "Projets"),
    group: "projects",
    section: "projects",
    url: `${localePrefix}projects/`,
  });
  addNode({
    id: "core:posts",
    label: label("Статьи", "Articles", "Articles"),
    group: "articles",
    section: "articles",
    url: `${localePrefix}writing/`,
  });
  // Glossary hub — added only when the locale actually has terms, so a
  // term-less build can't leave an orphaned hub node behind.
  if (glossary.length > 0) {
    addNode({
      id: "core:glossary",
      label: label("Словарь", "Glossary", "Glossaire"),
      group: "glossary",
      section: "glossary",
      url: `${localePrefix}glossary/`,
    });
  }
  for (const p of projects) {
    const slug = slugOf(p.id);
    addNode({
      id: `p:${slug}`,
      label: p.data.title,
      group: p.data.track || "analytics",
      section: "projects",
      url: `${localePrefix}projects/${slug}/`,
    });
  }
  for (const post of posts) {
    const slug = slugOf(post.id);
    addNode({
      id: `post:${slug}`,
      label: post.data.title,
      group: post.data.category || "note",
      section: "articles",
      url: post.data.url ?? `${localePrefix}posts/${slug}/`,
    });
  }
  for (const part of parts) {
    const slug = slugOf(part.id);
    addNode({
      id: `vp:${slug}`,
      label: part.data.title,
      group: "experiments",
      section: "projects",
      url: `${localePrefix}projects/volta/${slug}/`,
    });
  }
  for (const term of glossary) {
    const slug = slugOf(term.id);
    addNode({
      id: `g:${slug}`,
      label: term.data.title,
      group: "glossary",
      section: "glossary",
      // Same relative, locale-prefixed shape as every other node url (the
      // components run it through `withBase`), mirroring lib/glossary's
      // `termHref` without the leading slash.
      url: term.data.url ?? `${localePrefix}glossary/${slug}/`,
    });
  }
  for (const t of topics) {
    addNode({
      id: `topic:${t.key}`,
      label: topicLabel(t, lang),
      group: "topic",
      section: "topic",
      // Topics are mirrored in all three locales (src/pages/{,en/,fr/}topics/),
      // so the graph follows its own locale's topic page.
      url: `${localePrefix}topics/${t.key}/`,
    });
  }

  // External hubs — a node owned by a sibling graph (the conference programme)
  // that one content node points at. Added only when the `from` node really
  // exists, so an empty list (or a renamed project) leaves the graph untouched
  // and a hub can never land as an orphan. `related`, not `core`: it is a
  // cross-reference a reader follows, and content edges are the ones
  // `subgraphAround` keeps — the project mini-graph then shows the way out.
  const externalHubIds = new Set<string>();
  for (const hub of externalHubs) {
    if (!hub.url || !nodeById.has(hub.from)) continue;
    addNode({
      id: hub.id,
      label: hub.label,
      group: hub.section,
      section: hub.section,
      url: hub.url,
    });
    externalHubIds.add(hub.id);
    addLink(hub.from, hub.id, 1, "related");
  }

  // Related links (project↔project, project↔post, post↔post, term↔…) —
  // strongest. The target id comes from an explicit kind switch so a glossary
  // target becomes `g:<slug>`, never a collapsed `post:<slug>`.
  for (const p of projects) {
    const from = `p:${slugOf(p.id)}`;
    for (const rel of p.data.related ?? []) {
      const parsed = parseRelatedPath(rel);
      if (!parsed) continue;
      addLink(from, relatedNodeId(parsed), 1, "related");
    }
    for (const child of p.data.children ?? []) {
      addLink(from, `vp:${child}`, 1, "children");
    }
  }
  for (const post of posts) {
    const from = `post:${slugOf(post.id)}`;
    for (const rel of post.data.related ?? []) {
      const parsed = parseRelatedPath(rel);
      if (!parsed) continue;
      addLink(from, relatedNodeId(parsed), 1, "related");
    }
  }
  for (const term of glossary) {
    const from = `g:${slugOf(term.id)}`;
    for (const rel of term.data.related ?? []) {
      const parsed = parseRelatedPath(rel);
      if (!parsed) continue;
      addLink(from, relatedNodeId(parsed), 1, "related");
    }
  }

  // Core edges: every project → projects core, every post → posts core, every
  // term → glossary core. Weight 1 so the force layout pulls each group's
  // members toward its hub. Excluded from community detection and mini-graphs.
  for (const p of projects) {
    addLink("core:projects", `p:${slugOf(p.id)}`, 1, "core");
  }
  for (const post of posts) {
    addLink("core:posts", `post:${slugOf(post.id)}`, 1, "core");
  }
  for (const term of glossary) {
    addLink("core:glossary", `g:${slugOf(term.id)}`, 1, "core");
  }

  // Root edges: the person → each non-empty type hub. A hub with no members is
  // skipped, so a content-less graph stays edge-less and the root never points
  // at a dead stub. These make the root the single, connected center.
  if (projects.length > 0) addLink(ROOT_ID, "core:projects", 1, "core");
  if (posts.length > 0) addLink(ROOT_ID, "core:posts", 1, "core");
  if (glossary.length > 0) addLink(ROOT_ID, "core:glossary", 1, "core");

  // post↔topic by tag match.
  for (const post of posts) {
    const from = `post:${slugOf(post.id)}`;
    for (const t of topics) {
      if ((post.data.tags ?? []).some((tag) => t.match(tag))) {
        addLink(from, `topic:${t.key}`, 0.6, "topic");
      }
    }
  }

  // term↔topic by tag match (mirrors post↔topic).
  for (const term of glossary) {
    const from = `g:${slugOf(term.id)}`;
    for (const t of topics) {
      if ((term.data.tags ?? []).some((tag) => t.match(tag))) {
        addLink(from, `topic:${t.key}`, 0.6, "topic");
      }
    }
  }

  // project↔topic by signal match (slug/title/desc contains topic key).
  // `tools` is excluded for TOOL_TOPICS so python/sql don't become hubs.
  const projectTopics = new Map<string, Set<string>>();
  for (const p of projects) {
    const slug = slugOf(p.id);
    const matched = new Set<string>();
    const signals = [slug, p.data.title.toLowerCase(), (p.data.description ?? "").toLowerCase()];
    for (const t of topics) {
      const needle = t.key.replace("-", " ");
      const useTools = !TOOL_TOPICS.has(t.key);
      const hay = useTools ? [...signals, (p.data.tools ?? []).join(" ").toLowerCase()] : signals;
      if (hay.some((s) => s.includes(needle))) {
        addLink(`p:${slug}`, `topic:${t.key}`, 0.3, "topic");
        matched.add(t.key);
      }
    }
    projectTopics.set(slug, matched);
  }

  // Lateral links (mirror the vault linker: nodes that share concepts get a
  // direct related-style edge instead of only meeting through a topic hub).
  // Weight = salience, growing with the number of shared signals.

  // project↔project via shared topics (≥2 common topics → direct edge).
  const projectSlugs = projects.map((p) => slugOf(p.id));
  for (let i = 0; i < projectSlugs.length; i++) {
    for (let j = i + 1; j < projectSlugs.length; j++) {
      const a = projectSlugs[i];
      const b = projectSlugs[j];
      const shared = new Set(
        [...(projectTopics.get(a) ?? [])].filter((t) => projectTopics.get(b)?.has(t)),
      );
      if (shared.size >= 2) {
        addLink(`p:${a}`, `p:${b}`, sharedSignalWeight(shared.size), "shared");
      }
    }
  }

  // project↔project via shared tools (≥2 common tools → direct edge). `python`
  // and `sql` are excluded — the same TOOL_TOPICS guard that keeps them from
  // becoming topic hubs, since they appear in nearly every project.
  const projectTools = new Map<string, Set<string>>();
  for (const p of projects) {
    projectTools.set(
      slugOf(p.id),
      new Set(
        (p.data.tools ?? [])
          .map((t) => t.toLowerCase())
          .filter((t) => !TOOL_TOPICS.has(t)),
      ),
    );
  }
  for (let i = 0; i < projectSlugs.length; i++) {
    for (let j = i + 1; j < projectSlugs.length; j++) {
      const a = projectSlugs[i];
      const b = projectSlugs[j];
      const shared = new Set(
        [...(projectTools.get(a) ?? [])].filter((t) => projectTools.get(b)?.has(t)),
      );
      if (shared.size >= 2) {
        addLink(`p:${a}`, `p:${b}`, sharedSignalWeight(shared.size), "shared");
      }
    }
  }

  // post↔post via shared tags (≥2 common tags → direct edge).
  const postTags = new Map<string, Set<string>>();
  for (const post of posts) {
    postTags.set(slugOf(post.id), new Set(post.data.tags ?? []));
  }
  const postSlugs = posts.map((p) => slugOf(p.id));
  for (let i = 0; i < postSlugs.length; i++) {
    for (let j = i + 1; j < postSlugs.length; j++) {
      const a = postSlugs[i];
      const b = postSlugs[j];
      const shared = new Set(
        [...(postTags.get(a) ?? [])].filter((t) => postTags.get(b)?.has(t)),
      );
      if (shared.size >= 2) {
        addLink(`post:${a}`, `post:${b}`, sharedSignalWeight(shared.size), "shared");
      }
    }
  }

  // Drop topic nodes with no edges (e.g. a locale where no post/project maps
  // to that topic) — isolated theme pills are noise, not information.
  const edgeIds = new Set<string>();
  for (const l of links) {
    edgeIds.add(l.source);
    edgeIds.add(l.target);
  }

  // Node size: base by kind, scaled up by degree (hubs read bigger).
  const degrees = new Map<string, number>();
  for (const l of links) {
    degrees.set(l.source, (degrees.get(l.source) ?? 0) + 1);
    degrees.set(l.target, (degrees.get(l.target) ?? 0) + 1);
  }
  const BASE_SIZE: Record<string, number> = {
    p: 9,
    post: 7,
    vp: 7,
    g: 7,
    topic: 6.5,
  };
  // A hub is the one node a reader reads size as a quantity on — "how much is
  // in here" — so it tracks its edge count linearly. The log-damped kind
  // formula below suits leaves, where 2 links vs 8 must not double the dot, but
  // it flattened the hubs into each other: 23 vs 28 members came out 0.4 world
  // units apart, and the root — which reaches the three hubs, never the
  // content, so its degree is 3 — out-sized all of them only because it was
  // pinned. Floor keeps a near-empty hub reading as a hub; ceiling keeps a much
  // larger vault from handing the biggest group a node that swallows the world.
  const CORE_PER_EDGE = 0.75;
  const CORE_FLOOR = 12;
  const CORE_CEIL = 24;
  const hubSize = (deg: number): number =>
    Math.min(CORE_CEIL, Math.max(CORE_FLOOR, CORE_PER_EDGE * deg));

  const visibleNodes = nodes.filter(
    (n) => !(n.id.startsWith("topic:") && !edgeIds.has(n.id)),
  );

  const sizes = new Map<string, number>();
  let biggestHub = CORE_FLOOR;
  for (const n of visibleNodes) {
    if (isRootNode(n.id)) continue;
    const deg = degrees.get(n.id) ?? 0;
    if (n.id.startsWith("core:") || externalHubIds.has(n.id)) {
      const s = hubSize(deg);
      sizes.set(n.id, s);
      if (s > biggestHub) biggestHub = s;
      continue;
    }
    const base = BASE_SIZE[n.id.split(":")[0]] ?? 6.5;
    sizes.set(n.id, base * (1 + 0.18 * Math.log1p(deg)));
  }
  // The root stays the anchor — the layout is built around it — so it sits
  // just above the largest hub rather than at its own degree of 3.
  sizes.set(ROOT_ID, biggestHub + 2);

  const nodesWithSize = visibleNodes.map((n) => ({
    ...n,
    size: Math.round((sizes.get(n.id) ?? 6.5) * 10) / 10,
  }));

  // Community detection — emergent clusters that cut across the fixed
  // track/category taxonomy (e.g. "A/B methodology", "Volta loop").
  // Runs on the explicit structure (related/children/topic) only: lateral
  // `shared` edges and hub `core` edges add connectivity for the layout, but
  // on a graph this small they would collapse the taxonomy into one cluster if
  // they drove the clustering too. Topic edges to the ubiquitous tool hubs
  // (sql, python) are excluded as well — they appear in nearly every project
  // and would otherwise sweep half the graph into a single cluster. They still
  // appear in the layout — just don't shape it. (Cores become singleton
  // communities as a result.)
  const isToolTopicEdge = (l: GraphLink): boolean => {
    if (l.type !== "topic") return false;
    const topicId = l.source.startsWith("topic:") ? l.source : l.target;
    return TOOL_TOPICS.has(topicId.slice("topic:".length));
  };
  const explicitLinks = links.filter(
    (l) => l.type !== "shared" && l.type !== "core" && !isToolTopicEdge(l),
  );
  const communities = detectCommunities(nodesWithSize, explicitLinks);

  // Topic nodes that land in a singleton community (their topic edges to the
  // tool hubs were excluded from clustering) get absorbed into the community
  // of their majority topic-neighbor, so they don't read as separate one-node
  // clusters in community mode.
  const communitySize = new Map<number, number>();
  for (const n of nodesWithSize) {
    const c = communities.get(n.id) ?? 0;
    communitySize.set(c, (communitySize.get(c) ?? 0) + 1);
  }
  const topicNeighbors = new Map<string, string[]>();
  for (const l of links) {
    if (l.type !== "topic") continue;
    const topicId = l.source.startsWith("topic:") ? l.source : l.target;
    const other = l.source.startsWith("topic:") ? l.target : l.source;
    if (!topicNeighbors.has(topicId)) topicNeighbors.set(topicId, []);
    topicNeighbors.get(topicId)!.push(other);
  }
  for (const n of nodesWithSize) {
    if (!n.id.startsWith("topic:")) continue;
    const c = communities.get(n.id) ?? 0;
    if ((communitySize.get(c) ?? 0) > 1) continue;
    const votes = new Map<number, number>();
    for (const nb of topicNeighbors.get(n.id) ?? []) {
      const nc = communities.get(nb);
      if (nc === undefined) continue;
      votes.set(nc, (votes.get(nc) ?? 0) + 1);
    }
    let best = -1;
    let bestN = 0;
    for (const [nc, count] of votes) {
      if (count > bestN) {
        best = nc;
        bestN = count;
      }
    }
    if (best >= 0) communities.set(n.id, best);
  }

  // Resolve per-locale community labels by representative node: find which
  // community each representative landed in, then label every node in it.
  // Keyed by representative so labels survive community renumbering.
  const labelByCommunity = new Map<number, string>();
  for (const [rep, label] of COMMUNITY_LABELS[lang]) {
    const c = communities.get(rep);
    if (c !== undefined && !labelByCommunity.has(c)) {
      labelByCommunity.set(c, label);
    }
  }

  const nodesWithCommunity = nodesWithSize.map((n) => {
    const c = communities.get(n.id) ?? 0;
    return {
      ...n,
      community: c,
      communityLabel: labelByCommunity.get(c) ?? `#${c}`,
    };
  });

  return {
    nodes: nodesWithCommunity,
    links,
  };
}