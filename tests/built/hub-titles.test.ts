// Index/hub pages carry their title in the breadcrumb trail, never as a body
// `<h1>` (owner's decision, 2027-01-02): the trail's current-page crumb is the
// only place the page name appears, so a page that lost its crumb lost its name.
//
// This binds the whole set at once — a page re-added with `<h1 class="page-title">`
// or a trail that silently renders nothing both go red here rather than only on
// the one route a per-page test happens to cover.
//
// Requires `bun run build` first (reads dist/*.html).

import { describe, it, expect, beforeAll } from 'bun:test';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const DIST = resolve(__dirname, '../../dist');

/** [route, title per locale] — the trail labels are page titles now, not menu
 *  names, so the long ones (`talks`, `explorer`, `graph`) are asserted verbatim. */
const ROUTES: Array<{ route: string; titles: [string, string, string] }> = [
  { route: 'projects', titles: ['Проекты', 'Projects', 'Projets'] },
  { route: 'big-projects', titles: ['Большие проекты', 'Big projects', 'Grands projets'] },
  { route: 'writing', titles: ['Статьи', 'Writing', 'Articles'] },
  { route: 'glossary', titles: ['Словарь', 'Glossary', 'Glossaire'] },
  { route: 'library', titles: ['Библиотека', 'Library', 'Bibliothèque'] },
  { route: 'demos', titles: ['Демо', 'Demos', 'Démos'] },
  {
    route: 'talks',
    titles: [
      'Граф докладов Матемаркетинг 2026',
      'Matemarketing 2026 talk graph',
      'Graphe des interventions Matemarketing 2026',
    ],
  },
  { route: 'topics', titles: ['Темы', 'Topics', 'Thèmes'] },
  { route: 'achievements', titles: ['Достижения', 'Achievements', 'Distinctions'] },
  { route: 'networking', titles: ['Нетворкинг', 'Networking', 'Réseau'] },
  {
    route: 'explorer',
    titles: ['Обозреватель контента', 'Content explorer', 'Explorateur de contenu'],
  },
  { route: 'graph', titles: ['Граф контента', 'Content graph', 'Graphe du contenu'] },
];

const LOCALES = ['', 'en/', 'fr/'] as const;

const pages = ROUTES.flatMap(({ route, titles }) =>
  LOCALES.map((prefix, i) => ({
    file: `${prefix}${route}/index.html`,
    title: titles[i],
  })),
);

const html = new Map<string, string>();

beforeAll(() => {
  if (!existsSync(resolve(DIST, 'index.html'))) {
    throw new Error('dist/ missing — run `bun run build` first');
  }
  for (const { file } of pages) {
    const path = resolve(DIST, file);
    if (!existsSync(path)) throw new Error(`built page missing: ${file}`);
    html.set(file, readFileSync(path, 'utf8'));
  }
});

describe('hub pages name themselves in the breadcrumb trail', () => {
  for (const { file, title } of pages) {
    const doc = () => html.get(file)!;

    it(`${file}: no body <h1>`, () => {
      expect(doc()).not.toMatch(/<h1[\s>]/);
    });

    it(`${file}: exactly one current-page crumb, and it is the page title`, () => {
      // Scoped to the trail: the drawer's own link for this page also carries
      // `aria-current="page"`, so a page-wide count cannot tell them apart.
      const trail = /<nav class="breadcrumbs"[\s\S]*?<\/nav>/.exec(doc())?.[0] ?? '';
      expect(trail).not.toBe('');
      expect((trail.match(/aria-current="page"/g) ?? []).length).toBe(1);
      expect(trail).toContain(`aria-current="page">${title}</span>`);
    });

    it(`${file}: the trail starts at the home link`, () => {
      // A crumb that resolves to nothing renders no trail at all; the home
      // crumb is what proves the component actually ran on this route.
      const trail = /<nav class="breadcrumbs"[\s\S]*?<\/nav>/.exec(doc())?.[0] ?? '';
      expect(trail).toContain('aria-label=');
      expect(trail).toMatch(/<a href="\/[a-z]{0,2}\/?">/);
    });
  }
});
