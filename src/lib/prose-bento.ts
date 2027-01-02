/**
 * Cuts a rendered article body into the cells of the prose bento.
 *
 * The four reading surfaces (post, case, glossary term, library source) all
 * render one continuous Markdown column. The owner's call in 2027-01 is that the
 * column becomes a board of cards: every H2 run is one cell, so a reader scans
 * an article the way they scan the homepage instead of scrolling a wall.
 *
 * Why a hast plugin and not a stylesheet: the boundary between cards is "the
 * element before the next `h2`", and CSS cannot group a heading with the
 * siblings that follow it (`:has()` selects, it does not reparent). Doing it on
 * the rendered tree also means every word still ships in the HTML — the cards
 * are markup, not a client-side fold.
 *
 * Runs on the `after` phase, i.e. after `case-sections-hast.ts` has folded a
 * case body into tab panels, so a case section becomes a card *inside* its
 * panel rather than the panel being re-cut. `bentoContainers` therefore treats
 * the panel as the container when one is present.
 *
 * Span is decided by content, never by position, so the same section keeps the
 * same width when an article is edited:
 * - a run holding a table, code block, figure or a wide embed needs the frame
 *   and spans all twelve columns;
 * - the lead run (everything before the first `h2`: the page heading and the
 *   standfirst) also spans twelve, because a two-column lead would push the
 *   standfirst next to nothing;
 * - everything else spans six, which lands a paragraph at ~56ch inside a
 *   1180px frame — inside the 45–75ch band the 66ch rule exists to hold.
 */
import type { HastNode, HastPluginDefinition, PluginFactoryContext } from 'satteri';

/**
 * The collections the board applies to. `localizeContentLinks` and the case
 * plugin key off paths for the same reason: the factory runs before any node
 * exists, so the file is the only thing that knows which surface is compiling.
 */
const TARGET_COLLECTIONS =
  /\/src\/content\/(?:posts|posts-en|posts-fr|glossary|glossary-en|glossary-fr|library|library-en|library-fr|projects|projects-en|projects-fr|volta-parts|volta-parts-en|volta-parts-fr)\//;

/** A block that only fits the frame, never half of it. */
const WIDE_TAGS = new Set(['table', 'pre', 'iframe', 'figure', 'picture', 'video', 'svg', 'canvas']);

/** Embeds authored as raw HTML in a body carry a class, not a tag. */
const WIDE_CLASS = /(?:^|\s)(?:chart|charts|demo|project-diagram|diagram|board|table-wrap)(?:[-_a-z0-9]*)(?:\s|$)/;

export type BentoSpan = 'lead' | 'wide' | 'half';

/** Structural subset of a hast node this module reads. */
export interface BlockLike {
  type?: string;
  tagName?: string;
  properties?: Record<string, unknown>;
  children?: BlockLike[];
  value?: string;
}

export interface BentoRun<T extends BlockLike = BlockLike> {
  span: BentoSpan;
  nodes: T[];
}

const isElement = (node: BlockLike, tagName: string): boolean =>
  node.type === 'element' && node.tagName === tagName;

const isBlank = (node: BlockLike): boolean =>
  node.type === 'text' && (node.value ?? '').trim() === '';

function classesOf(node: BlockLike): string {
  const raw = node.properties?.className;
  if (Array.isArray(raw)) return raw.join(' ');
  if (typeof raw === 'string') return raw;
  return '';
}

/** A raw-HTML block: its tag is in the source text, not in `tagName`. */
const RAW_WIDE = new RegExp(
  `<\\s*(?:table|pre|iframe|figure|video|canvas|svg|picture)\\b|<\\s*div[^>]*class="[^"]*\\b(?:chart|charts|demo|project-diagram|diagram|board|table-wrap)[-_a-z0-9]*`,
  'i',
);

