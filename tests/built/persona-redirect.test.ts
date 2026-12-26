// The «Найм» section was removed on 2026-12-26. Its URLs (`/hire/`, the
// `/hire/{role}/` sub-pages) and the older top-level persona routes
// (`/hr/`, `/manager/`, `/colleague/` + EN twins) were linked from CVs and old
// chats, so each forwards to /about/ instead of 404ing. Nothing else checks
// that: a dropped line in the `redirects` map of astro.config.mjs deletes the
// built page, and Astro emits no warning. `legacy-redirect.test.ts` only
// covers the `/Personal_Projects.github.io` prefix.
//
// Four layers are checked per rule — config declaration, built file, meta
// refresh target, noindex — because each fails silently on its own: the config
// line can be commented out, the target can be typo'd, and an indexable
// redirect page leaks the old URL into search results.
//
// Requires `bun run build` first (reads dist/).

import { describe, it, expect, beforeAll } from 'bun:test';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const ROOT = resolve(__dirname, '../..');
const DIST = resolve(ROOT, 'dist');
const CONFIG = resolve(ROOT, 'astro.config.mjs');

// Two generations of URL plus the removed section page forward here. The
// top-level six (`/hr/`, `/manager/`, `/colleague/` + EN) were the original
// persona pages; the `/hire/{role}/` six were the 2026-11-13 sub-pages; the
// three `/hire/` hubs were the merged page itself. All now point at /about/ —
// a single hop, never a chain.
const RULES = [
  { from: '/hire/', to: '/about/', file: 'hire/index.html' },
  { from: '/en/hire/', to: '/en/about/', file: 'en/hire/index.html' },
  { from: '/fr/hire/', to: '/fr/about/', file: 'fr/hire/index.html' },
  { from: '/hr/', to: '/about/', file: 'hr/index.html' },
  { from: '/manager/', to: '/about/', file: 'manager/index.html' },
  { from: '/colleague/', to: '/about/', file: 'colleague/index.html' },
  { from: '/en/hr/', to: '/en/about/', file: 'en/hr/index.html' },
  { from: '/en/manager/', to: '/en/about/', file: 'en/manager/index.html' },
  { from: '/en/colleague/', to: '/en/about/', file: 'en/colleague/index.html' },
  { from: '/hire/hr/', to: '/about/', file: 'hire/hr/index.html' },
  { from: '/hire/manager/', to: '/about/', file: 'hire/manager/index.html' },
  { from: '/hire/colleague/', to: '/about/', file: 'hire/colleague/index.html' },
  { from: '/en/hire/hr/', to: '/en/about/', file: 'en/hire/hr/index.html' },
  { from: '/en/hire/manager/', to: '/en/about/', file: 'en/hire/manager/index.html' },
  { from: '/en/hire/colleague/', to: '/en/about/', file: 'en/hire/colleague/index.html' },
] as const;

/**
 * The `redirects` object body, with `//` line comments stripped so a commented
 * out rule cannot satisfy the assertion. Read as text, not imported: importing
 * astro.config.mjs would pull in integrations and the Astro build graph.
 */
function redirectsBlock(source: string): string {
  const start = source.indexOf('redirects:');
  if (start === -1) throw new Error('astro.config.mjs has no `redirects` key');
  const end = source.indexOf('\n  integrations:', start);
  return source
    .slice(start, end === -1 ? undefined : end)
    .split('\n')
    .filter((line) => !line.trim().startsWith('//'))
    .join('\n');
}

const CONFIG_BLOCK = redirectsBlock(readFileSync(CONFIG, 'utf8'));

beforeAll(() => {
  if (!existsSync(resolve(DIST, 'index.html'))) {
    throw new Error('dist/ missing — run `bun run build` first');
  }
});

describe('retired hiring redirects (/hire/, /hr/, /manager/, /colleague/)', () => {
  for (const rule of RULES) {
    describe(`${rule.from} -> ${rule.to}`, () => {
      it('is declared in the astro.config.mjs redirects map', () => {
        const pattern = new RegExp(
          `["']${rule.from.replace(/[/.]/g, '\\$&')}["']\\s*:\\s*["']${rule.to.replace(/[/.]/g, '\\$&')}["']`,
        );
        expect(CONFIG_BLOCK).toMatch(pattern);
      });

      it(`builds ${rule.file}`, () => {
        expect(existsSync(resolve(DIST, rule.file))).toBe(true);
      });

      it(`refreshes ${rule.file} to ${rule.to}`, () => {
        const html = readFileSync(resolve(DIST, rule.file), 'utf8');
        const meta = html.match(/<meta[^>]*http-equiv=["']refresh["'][^>]*>/i);
        expect(meta).not.toBeNull();
        expect(meta![0]).toContain(`url=${rule.to}`);
      });

      it(`marks ${rule.file} noindex`, () => {
        const html = readFileSync(resolve(DIST, rule.file), 'utf8');
        const robots = html.match(/<meta[^>]*name=["']robots["'][^>]*>/i);
        expect(robots).not.toBeNull();
        expect(robots![0]).toContain('noindex');
      });
    });
  }
});
