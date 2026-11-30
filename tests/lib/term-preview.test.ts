// Glossary term preview — the extraction and payload rules behind the card.
//
// Every failure here is silent: a slug that never matches ships a post with
// links that open no card, and a payload keyed by the wrong slug shows one
// term's definition over another term's link. The layout cannot be unit-tested
// (it needs a build), so the rules live in `src/lib/term-preview.ts` and are
// bound here; `tests/built/term-preview.test.ts` then checks the emitted page.
import { describe, it, expect } from 'bun:test';
import {
  collectGlossarySlugs,
  buildTermPreviewPayload,
  serializeTermPreviewPayload,
} from '../../src/lib/term-preview';

describe('collectGlossarySlugs', () => {
  it('reads slugs from anchors, dedupes, keeps first-mention order', () => {
    const html = `
      <p><a href="/glossary/p-value/">p-value</a> and <a href="/glossary/mde/">MDE</a></p>
      <p>Again <a href="/glossary/p-value/">p-value</a>, and <a href="/glossary/srm/">SRM</a>.</p>`;
    expect(collectGlossarySlugs(html)).toEqual(['p-value', 'mde', 'srm']);
  });

  it('ignores the glossary index and non-anchor URLs', () => {
    const html = `
      <a href="/glossary/">Словарь</a>
      <code>href="/glossary/p-value/"</code>
      <a href="https://example.com/glossary/mde/">MDE</a>`;
    expect(collectGlossarySlugs(html)).toEqual([]);
  });

  it('scopes the prefix to the locale — /glossary/ never matches /en/glossary/', () => {
    const html = `
      <a href="/glossary/p-value/">p-value</a>
      <a href="/en/glossary/churn/">churn</a>`;
    expect(collectGlossarySlugs(html, '/glossary/')).toEqual(['p-value']);
    expect(collectGlossarySlugs(html, '/en/glossary/')).toEqual(['churn']);
  });

  it('strips query strings and hashes, and skips absolute URLs', () => {
    const html = `
      <a href="/glossary/ab-test/?from=post#top">A/B</a>
      <a href="https://nikitaboyarkin.github.io/glossary/mde/">MDE</a>`;
    expect(collectGlossarySlugs(html)).toEqual(['ab-test']);
  });
});

describe('buildTermPreviewPayload', () => {
  const entries = [
    { slug: 'p-value', title: 'p-value', description: 'Definition of p-value.' },
    { slug: 'srm', title: 'SRM', description: 'Sample ratio mismatch.' },
  ];

  it('keeps only slugs the glossary knows, in article order', () => {
    const payload = buildTermPreviewPayload(['srm', 'missing', 'p-value'], entries);
    expect(Object.keys(payload)).toEqual(['srm', 'p-value']);
    expect(payload.srm).toEqual({ t: 'SRM', d: 'Sample ratio mismatch.' });
  });

  it('returns an empty object when nothing resolves', () => {
    expect(buildTermPreviewPayload(['missing'], entries)).toEqual({});
  });
});

describe('serializeTermPreviewPayload', () => {
  it('escapes `<` so a description cannot close the script element', () => {
    const json = serializeTermPreviewPayload({
      x: { t: '</script><img src=x onerror=alert(1)>', d: 'd' },
    });
    expect(json).not.toContain('</script>');
    expect(JSON.parse(json)).toEqual({
      x: { t: '</script><img src=x onerror=alert(1)>', d: 'd' },
    });
  });
});
