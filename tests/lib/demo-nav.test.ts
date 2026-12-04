import { describe, it, expect } from 'bun:test';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { flatten, neighbors, slugOf } from '../../public/demos/demo-nav.js';

// The board-to-board bar lives in `public/`, outside Astro's graph, so nothing
// type-checks it and nothing renders it at build time. Two things it depends on
// can fail silently:
//   1. the slug it reads out of `location.pathname` — a miss renders no bar at
//      all, and the board looks exactly like one that has never had navigation;
//   2. the board's own `<script>` tag — a board added later ships without the
//      bar and no page notices.
// The pure half is pinned here; the tag is a directory-wide gate below.

const ROOT = resolve(__dirname, '../..');
const DEMOS = resolve(ROOT, 'public', 'demos');

const board = (slug: string, title = slug) => ({ slug, title, href: `/demos/${slug}/` });
const groups = [
  { key: 'analytics', label: 'Аналитика', demos: [board('ab'), board('cohort')] },
  { key: 'product', label: 'Продукт', demos: [board('churn')] },
];

describe('slugOf', () => {
  it('reads the board slug out of a hub URL', () => {
    expect(slugOf('/demos/churn/')).toBe('churn');
    expect(slugOf('/demos/cohort/index.html')).toBe('cohort');
    expect(slugOf('/demos/serp-rank')).toBe('serp-rank');
  });

  it('returns nothing for the hub root and for pages outside it', () => {
    expect(slugOf('/demos/')).toBe('');
    expect(slugOf('/projects/volta/')).toBe('');
    expect(slugOf('/')).toBe('');
  });

  it('keeps a board whose slug is percent-encoded readable', () => {
    expect(slugOf('/demos/%D1%82%D0%B5%D1%81%D1%82/')).toBe('тест');
  });
});

describe('flatten', () => {
  it('walks the hub order and carries the group label along', () => {
    expect(flatten(groups).map((demo: { slug: string }) => demo.slug)).toEqual(['ab', 'cohort', 'churn']);
    expect(flatten(groups)[2].group).toBe('Продукт');
  });

  it('survives a missing or empty manifest', () => {
    expect(flatten(undefined)).toEqual([]);
    expect(flatten([])).toEqual([]);
  });
});

describe('neighbors', () => {
  const list = flatten(groups);

  it('sits in the middle of the sequence', () => {
    const { index, prev, next } = neighbors(list, 'cohort');
    expect(index).toBe(1);
    expect(prev?.slug).toBe('ab');
    expect(next?.slug).toBe('churn');
  });

  it('wraps at both ends, so every board has a way forward', () => {
    expect(neighbors(list, 'ab').prev?.slug).toBe('churn');
    expect(neighbors(list, 'churn').next?.slug).toBe('ab');
  });

  it('yields no links for a slug the manifest does not know', () => {
    expect(neighbors(list, 'nope')).toEqual({ index: -1, prev: null, next: null });
  });

  it('yields no links when the board is alone', () => {
    expect(neighbors([board('ab')], 'ab')).toEqual({ index: 0, prev: null, next: null });
  });
});

describe('every board on disk carries the bar', () => {
  const boards = readdirSync(DEMOS, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && !entry.name.startsWith('.'))
    .filter((entry) => existsSync(join(DEMOS, entry.name, 'index.html')))
    .map((entry) => entry.name);

  it('finds the boards the hub indexes', () => {
    // A scan that reads nothing would pass the loop below silently.
    expect(boards.length).toBeGreaterThan(20);
  });

  it('has no board without <script src="/demos/demo-nav.js">', () => {
    const missing = boards.filter(
      (slug) => !readFileSync(join(DEMOS, slug, 'index.html'), 'utf8').includes('/demos/demo-nav.js'),
    );
    expect(missing).toEqual([]);
  });
});
