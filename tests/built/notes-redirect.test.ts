// The «Заметки» (/notes/) and «Гайды» (/notes/guides/) sections were removed
// on 2026-12-27. Their URLs — and the older /guides/ — still forward to the
// writing index instead of 404ing. Four layers are checked per rule — config
// declaration, built file, meta refresh target, noindex — because each fails
// silently on its own.
//
// Requires `bun run build` first (reads dist/).

import { describe, it, expect, beforeAll } from 'bun:test';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const ROOT = resolve(__dirname, '../..');
const DIST = resolve(ROOT, 'dist');
const CONFIG = resolve(ROOT, 'astro.config.mjs');

const RULES = [
  { from: '/guides/', to: '/writing/', file: 'guides/index.html' },
  { from: '/notes/', to: '/writing/', file: 'notes/index.html' },
  { from: '/notes/guides/', to: '/writing/', file: 'notes/guides/index.html' },
  { from: '/en/notes/', to: '/en/writing/', file: 'en/notes/index.html' },
  { from: '/en/notes/guides/', to: '/en/writing/', file: 'en/notes/guides/index.html' },
  { from: '/fr/notes/', to: '/fr/writing/', file: 'fr/notes/index.html' },
  { from: '/fr/notes/guides/', to: '/fr/writing/', file: 'fr/notes/guides/index.html' },
] as const;

/** The `redirects` object body, with `//` comments stripped. */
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

describe('retired notes and guides redirects (/notes/, /notes/guides/, /guides/)', () => {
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