/** True when the run needs the full frame: a table, a code block, a wide embed. */
export function needsFullFrame(nodes: BlockLike[]): boolean {
  return nodes.some((node) => {
    if (node.type === 'raw') return RAW_WIDE.test(node.value ?? '');
    if (node.type !== 'element') return false;
    if (node.tagName && WIDE_TAGS.has(node.tagName)) return true;
    return WIDE_CLASS.test(classesOf(node));
  });
}

/**
 * Splits a body's top-level blocks into one run per `h2`. The first run is the
 * lead whatever it opens with — an article's opening card is its statement, so
 * it takes the full width and the accent hairline even when the body starts on
 * a heading. Blank text nodes are dropped: they would become a card's first
 * child and take its `:first-child` slot.
 *
 * `packRuns` then closes every row: a full-width run that would start under a
 * half-taken row promotes the run before it to full width. The alternative was
 * an empty half-cell — a hole the width of a card, which reads as a broken grid
 * rather than a board. Reading order is untouched; only two spans change.
 */
export function splitRuns<T extends BlockLike>(children: T[]): BentoRun<T>[] {
  const runs: BentoRun<T>[] = [];
  let current: T[] = [];

  const flush = () => {
    const nodes = current.filter((node) => !isBlank(node));
    if (nodes.length > 0) {
      const span: BentoSpan =
        runs.length === 0 ? 'lead' : needsFullFrame(nodes) ? 'wide' : 'half';
      runs.push({ span, nodes });
    }
    current = [];
  };

  for (const node of children) {
    if (isElement(node, 'h2')) flush();
    current.push(node);
  }
  flush();
  return packRuns(runs);
}

/** Closes the board's rows: no full-width cell may leave a half-taken row behind. */
export function packRuns<T extends BlockLike>(runs: BentoRun<T>[]): BentoRun<T>[] {
  let pendingHalf = -1;
  runs.forEach((run, i) => {
    if (run.span === 'half') {
      // A second half closes the row; a lone half stays pending.
      pendingHalf = pendingHalf === -1 ? i : -1;
      return;
    }
    if (pendingHalf !== -1) runs[pendingHalf].span = 'wide';
    pendingHalf = -1;
  });
  // A trailing lone half is fine: it ends the article, it does not gap a row.
  return runs;
}

const className = (span: BentoSpan): string[] => [
  'prose-card',
  ...(span === 'lead' ? ['prose-card--lead'] : []),
  ...(span === 'wide' ? ['prose-card--wide'] : []),
];

function element(tagName: string, properties: Record<string, unknown>, children: BlockLike[]): HastNode {
  return { type: 'element', tagName, properties, children } as unknown as HastNode;
}

function board(runs: BentoRun[]): HastNode {
  return element(
    'div',
    { className: ['prose-bento'] },
    runs.map((run) => element('section', { className: className(run.span) }, run.nodes)),
  );
}

/**
 * Where the cards go: the root itself, or — on a case page — each tab panel the
 * case plugin already cut, since the panels are the body's containers by then.
 */
export function bentoContainers(root: BlockLike): BlockLike[] {
  const children = root.children ?? [];
  const panels = children.filter(
    (node) => node.type === 'element' && classesOf(node).split(/\s+/).includes('section-panel'),
  );
  return panels.length > 0 ? panels : [root];
}

/** Factory for Sätteri's `hastPlugins`. */
export function proseBento() {
  return (ctx: PluginFactoryContext): HastPluginDefinition | false => {
    if (ctx.sourceFormat !== 'markdown' && ctx.sourceFormat !== 'mdx') return false;
    const pathname = (ctx.fileURL?.pathname ?? '').split('\\').join('/');
    if (!TARGET_COLLECTIONS.test(pathname)) return false;

    return {
      name: 'prose-bento',
      after(root, c) {
        for (const container of bentoContainers(root as unknown as BlockLike)) {
          const children = (container.children ?? []) as HastNode[];
          if (children.length === 0) continue;
          const runs = splitRuns(children as unknown as BlockLike[]);
          if (runs.length === 0) continue;
          c.setField(container as unknown as HastNode, 'children', [board(runs)] as never);
        }
      },
    };
  };
}
