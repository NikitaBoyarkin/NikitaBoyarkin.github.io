import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { glob } from 'astro/loaders';
import { SOURCE_KINDS, SOURCE_STATUSES, KINDS_NEEDING_URL, LIBRARY_SECTION_IDS } from './lib/source';

/**
 * The card is the hoisted Result (`CLAUDE.md`, Readability conventions; D21 in
 * `docs/prd-readability.md`): STAR is the body skeleton — Situation / Task /
 * Actions / Result — pulled onto the card, so all four letters live in one field.
 * `strict()` rejects a typo'd key instead of silently dropping it; `.min(1)`
 * rejects an empty string as an authoring slip.
 */
const starSchema = z
  .object({
    /* Bounded, because the card prints these. `.min(1)` alone let a 400-char
       Result through and the schema was the only place that could have refused
       it: the longest authored value is 272 characters (`rag`'s Result), so 600
       is headroom, not a limit anyone is near. */
    situation: z.string().min(1).max(600),
    task: z.string().min(1).max(600),
    action: z.string().min(1).max(600),
    result: z.string().min(1).max(600),
  })
  .strict()
  .optional();

const projectSchema = z.object({
  /* 120 characters: the longest authored title is 68 (`crm-experiment-lab`), and
     an 85-character one already wraps to six lines on a 320px card, so the cap
     is where a card name stops being a name. */
  title: z.string().min(1).max(120),
  description: z.string().min(120).max(200),
  hero: z.string(),
  impact: z.array(z.string().min(1).max(300)).default([]),
  /**
   * Scannable receipts for the top of a case, rendered by `ProofStrip`: the
   * headline numbers plus what each one *is* — measured on the data, cited from
   * a source, or derived from a model. Optional, because a number that exists
   * only to fill the strip is worse than an honest absence; a case without it
   * falls back to structural facts (dataset, demo, code, stack).
   */
  proof: z
    .array(
      z.object({
        value: z.string().min(1),
        label: z.string().min(1),
        kind: z.enum(['measured', 'cited', 'derived']).default('measured'),
      }),
    )
    .default([]),
  star: starSchema,
  /* 60 characters per label, 16 labels: the card's chip row clamps to two chips
     plus a `+N` counter, and the longest authored label is 42 characters
     (`Supabase (Postgres + RLS + Edge Functions)`) in `gmv-drop-rca`, the file
     that also carries the most labels (8). A 200-character label has no chip
     that can hold it. */
  tools: z.array(z.string().min(1).max(60)).max(16).default([]),
  /**
   * Provenance of the numbers on the page, as a closed set rather than prose.
   *
   * Almost every case runs on a synthetic dataset the card declares openly, but
   * two of them are built on real UCI Online Retail II rows — `gmv-drop-rca`
   * entirely, `sql` for one case out of its twenty-six — and both were
   * indistinguishable from the synthetic ones in the catalogue, so the strongest
   * evidence in the portfolio read as the weakest. Hence three values, not a
   * boolean: `mixed` exists because `sql` is honestly neither.
   *
   * A closed set is what makes the badge renderable on the card and checkable in
   * a test; a free-text "based on real data" note would drift the moment a case
   * was rewritten. `synthetic` is the default because it is the honest default:
   * a case that says nothing is synthetic until it proves otherwise.
   */
  dataset: z.enum(['synthetic', 'real', 'mixed']).default('synthetic'),
  github: z.url().optional(),
  /**
   * Either an absolute http(s) URL or a site-relative path (`demos/volta/`,
   * `games/`). Not a bare `url()`: most demos are served from this site, and the
   * card branches on `startsWith('http')` to decide whether to prefix the base
   * path. The refinement exists because a host typed without its scheme
   * (`example.org/demos/ab/`) passes a free string, fails the branch, and ships
   * as `/example.org/demos/ab/` — a dead internal link behind a button that
   * looks alive. The rule rejects it at build time instead of linking to it.
   */
  demo: z
    .string()
    .refine((v) => /^https?:\/\//i.test(v) || /^[a-z][a-z0-9-]*\//i.test(v), {
      message:
        'demo must be an absolute http(s) URL or a site-relative path such as "demos/volta/"',
    })
    .optional(),
  /**
   * A static, self-contained diagram served from this site, embedded by
   * `ProjectDiagram`. Deliberately a separate field from `demo`: a board is live,
   * promises figures computed from the project's data and invites the reader to
   * move its controls; a diagram is a build-time artifact with neither. Keeping
   * the two apart in the schema means a mislabeled diagram fails the build
   * instead of shipping a "Live board" caption over a static SVG (B69).
   * Site-relative only — an absolute URL is a third-party page that would not
   * follow the site's three themes.
   */
  diagram: z
    .string()
    .refine((v) => /^diagrams\/[a-z0-9-]+\.html$/i.test(v), {
      message: 'diagram must be a site-relative path such as "diagrams/ab-test.html"',
    })
    .optional(),
  /** The author's own label, kept per locale beside the path so the component
   *  never invents a diagram title from a slug. */
  diagramLabel: z.string().min(1).optional(),
  track: z.enum(['experiments', 'analytics', 'product', 'engineering']).default('analytics'),
  related: z.array(z.string()).default([]),
  children: z.array(z.string()).default([]),
  /** Slugs of shelf notes (`src/content/library/`) whose method this project
   *  applied. The relation is stored here and nowhere else: the source page's
   *  «Applied in» block is computed from this list, so the two sides cannot
   *  drift. `default([])` keeps every project that never carried a source. */
  sources: z.array(z.string()).default([]),
  date: z.coerce.date().optional(),
  updated: z.coerce.date().optional(),
  /** Per-project social/AI preview card (1200×630 raster under public/).
   *  Optional: falling back to Base's shared banner is the default, and an SVG
   *  hero must NOT go here — og:image consumers do not render SVG. */
  ogImage: z.string().optional(),
  faq: z.array(z.object({ question: z.string(), answer: z.string() })).default([]),
  /** The judgement behind the case, rendered by `DecisionBlock` above it.
   *  Optional on purpose: a toolkit or a coursework build made no product
   *  decision, and a fabricated bet is worse than an absent one. See
   *  `src/components/DecisionBlock.astro` for the four labels. */
  bet: z.string().optional(),
  /** The two lines a reader needs before the narrative — what the data shows and
   *  what it says to do — rendered beside the hero by `CaseLead`. Optional on
   *  purpose: the page falls back to `star.result` and `bet`, so a case that has
   *  not authored them renders as it did before this block existed. */
  insight: z.string().optional(),
  recommendation: z.string().optional(),
  failureBar: z.string().optional(),
  rejected: z
    .array(z.object({ option: z.string(), why: z.string(), cost: z.string() }))
    .default([]),
  retro: z.string().optional(),
  draft: z.boolean().default(false),
  private: z.boolean().default(false),
});

