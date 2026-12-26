import { describe, it, expect } from 'bun:test';
import { normalizeRoute, sourceForPath } from '../../src/lib/dev-source';

describe('dev-source', () => {
  it('normalizes trailing slash, query and hash', () => {
    expect(normalizeRoute('/projects/ab/')).toBe('/projects/ab');
    expect(normalizeRoute('/projects/ab?x=1#top')).toBe('/projects/ab');
    expect(normalizeRoute('/')).toBe('/');
  });

  it('maps a project case to its markdown', () => {
    expect(sourceForPath('/projects/ab/')?.rel).toBe('src/content/projects/ab.md');
  });

  it('maps the EN twin through its own collection', () => {
    expect(sourceForPath('/en/projects/ab/')?.rel).toBe('src/content/projects-en/ab.md');
  });

  it('prefers the /about body over its .astro wrapper', () => {
    expect(sourceForPath('/about')?.rel).toBe('src/content/about/ru.mdx');
  });

  it('maps a static page to its .astro file', () => {
    expect(sourceForPath('/explorer/')?.rel).toBe('src/pages/explorer.astro');
  });

  it('has no source for the retired /hire/ route', () => {
    expect(sourceForPath('/hire/')).toBeNull();
  });

  it('returns an absolute path under the repo root', () => {
    const src = sourceForPath('/glossary/ab-test/');
    expect(src?.abs).toBe(`${process.cwd()}/src/content/glossary/ab-test.md`);
  });

  it('has no answer for an endpoint', () => {
    expect(sourceForPath('/robots.txt')).toBeNull();
  });
});
