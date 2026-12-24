import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { projectRank, projectTracks } from "./projects";
import type { Locale } from "./i18n";

/**
 * The /demos/ hub's data layer.
 *
 * Twenty-five standalone boards live under `public/demos/<slug>/index.html`.
 * They are copied verbatim by Astro, so nothing in `src/` knew they existed —
 * the only index they ever had was the dashboard card that linked 23 of them
 * one by one. This module is that index: it scans the directory, reads each
 * board's own `<title>` and `<meta name="description">`, and joins the result to
 * the project that already declares the board in its `demo:` frontmatter.
 *
 * Deliberate properties:
 *
 * 1. **Derived, never listed.** A board that lands on disk appears in the hub
 *    with no edit here. `demo-tokens` still keeps its own explicit slug list on
 *    purpose — that gate covers per-page colour literals and must not go quiet
 *    when a directory appears; this module covers the index, where a missing
 *    board is the failure.
 * 2. **The board's own copy wins.** Every hand-authored board already ships a
 *    Russian `<title>` and a 120–200-char description for search; repeating
 *    them by hand would create a second source that drifts from the page.
 * 3. **Pure Node, no `astro:content`.** The page passes project frontmatter in,
 *    so `bun test` can exercise the scan and the join without Astro.
 * 4. **`other` is a group, not a failure.** Three boards ship without a
 *    `demo:` pointer (`bayesian`, `trino-federation`, `volta-board`); two of
 *    them predate the project that explains them. `DEMO_CASE_OVERRIDES` is the
 *    explicit, reviewable place to say which case a board belongs to — the same
 *    "override map" rule the dashboard contract set for scanned artifacts.
 */

export const DEMO_DIR = "public/demos";
export const OTHER_GROUP_KEY = "other";

/**
 * Boards whose project frontmatter has no `demo:` pointer. Every value is a
 * project slug that exists in `src/content/projects/`; the join is asserted by
 * `tests/lib/demos.test.ts`, so a renamed project breaks the build instead of
 * silently losing the card.
 */
export const DEMO_CASE_OVERRIDES: Record<string, string> = {
  // Peeking / p-value vs Bayesian posterior is the A/B toolkit's own argument.
  bayesian: "ab",
  // The two DuckDB marts are the ClickHouse case's federation companions.
  "trino-federation": "clickhouse",
  // The declarative dbt-charts rendering of the Volta hub's own numbers.
  "volta-board": "volta",
};

/**
 * Boards that ship without a `<meta name="description">` (the build-generated
 * dbt-charts exports). A fallback sentence is written here rather than invented
 * in the card, so the claim is reviewable next to the slug it describes.
 */
export const DEMO_DESCRIPTION_OVERRIDES: Record<string, string> = {
  "trino-federation": "Две витрины DuckDB, соединённые одним federated-запросом Trino.",
};

const OTHER_LABELS = { ru: "Прочее", en: "Other", fr: "Autres" } as const;

/** A demo found on disk. `href` is site-relative and has NOT been through `withBase()`. */
export interface ScannedDemo {
  slug: string;
  title: string;
  description: string;
  href: string;
}

export interface DemoHead {
  title: string | null;
  description: string | null;
}

/** A project that declares (or is assigned) a board. */
export interface DemoCaseRef {
  slug: string;
  title: string;
  track: string;
}

/** The structural slice of a `projects` collection entry the join needs. */
export interface DemoProjectLike {
  id: string;
  data: { demo?: string | null; track: string; title: string };
}

/** One row of the hub: the scan joined to its case and track. */
export interface DemoEntry extends ScannedDemo {
  caseSlug: string | null;
  caseTitle: string | null;
  track: string | null;
}

export interface DemoGroup {
  key: string;
  label: string;
  demos: DemoEntry[];
}

const ENTITIES: Record<string, string> = {
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&#39;": "'",
  "&nbsp;": " ",
};