const voltaPartSchema = z.object({
  /* Same card, same bounds — see `projectSchema` above for why each one exists. */
  title: z.string().min(1).max(120),
  description: z.string().min(120).max(200),
  part: z.string(),
  order: z.number(),
  layer: z.enum(['core', 'extended', 'market-jobs', 'rat-v2', 'causal']),
  impact: z.array(z.string().min(1).max(300)).default([]),
  star: starSchema,
  tools: z.array(z.string().min(1).max(60)).max(16).default([]),
  charts: z.array(z.string()).default([]),
  github: z.url().optional(),
  draft: z.boolean().default(false),
});

const postSchema = z.object({
  title: z.string(),
  date: z.coerce.date(),
  updated: z.coerce.date().optional(),
  category: z.enum(['decision-log', 'framework', 'guide', 'note']),
  tags: z.array(z.string()).default([]),
  excerpt: z.string(),
  image: z.string().optional(),
  related: z.array(z.string()).default([]),
  keywords: z.array(z.string()).default([]),
  draft: z.boolean().default(false),
});

/**
 * Glossary term (RU/EN). One note per concept; `related` holds internal
 * `/glossary/<slug>/`, `/posts/<slug>/`, `/projects/<slug>/` paths resolved by
 * `src/lib/glossary.ts`. `aka` carries aliases used for backlink matching.
 */
const termSchema = z.object({
  title: z.string(),
  description: z.string().min(60).max(200),
  aka: z.array(z.string()).default([]),
  category: z.enum(['statistics', 'experiment', 'product', 'data', 'business']),
  tags: z.array(z.string()).default([]),
  related: z.array(z.string()).default([]),
  keywords: z.array(z.string()).default([]),
  updated: z.coerce.date().optional(),
  draft: z.boolean().default(false),
});

/**
 * One source on /library/. The tile is built only from verifiable facts — no
 * cover art is fabricated, hence the monogram.
 *
 * Two closed sets replace the single free-text `tag`: `kind` ("what is this?")
 * and `status` ("what is it to me?"). A closed set can be filtered and localised;
 * a free-text tag drifts ("Читаю сейчас" / "Сейчас читаю" / "Reading") with nothing
 * to catch the split.
 *
 * There is deliberately no `href`: where a tile points is the source's own page,
 * computed in `src/lib/library.ts`, so the locale prefix is never authored and
 * cannot land on the wrong branch. `url` is the external source itself, and is
 * required for the kinds that are unfindable by title alone.
 *
 * `strict()` rejects a leftover `tag`/`href` key instead of silently dropping it —
 * that is what makes the content migration below non-optional.
 */
