// Dev-only: which file on disk renders a given route.
//
// `DevSourcePanel.astro` shows the answer so the path of whatever page is open
// can be copied in one click and handed to an editor, a shell or an agent.
// Nothing here runs in a production build — the only caller sits inside an
// `import.meta.env.DEV` branch, which Astro folds to `false` at build time — so
// `node:fs` never reaches `dist/`.
//
// Two passes, in this order:
//   1. `src/pages/**` — one URL per non-dynamic `.astro` file;
//   2. content collections — the markdown/mdx body, keyed by the URL the
//      collection's own route generates. Content wins where both exist: for
//      `/about/` the `.mdx` body is the file you edit, not the `.astro` wrapper.
//
// Dynamic routes (`[slug].astro`, `[...page].astro`) are skipped — their URL is
// not derivable from the filename. Each of them renders a collection entry,
// which pass 2 covers instead, so nothing is lost except listing pages.
import { readdirSync } from 'node:fs';
import path from 'node:path';

export interface DevSource {
  /** Absolute path — what you paste into an editor, a shell or an agent. */
  abs: string;
  /** Repo-relative path — what the panel prints, short enough to read. */
  rel: string;
}

/**
 * Collection directory -> URL prefix. The same pairing `CONTENT_SOURCES` in
 * `astro.config.mjs` uses for sitemap `lastmod`, so the two can never disagree
 * about where a collection is published.
 */
const COLLECTION_ROUTES: ReadonlyArray<readonly [string, string]> = [
  ['src/content/projects', '/projects'],
  ['src/content/projects-en', '/en/projects'],
  ['src/content/volta-parts', '/projects/volta'],
  ['src/content/volta-parts-en', '/en/projects/volta'],
  ['src/content/posts', '/posts'],
  ['src/content/posts-en', '/en/posts'],
  ['src/content/glossary', '/glossary'],
  ['src/content/glossary-en', '/en/glossary'],
  ['src/content/library', '/library'],
  ['src/content/library-en', '/en/library'],
];

/** The `/about` body: one file per locale, and the only collection with fixed ids. */
const FIXED_ROUTES: ReadonlyArray<readonly [string, string]> = [
  ['src/content/about/ru.mdx', '/about'],
  ['src/content/about/en.mdx', '/en/about'],
];

const posix = (p: string) => p.split(path.sep).join('/');

/** Every `md`/`mdx`/`astro` file under `dir`, repo-relative. `_`-prefixed names
 *  (drafts, partials) are private to the collection they sit in. */
function walk(dir: string, found: string[] = []): string[] {
  let entries;
  try {
    entries = readdirSync(dir, { withFileTypes: true });
  } catch {
    // A collection that does not exist yet is not an error.
    return found;
  }
  for (const entry of entries) {
    if (entry.name.startsWith('_')) continue;
    const rel = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(rel, found);
    else if (/\.(md|mdx|astro)$/.test(entry.name)) found.push(posix(rel));
  }
  return found;
}

/** `/projects/ab/`, `/projects/ab` and `/projects/ab#top` are one route; `/` stays `/`. */
export function normalizeRoute(pathname: string): string {
  const bare = (pathname.split(/[?#]/)[0] ?? '').replace(/\/{2,}/g, '/');
  const trimmed = bare.replace(/\/+$/, '');
  return trimmed === '' ? '/' : trimmed;
}

function buildRoutes(): Map<string, string> {
  const routes = new Map<string, string>();

  // Pass 1 — static pages. `foo/index.astro` is the directory itself.
  for (const rel of walk('src/pages')) {
    if (!rel.endsWith('.astro') || rel.includes('[')) continue;
    const url = rel
      .replace(/^src\/pages/, '/')
      .replace(/\.astro$/, '')
      .replace(/\/index$/, '');
    routes.set(normalizeRoute(url), rel);
  }

  // Pass 2 — collection entries, overriding a page wrapper where both exist.
  for (const [dir, prefix] of COLLECTION_ROUTES) {
    for (const rel of walk(dir)) {
      if (!/\.(md|mdx)$/.test(rel)) continue;
      const slug = path.basename(rel).replace(/\.(md|mdx)$/, '');
      routes.set(normalizeRoute(`${prefix}/${slug}`), rel);
    }
  }

  for (const [rel, route] of FIXED_ROUTES) routes.set(route, rel);

  return routes;
}

let routes: Map<string, string> | null = null;

/** Source file behind `pathname`, or `null` for an unmapped route (endpoints,
 *  redirects, dynamic listing pages). Dev only. */
export function sourceForPath(pathname: string): DevSource | null {
  routes ??= buildRoutes();
  const route = normalizeRoute(pathname);
  let rel = routes.get(route);

  // A file created since the map was built is not in it, and Astro's dev server
  // reloads the content module without re-running this one. One rebuild on a
  // miss keeps a fresh `src/content/projects/x.md` findable until a restart;
  // a genuine miss (an endpoint, a 404) pays a single directory walk.
  if (!rel) {
    routes = buildRoutes();
    rel = routes.get(route);
  }

  return rel ? { abs: path.join(process.cwd(), rel), rel } : null;
}
