import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { attachCases, demoCaseMap, groupDemos, scanDemos } from '../../lib/demos';
import { withBase } from '../../lib/path';

// `/demos/nav.json` — the index `public/demos/demo-nav.js` pages through.
//
// Derived from the same scan + join + grouping the /demos/ hub renders, so the
// bar and the hub cannot disagree about order or titles: a board that lands on
// disk appears here with no edit, and losing the scan fails the build instead
// of shipping boards with no navigation.

export const prerender = true;

export const GET: APIRoute = async () => {
  const projects = await getCollection('projects', (p) => !p.data.draft);
  const groups = groupDemos(attachCases(scanDemos(), demoCaseMap(projects)), 'ru');

  if (groups.length === 0) throw new Error('nav.json: no boards found under public/demos/');

  const body = {
    version: 1,
    hub: withBase('demos/'),
    groups: groups.map((group) => ({
      key: group.key,
      label: group.label,
      demos: group.demos.map((demo) => ({
        slug: demo.slug,
        title: demo.title,
        href: withBase(demo.href),
      })),
    })),
  };

  return new Response(JSON.stringify(body), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
};