const bookSchema = z
  .object({
    title: z.string().min(1),
    author: z.string().min(1),
    mono: z.string().min(1).max(2),
    kind: z.enum(SOURCE_KINDS),
    status: z.enum(SOURCE_STATUSES),
    url: z.url().optional(),
    order: z.number().default(0),
    draft: z.boolean().default(false),
    /**
     * Catalogue fields. `/library/` splits the one collection into two shelves
     * by `status`: `shelf` is the imported catalogue (154 books, a page each),
     * everything else is the hand-authored methodology shelf with prose and an
     * «Применил в» block. `section` is what tells them apart without a meta
     * flag, and it is also the grouping key the index renders.
     */
    section: z.enum(LIBRARY_SECTION_IDS).optional(),
    /** Site-relative path under `public/` — `withBase()` at the edge, never an
     *  absolute URL, so a sub-path deploy keeps working. */
    cover: z.string().min(1).optional(),
    coverW: z.number().int().positive().optional(),
    coverH: z.number().int().positive().optional(),
  })
  .strict()
  .refine((s) => !KINDS_NEEDING_URL.includes(s.kind) || Boolean(s.url), {
    message: `url is required when kind is ${KINDS_NEEDING_URL.join(' or ')}`,
    path: ['url'],
  })
  .refine(
    (s) => !s.cover || (typeof s.coverW === 'number' && typeof s.coverH === 'number'),
    {
      // A cover without its intrinsic size reflows the grid as it arrives; the
      // import script measures both from the JPEG and writes them together.
      message: 'coverW and coverH are required when cover is set',
      path: ['coverW'],
    },
  );

const projects = defineCollection({
  loader: glob({ base: './src/content/projects', pattern: '**/[^_]*.{md,mdx}' }),
  schema: projectSchema,
});
const projectsEn = defineCollection({
  loader: glob({ base: './src/content/projects-en', pattern: '**/[^_]*.{md,mdx}' }),
  schema: projectSchema,
});
/* The French branch mirrors the RU/EN pair field for field: the same schema, the
   same slugs, and a body that carries the French H2 skeleton (Situation /
   Tâche / Actions / Résultat / Limites / Documentation) that
   `tests/lib/content-skeleton.test.ts` binds. It is authored, not machine
   translated — the case copy is what a French reader judges the work by. */
const projectsFr = defineCollection({
  loader: glob({ base: './src/content/projects-fr', pattern: '**/[^_]*.{md,mdx}' }),
  schema: projectSchema,
});
const voltaParts = defineCollection({
  loader: glob({ base: './src/content/volta-parts', pattern: '**/[^_]*.{md,mdx}' }),
  schema: voltaPartSchema,
});
const voltaPartsEn = defineCollection({
  loader: glob({ base: './src/content/volta-parts-en', pattern: '**/[^_]*.{md,mdx}' }),
  schema: voltaPartSchema,
});
const voltaPartsFr = defineCollection({
  loader: glob({ base: './src/content/volta-parts-fr', pattern: '**/[^_]*.{md,mdx}' }),
  schema: voltaPartSchema,
});
const posts = defineCollection({
  loader: glob({ base: './src/content/posts', pattern: '**/[^_]*.{md,mdx}' }),
  schema: postSchema,
});
const postsEn = defineCollection({
  loader: glob({ base: './src/content/posts-en', pattern: '**/[^_]*.{md,mdx}' }),
  schema: postSchema,
});
const postsFr = defineCollection({
  loader: glob({ base: './src/content/posts-fr', pattern: '**/[^_]*.{md,mdx}' }),
  schema: postSchema,
});
const glossary = defineCollection({
  loader: glob({ base: './src/content/glossary', pattern: '**/[^_]*.{md,mdx}' }),
  schema: termSchema,
});
const glossaryEn = defineCollection({
  loader: glob({ base: './src/content/glossary-en', pattern: '**/[^_]*.{md,mdx}' }),
  schema: termSchema,
});
const glossaryFr = defineCollection({
  loader: glob({ base: './src/content/glossary-fr', pattern: '**/[^_]*.{md,mdx}' }),
  schema: termSchema,
});

