/**
 * Build-time half of the homepage graph: the real cross-links between content
 * sections, plus the geometry they feed.
 *
 * `rpg-graph.ts` stays pure; this file is the layer that reads collections (the
 * same split as `graph.ts` / `graph-data.ts` and `link-index` /
 * `link-index-data`). The weights come from the site's own link index, so an
 * edge labelled «N перекрёстных ссылок» is a count, never a claim.
 */
import type { Locale, NodeKind } from './link-index';
import { getLinkIndex } from './link-index-data';
import {
  GRAPH_NODES,
  edgePairKey,
  layoutSectionGraph,
  sortEdges,
  structuralEdges,
  type SectionEdge,
  type SectionPoint,
} from './rpg-graph';
import type { SectionKey } from './sections';

/** Content kind → the section a reader meets it in. Volta parts are case pages
 *  under `/projects/volta/`, so they count as projects. */
const KIND_SECTION: Record<NodeKind, SectionKey> = {
  project: 'projects',
  part: 'projects',
  post: 'writing',
  glossary: 'glossary',
  library: 'library',
};

export interface SectionGraphData {
  points: SectionPoint[];
  edges: SectionEdge[];
}

const cache = new Map<Locale, Promise<SectionGraphData>>();

/** Memoised per locale: the page and the JSON payload built from it ask twice. */
export function getSectionGraph(lang: Locale): Promise<SectionGraphData> {
  let pending = cache.get(lang);
  if (!pending) {
    pending = build(lang);
    cache.set(lang, pending);
  }
  return pending;
}

async function build(lang: Locale): Promise<SectionGraphData> {
  const declared = structuralEdges();
  const declaredPairs = new Set(declared.map((edge) => edgePairKey(edge.from, edge.to)));

  const index = await getLinkIndex(lang);
  /** section pair → the unique directed node pairs that cross it. A set, so a
   *  reciprocal link (A names B, B names A) counts once. */
  const crosses = new Map<string, Set<string>>();
  for (const [fromId, refs] of Object.entries(index.outgoing)) {
    const fromNode = index.nodes[fromId];
    if (!fromNode) continue;
    const fromSection = KIND_SECTION[fromNode.kind];
    if (!fromSection) continue;
    for (const ref of refs) {
      const toSection = KIND_SECTION[ref.kind];
      if (!toSection || toSection === fromSection) continue;
      const pair = edgePairKey(fromSection, toSection);
      const set = crosses.get(pair) ?? new Set<string>();
      set.add([fromId, ref.id].sort().join('>'));
      crosses.set(pair, set);
    }
  }

  const largest = Math.max(1, ...[...crosses.values()].map((set) => set.size));
  const derived: SectionEdge[] = [];
  for (const [pair, ids] of crosses) {
    // A declared edge already says why these two are connected; a second line
    // between the same nodes would only say it twice.
    if (declaredPairs.has(pair)) continue;
    const [from, to] = pair.split('|') as [SectionKey, SectionKey];
    if (!GRAPH_NODES.includes(from) || !GRAPH_NODES.includes(to)) continue;
    derived.push({
      from,
      to,
      kind: 'link',
      weight: 0.45 + (0.5 * Math.log1p(ids.size)) / Math.log1p(largest),
      why: {
        ru: `${ids.size} перекрёстных ссылок между записями`,
        en: `${ids.size} cross-links between entries`,
        fr: `${ids.size} liens croisés entre les entrées`,
      },
    });
  }

  const edges = sortEdges([...declared, ...derived]);
  return { points: layoutSectionGraph(edges), edges };
}
