// Build-time inventory of the French route tree, so a RU page that has a
// French twin can advertise it without every RU template hand-authoring a
// third `alternates` entry. EN and FR pages already pass explicit three-way
// alternates; only RU pages still use the pre-French `counterpartHref` pair.
//
// The static routes come from the filesystem (one glob, no hand list), and the
// dynamic ones from the same loaders/collections their getStaticPaths use — a
// French URL is emitted only when that route actually builds.
import { getCollection } from 'astro:content';
import { loadAchievements, slugOf as achievementSlug } from './achievements';
import { loadSources, slugOf as sourceSlug } from './library';
import { loadPosts, PER_PAGE } from './posts';
import { withBase } from './path';
import { TOPICS } from './topics';

const STATIC_FR_ROUTES = Object.keys(import.meta.glob('/src/pages/fr/**/*.astro'))
  .filter((key) => !key.includes('['))
  .map((key) => {
    const rel = key.slice('/src/pages/fr/'.length).replace(/\.astro$/, '');
    const clean = rel.replace(/(?:^|\/)index$/, '');
    return `fr/${clean}${clean ? '/' : ''}`;
  });

let cached: Promise<Set<string>> | undefined;

/** Site-relative French paths without the base prefix, with a trailing slash. */
export function frRoutes(): Promise<Set<string>> {
  cached ??= buildFrRoutes();
  return cached;
}

async function buildFrRoutes(): Promise<Set<string>> {
  const routes = new Set(STATIC_FR_ROUTES);
  const add = (prefix: string, slugs: Iterable<string>) => {
    for (const slug of slugs) routes.add(`fr/${prefix}${slug}/`);
  };
  const mdSlug = (id: string) => id.replace(/\.md$/, '');

  add('achievements/', (await loadAchievements('fr')).map((a) => achievementSlug(a.id)));
  add(
    'glossary/',
    (await getCollection('glossary-fr', (t) => !t.data.draft)).map((t) => mdSlug(t.id)),
  );
  add('library/', (await loadSources('fr')).map((s) => sourceSlug(s.id)));
  add(
    'networking/',
    (await getCollection('networking-fr', (m) => !m.data.draft)).map((m) => mdSlug(m.id)),
  );
  add(
    'posts/',
    (await getCollection('posts-fr', (p) => !p.data.draft)).map((p) => mdSlug(p.id)),
  );
  add(
    'projects/',
    (await getCollection('projects-fr', (p) => !p.data.draft)).map((p) => mdSlug(p.id)),
  );
  add(
    'projects/volta/',
    (await getCollection('volta-parts-fr', (p) => !p.data.draft)).map((p) => p.data.part),
  );
  const writingPages = Math.ceil((await loadPosts('posts-fr')).length / PER_PAGE);
  for (let page = 1; page <= writingPages; page++) {
    routes.add(page === 1 ? 'fr/writing/' : `fr/writing/${page}/`);
  }
  // Dynamic FR page families whose getStaticPaths do not come from a content
  // collection. `STATIC_FR_ROUTES` above covers every .astro file without a
  // bracket, so only these parameterised routes need naming here.
  routes.add('fr/notes/');
  routes.add('fr/notes/guides/');
  routes.add('fr/topics/');
  for (const topic of TOPICS) routes.add(`fr/topics/${topic.key}/`);
  routes.add('fr/dev/break-catalogue/');
  for (const state of ['worst', 'empty', 'one', 'many']) {
    routes.add(`fr/dev/break-catalogue/${state}/`);
  }

  return routes;
}

/** Map an EN counterpart href to the French twin, or `undefined` if none builds. */
export async function frAlternateFromEn(enHref: string): Promise<string | undefined> {
  const base = import.meta.env.BASE_URL.replace(/^\/+|\/+$/g, '');
  const path = enHref.replace(/^https?:\/\/[^/]+/, '').replace(/^\/+/, '');
  const withoutBase = base && path.startsWith(`${base}/`) ? path.slice(base.length + 1) : path;
  const frPath = withoutBase.replace(/^en(?=\/)/, 'fr');
  return (await frRoutes()).has(frPath) ? withBase(frPath) : undefined;
}