function decodeEntities(value: string): string {
  return value.replace(/&(?:amp|lt|gt|quot|#39|nbsp);/g, (entity) => ENTITIES[entity] ?? entity);
}

/**
 * The board's own `<title>` and description. Attribute order is not fixed in
 * hand-authored HTML, so both orders are accepted; a board with neither yields
 * `null` rather than an empty string that renders as a blank card.
 */
export function parseDemoHead(html: string): DemoHead {
  const title = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html)?.[1]?.trim() ?? null;
  const description =
    /<meta\s+name=["']description["']\s+content=["']([^"']*)["']/i.exec(html)?.[1] ??
    /<meta\s+content=["']([^"']*)["']\s+name=["']description["']/i.exec(html)?.[1] ??
    null;

  return {
    title: title ? decodeEntities(title) : null,
    description: description ? decodeEntities(description.trim()) : null,
  };
}

/** A repository tail: lowercase kebab with at least one hyphen. */
const REPO_TAIL = /\s+—\s+[a-z0-9]+(?:-[a-z0-9]+)+$/;

/**
 * Some boards carry the repository name in their title
 * (`MRR, воронка и удержание — sql-analytics-case-study`). That tail is a slug,
 * not prose. The test is deliberately narrow: at least one hyphen and no
 * capitals, so a real subtitle survives — `PostHog: … — TaskFlow` and
 * `Посты, форматы и что из этого следует — LinkedIn` keep their product name.
 */
export function cleanDemoTitle(title: string): string {
  return title.replace(REPO_TAIL, "").trim();
}

/** Last-resort display title: `trino-federation` → `Trino Federation`. */
export function deriveTitle(slug: string): string {
  return slug
    .split("-")
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

/**
 * `demos/sql/index.html` → `sql`. Only an in-repo board is joinable; an external
 * `demo:` (the two boards hosted on other GitHub Pages) yields `null`.
 */
export function demoSlugFromFrontmatter(demo: string | null | undefined): string | null {
  if (!demo) return null;
  const match = /^\s*demos\/([^/]+)\/(?:index\.html)?\s*$/i.exec(demo);
  return match ? match[1] : null;
}

/** Every directory under `root` that actually serves a board. */
export function scanDemos(root: string = DEMO_DIR): ScannedDemo[] {
  if (!existsSync(root)) return [];

  return readdirSync(root, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && !entry.name.startsWith("."))
    .flatMap((entry) => {
      const slug = entry.name;
      const file = join(root, slug, "index.html");
      if (!existsSync(file)) return [];

      const head = parseDemoHead(readFileSync(file, "utf8"));
      return [
        {
          slug,
          title: cleanDemoTitle(head.title ?? deriveTitle(slug)),
          description: head.description ?? DEMO_DESCRIPTION_OVERRIDES[slug] ?? "",
          href: `demos/${slug}/`,
        },
      ];
    })
    .sort((a, b) => a.slug.localeCompare(b.slug));
}

/**
 * Board slug → the case it belongs to. Overrides go first so they cover the
 * boards no project points at; frontmatter goes second, so the authored
 * source wins the moment a project gains its own `demo:` pointer and the
 * override can be retired without touching the board.
 */
export function demoCaseMap(
  projects: readonly DemoProjectLike[],
  overrides: Record<string, string> = DEMO_CASE_OVERRIDES,
): Record<string, DemoCaseRef> {
  const cases: Record<string, DemoCaseRef> = {};
  const bySlug = new Map(projects.map((project) => [project.id.replace(/\.md$/, ""), project]));

  const add = (demoSlug: string, projectSlug: string) => {
    const project = bySlug.get(projectSlug);
    if (!project) return;
    cases[demoSlug] = {
      slug: projectSlug,
      title: project.data.title,
      track: project.data.track,
    };
  };

  for (const [demoSlug, projectSlug] of Object.entries(overrides)) add(demoSlug, projectSlug);
  for (const project of projects) {
    const demoSlug = demoSlugFromFrontmatter(project.data.demo);
    if (demoSlug) add(demoSlug, project.id.replace(/\.md$/, ""));
  }

  return cases;
}

/** Join the scan to the cases; a board with no case keeps `null`, never a guess. */
export function attachCases(
  demos: readonly ScannedDemo[],
  cases: Record<string, DemoCaseRef>,
): DemoEntry[] {
  return demos.map((demo) => {
    const found = cases[demo.slug];
    return {
      ...demo,
      caseSlug: found?.slug ?? null,
      caseTitle: found?.title ?? null,
      track: found?.track ?? null,
    };
  });
}

/**
 * Tracks in the site's taxonomy order, then the boards that belong to none.
 * Within a track the portfolio's own `PROJECT_ORDER` wins, so the hub reads in
 * the same sequence as `/projects/`; unassigned boards sort by slug.
 */
export function groupDemos(demos: readonly DemoEntry[], lang: Locale = "ru"): DemoGroup[] {
  const rank = (demo: DemoEntry) =>
    demo.caseSlug ? projectRank(demo.caseSlug) : Number.MAX_SAFE_INTEGER;
  const inGroup = (track: string | null) =>
    demos
      .filter((demo) => demo.track === track)
      .sort((a, b) => rank(a) - rank(b) || a.slug.localeCompare(b.slug));

  const groups = projectTracks(lang)
    .map(({ key, label }) => ({ key, label, demos: inGroup(key) }))
    .filter((group) => group.demos.length > 0);

  const other = inGroup(null);
  if (other.length) groups.push({ key: OTHER_GROUP_KEY, label: OTHER_LABELS[lang], demos: other });

  return groups;
}

/**
 * Card copy for the EN and FR mirrors of `/demos/`, keyed by the exact slug
 * returned by `scanDemos()`. The RU hub keeps the board's own `<title>` and
 * `<meta name="description">` verbatim, as described at the top of this module;
 * the two translated hubs cannot read Russian prose off the boards, so their
 * equivalents live here next to the scan that owns the slug list.
 *
 * Every figure, tool name and acronym matches the board's own copy. Boards
 * whose title/description is already English stay as-is (`\u202f` in French
 * copy is the narrow no-break space before `:`, `?` and `!`).
 */
export interface DemoLocaleCopy {
  title: string;
  description: string;
}

export const DEMO_COPY: Record<string, { en: DemoLocaleCopy; fr: DemoLocaleCopy }> = {
  ab: {
    en: {
      title: "A/B Test: SRM, Effect and Power",
      description:
        "Interactive A/B test breakdown: SRM against the 50/50 split, effect with confidence interval, and power at different α.",
    },
    fr: {
      title: "Test A/B\u202f: SRM, effet et puissance",
      description:
        "Décomposition interactive d’un test A/B\u202f: SRM par rapport au partage 50/50, effet avec intervalle de confiance et puissance pour différents α.",
    },
  },
  airflow: {
    en: {
      title: "Airflow: DAGs, Runs and DQ Gate",
      description:
        "Reporting platform DAG on Airflow 3: the daily_sales_report run through fetch → validate → write → record_metrics and the DQ gate.",
    },
    fr: {
      title: "Airflow\u202f: DAG, exécutions et contrôle DQ",
      description:
        "DAG de la plateforme de rapports sur Airflow 3\u202f: l’exécution daily_sales_report étape par étape fetch → validate → write → record_metrics et le contrôle DQ.",
    },
  },
  bayesian: {
    en: {
      title: "Peeking at p-value vs Bayesian Posterior",
      description:
        "Peeking in an A/B test: p-value catches false significance at every look, while the Bayesian PoD posterior converges smoothly.",
    },
    fr: {
      title: "Peeking de la p-value vs posterior bayésien",
      description:
        "Peeking dans un test A/B\u202f: la p-value saisit une fausse significativité à chaque regard, tandis que le posterior bayésien PoD converge en douceur.",
    },
  },
  causal: {
    en: {
      title: "Uplift: Who to Target and What Is Being Estimated",
      description:
        "Uplift on 20,000 users: how the choice of scorer and reach threshold changes who gets targeted and which effect is estimated.",
    },
    fr: {
      title: "Uplift\u202f: qui cibler et ce qui est estimé",
      description:
        "Uplift sur 20 000 utilisateurs\u202f: comment le choix du scoreur et du seuil de couverture change qui est ciblé et quel effet est estimé.",
    },
  },
  churn: {
    en: {
      title: "Churn Scoring: Contact Threshold",
      description:
        "LightGBM churn scoring: the contact threshold slider shows campaign reach, share of churners caught, and the cost of an error.",
    },
    fr: {
      title: "Scoring du churn\u202f: seuil de contact",
      description:
        "Scoring du churn avec LightGBM\u202f: le curseur du seuil de contact montre la couverture de la campagne, la part des partants rattrapés et le coût d’une erreur.",
    },
  },
  cohort: {
    en: {
      title: "Cohort Retention Matrix",
      description:
        "Cohort retention matrix: monthly cohorts as rows, M0–M6 as columns, empty cells on the right are the future.",
    },
    fr: {
      title: "Matrice de rétention par cohorte",
      description:
        "Matrice de rétention par cohorte\u202f: cohortes mensuelles en lignes, M0–M6 en colonnes, les cellules vides à droite représentent le futur.",
    },
  },
  garden: {
    en: {
      title: "Garden Structure: Notes, Glossary and Links — Digital Garden",
      description:
        "This site's structure as a knowledge graph: notes, glossary terms and their links, computed from the repository's content.",
    },
    fr: {
      title: "Structure du jardin\u202f: notes, glossaire et liens — digital garden",
      description:
        "La structure de ce site comme graphe de connaissances\u202f: notes, termes du glossaire et leurs liens, calculés à partir du contenu du dépôt.",
    },
  },
  linkedin: {
    en: {
      title: "Posts, Formats and What Follows — LinkedIn",
      description:
        "A year of LinkedIn content: 49 posts, 50,101 impressions, ER 1.71% — post formats and what follows from them.",
    },
    fr: {
      title: "Posts, formats et ce qui en découle — LinkedIn",
      description:
        "Une année de contenu LinkedIn\u202f: 49 posts, 50 101 impressions, ER 1,71 % — formats de posts et ce qui en découle.",
    },
  },
  ml: {
    en: {
      title: "Churn Model Comparison and Customer Clusters",
      description:
        "Churn model comparison on 800 customers and customer clusters: model metrics alongside segment profiles.",
    },
    fr: {
      title: "Comparaison des modèles de churn et clusters de clients",
      description:
        "Comparaison des modèles de churn sur 800 clients et clusters de clients\u202f: métriques des modèles à côté des profils de segments.",
    },
  },
  posthog: {
    en: {
      title: "PostHog: Funnel, Retention, A/B Test — TaskFlow",
      description:
        "PostHog on the TaskFlow snapshot: activation funnel by signup method, retention of 14 cohorts, and an onboarding A/B test.",
    },
    fr: {
      title: "PostHog\u202f: entonnoir, rétention, test A/B — TaskFlow",
      description:
        "PostHog sur l’instantané TaskFlow\u202f: entonnoir d’activation par méthode d’inscription, rétention de 14 cohortes et test A/B d’onboarding.",
    },
  },
  promo: {
    en: {
      title: "Promo Margin Lab — dashboard (static render)",
      description:
        "Offline retail promo economics: lift, cannibalization, margin, and the discount depth ceiling — static dashboard render.",
    },
    fr: {
      title: "Promo Margin Lab — tableau de bord (rendu statique)",
      description:
        "Économie des promos en retail physique\u202f: lift, cannibalisation, marge et plafond de profondeur de remise — rendu statique du tableau de bord.",
    },
  },
  python: {
    en: {
      title: "Dataset Profile, Missing Values, Distributions, Segments — Python Analytics",
      description:
        "EDA on a synthetic dataset: column profile, missing values, distributions, and segments — what is visible before modeling.",
    },
    fr: {
      title: "Profil du jeu de données, valeurs manquantes, distributions, segments — python analytics",
      description:
        "EDA sur un jeu de données synthétique\u202f: profil des colonnes, valeurs manquantes, distributions et segments — ce qui se voit avant la modélisation.",
    },
  },
  rag: {
    en: {
      title: "RAG Evaluation: Retrieval and Generation",
      description:
        "Two-layer RAG evaluation: retrieval recall@k and answer faithfulness on 20 labeled questions over a 12-document corpus.",
    },
    fr: {
      title: "Évaluation RAG\u202f: recherche et génération",
      description:
        "Évaluation RAG en deux couches\u202f: recall@k de la recherche et fidélité des réponses sur 20 questions annotées portant sur un corpus de 12 documents.",
    },
  },
  rfm: {
    en: {
      title: "RFM Segment Map",
      description:
        "5×5 RFM segment map by recency and frequency: each cell holds a segment, an action, and a monetary refinement.",
    },
    fr: {
      title: "Carte des segments RFM",
      description:
        "Carte des segments RFM 5×5 par récence et fréquence\u202f: chaque cellule contient un segment, une action et un complément sur le montant des achats.",
    },
  },
  "sales-calls": {
    en: {
      title: "AI Calling Funnel by Bot Step",
      description:
        "AI calling funnel across 11,486 records: four bot script steps and the point where contact with the customer is lost.",
    },
    fr: {
      title: "Entonnoir des appels par IA selon les étapes du bot",
      description:
        "Entonnoir des appels par IA sur 11 486 enregistrements\u202f: quatre étapes du script du bot et le point où le contact avec le client est perdu.",
    },
  },
  scrolly: {
    en: {
      title: "Scrollytelling: 10 Story Chapters and Their Figures",
      description:
        "Structural map of a scrollytelling story: 10 chapters and the figure each one reveals — not a numeric report.",
    },
    fr: {
      title: "Scrollytelling\u202f: 10 chapitres de l’histoire et leurs figures",
      description:
        "Carte structurelle d’une histoire en scrollytelling\u202f: 10 chapitres et la figure que chacun révèle — pas un rapport numérique.",
    },
  },
  "serp-rank": {
    en: {
      title: "Position Bias: Naive and Unbiased CTR",
      description:
        "Position bias in search: naive CTR vs CTR recovered via IPW, and the divergence between relevance and revenue.",
    },
    fr: {
      title: "Biais de position\u202f: CTR naïf et CTR corrigé",
      description:
        "Biais de position dans la recherche\u202f: CTR naïf contre CTR reconstruit par IPW et divergence entre pertinence et chiffre d’affaires.",
    },
  },
  site: {
    en: {
      title: "Site Engineering Health: Pages, Weight, Lighthouse, Tests",
      description:
        "Engineering health of this site: pages in dist, bundle weight, Lighthouse history, and test coverage — all local.",
    },
    fr: {
      title: "Santé technique du site\u202f: pages, poids, Lighthouse, tests",
      description:
        "Santé technique de ce site\u202f: pages dans dist, poids du bundle, historique Lighthouse et couverture des tests — tout en local.",
    },
  },
  sql: {
    en: {
      title: "MRR, Funnel and Retention",
      description:
        "Three dbt models on 2024 data: MRR movement, an 80,000-session funnel with step-by-step drop-off, and retention of six cohorts.",
    },
    fr: {
      title: "MRR, entonnoir et rétention",
      description:
        "Trois modèles dbt sur les données 2024\u202f: évolution du MRR, entonnoir de 80 000 sessions avec drop-off par étape et rétention de six cohortes.",
    },
  },
  streamlit: {
    en: {
      title: "Streamlit App: Product Analytics KPI Board",
      description:
        "Snapshot of the Streamlit app: product analytics KPI board on 8,000 users — MRR, growth, retention, conversion.",
    },
    fr: {
      title: "Application Streamlit\u202f: tableau de bord KPI d’analytique produit",
      description:
        "Instantané de l’application Streamlit\u202f: tableau de bord KPI d’analytique produit sur 8 000 utilisateurs — MRR, croissance, rétention, conversion.",
    },
  },
  supabase: {
    en: {
      title: "Marts, Metrics and Funnel",
      description:
        "Analytics on Supabase Postgres: eight views in the analytics schema compute funnel, retention, MRR and DAU — the dashboard only reshapes them.",
    },
    fr: {
      title: "Marts, métriques et entonnoir",
      description:
        "Analytique sur Supabase Postgres\u202f: huit vues du schéma analytics calculent entonnoir, rétention, MRR et DAU — le tableau de bord ne fait que les remettre en forme.",
    },
  },
  telegram: {
    en: {
      title: "Telegram Report Pipeline",
      description:
        "Weekly Telegram report pipeline: five stages from schedule to delivery, with details on block hover.",
    },
    fr: {
      title: "Pipeline de rapport Telegram",
      description:
        "Pipeline du rapport hebdomadaire Telegram\u202f: cinq étapes, de la planification à la livraison, avec détails au survol de chaque bloc.",
    },
  },
  "trino-federation": {
    en: {
      title: "Trino federation / two DuckDB marts",
      description: "Two DuckDB marts joined by a single federated Trino query.",
    },
    fr: {
      title: "Trino federation / two DuckDB marts",
      description: "Deux marts DuckDB reliés par une seule requête fédérée Trino.",
    },
  },
  volta: {
    en: {
      title: "Volta Neobank — Product Analytics Portfolio",
      description:
        "Zero-install product analytics board for the Volta neobank portfolio: funnel, A/B, retention, causal DiD, segmentation, JTBD.",
    },
    fr: {
      title: "Volta Neobank — Product Analytics Portfolio",
      description:
        "Tableau d’analytique produit sans installation pour le portfolio de la néobanque Volta\u202f: entonnoir, A/B, rétention, DiD causal, segmentation, JTBD.",
    },
  },
  "volta-board": {
    en: {
      title: "Volta Neobank — core analytics",
      description:
        "Volta Neobank core analytics board: onboarding funnel, KYC A/B test, retention, DiD causal check and segmentation, built with dbt Charts.",
    },
    fr: {
      title: "Volta Neobank — analytique de base",
      description:
        "Tableau d’analytique de base de Volta Neobank\u202f: entonnoir d’onboarding, test A/B KYC, rétention, vérification causale DiD et segmentation, construit avec dbt Charts.",
    },
  },
};

/** Replace the board's Russian card copy on EN/FR hubs; RU keeps the scan verbatim. */
export function localizeDemos(demos: readonly DemoEntry[], lang: Locale): DemoEntry[] {
  if (lang === "ru") return demos as DemoEntry[];

  return demos.map((demo) => {
    const copy = DEMO_COPY[demo.slug]?.[lang];
    return copy ? { ...demo, title: copy.title, description: copy.description } : demo;
  });
}