// The /about body, one file per locale, authored as .mdx so the copy is
// editable without touching .astro. `title` / `description` / JSON-LD stay on
// the page wrappers — Base consumes them, there is nowhere here to read them.
const aboutSchema = z.object({
  lang: z.enum(['ru', 'en', 'fr']),
});

const library = defineCollection({
  loader: glob({ base: './src/content/library', pattern: '**/[^_]*.{md,mdx}' }),
  schema: bookSchema,
});
const libraryEn = defineCollection({
  loader: glob({ base: './src/content/library-en', pattern: '**/[^_]*.{md,mdx}' }),
  schema: bookSchema,
});
/* The shelf is the one collection whose frontmatter is language-neutral on
   purpose: a book title, its author and the order are the same facts in every
   language, so only the one-line note under the card is authored in French. */
const libraryFr = defineCollection({
  loader: glob({ base: './src/content/library-fr', pattern: '**/[^_]*.{md,mdx}' }),
  schema: bookSchema,
});

const about = defineCollection({
  loader: glob({ base: './src/content/about', pattern: '**/[^_]*.{md,mdx}' }),
  schema: aboutSchema,
});

/**
 * One meetup per note, mirrored across locales by slug. `photo` is a
 * site-relative path under `public/` (`withBase()` at the edge); `description`
 * is the short factual line printed on both the card and the meeting page.
 */
const meetingSchema = z.object({
  title: z.string().min(1),
  date: z.coerce.date(),
  photo: z.string().min(1),
  description: z.string().min(1).max(300),
  draft: z.boolean().default(false),
});

const networking = defineCollection({
  loader: glob({ base: './src/content/networking', pattern: '**/[^_]*.{md,mdx}' }),
  schema: meetingSchema,
});
const networkingEn = defineCollection({
  loader: glob({ base: './src/content/networking-en', pattern: '**/[^_]*.{md,mdx}' }),
  schema: meetingSchema,
});
const networkingFr = defineCollection({
  loader: glob({ base: './src/content/networking-fr', pattern: '**/[^_]*.{md,mdx}' }),
  schema: meetingSchema,
});

/**
 * One certificate per note, mirrored across locales by slug. `certificate` is a
 * site-relative path under `public/` (`withBase()` at the edge, never an
 * absolute URL) — a PDF is a binary download, so `astro:assets` does not touch
 * it. `skills` is the closed-ish badge row: a technique name, not a product, so
 * `SkillIcon.astro` may render no glyph for it and the text is the meaning.
 * The private contest repos behind a course are NOT linked: their remotes carry
 * credentials, so only the tasks are described in the body.
 */
const achievementSchema = z.object({
  title: z.string().min(1).max(120),
  issuer: z.string().min(1).max(120),
  /** Issue/completion date — the date printed on the certificate. */
  date: z.coerce.date(),
  /** One factual line printed on the card and reused as the meta description. */
  description: z.string().min(120).max(300),
  certificate: z.string().min(1),
  /** Intrinsic size of the PNG rendered from the first PDF page, so the image
   *  reserves its box before it loads (no layout shift on the detail page). */
  previewWidth: z.number().int().positive(),
  previewHeight: z.number().int().positive(),
  skills: z.array(z.string().min(1).max(48)).max(16).default([]),
  order: z.number().default(0),
  draft: z.boolean().default(false),
});

const achievements = defineCollection({
  loader: glob({ base: './src/content/achievements', pattern: '**/[^_]*.{md,mdx}' }),
  schema: achievementSchema,
});
const achievementsFr = defineCollection({
  loader: glob({ base: './src/content/achievements-fr', pattern: '**/[^_]*.{md,mdx}' }),
  schema: achievementSchema,
});
const achievementsEn = defineCollection({
  loader: glob({ base: './src/content/achievements-en', pattern: '**/[^_]*.{md,mdx}' }),
  schema: achievementSchema,
});

export const collections = {
  projects,
  'projects-en': projectsEn,
  'projects-fr': projectsFr,
  'volta-parts': voltaParts,
  'volta-parts-en': voltaPartsEn,
  'volta-parts-fr': voltaPartsFr,
  posts,
  'posts-en': postsEn,
  'posts-fr': postsFr,
  glossary,
  'glossary-en': glossaryEn,
  'glossary-fr': glossaryFr,
  library,
  'library-en': libraryEn,
  'library-fr': libraryFr,
  about,
  networking,
  'networking-en': networkingEn,
  'networking-fr': networkingFr,
  achievements,
  'achievements-en': achievementsEn,
  'achievements-fr': achievementsFr,
};
