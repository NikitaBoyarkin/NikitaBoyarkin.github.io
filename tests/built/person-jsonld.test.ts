import { describe, expect, it } from "bun:test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { PERSON_ID, PERSON_SAME_AS } from "../../src/lib/person-jsonld";

const DIST = resolve(import.meta.dir, "..", "..", "dist");

function jsonLdNodes(html: string): Record<string, unknown>[] {
  const matches = html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g);
  return [...matches].map((m) => JSON.parse(m[1]) as Record<string, unknown>);
}

// Entity-splitting guard: Base.astro's WebSite.author and the homepage Person
// used to disagree on `@id` and `sameAs` (Telegram was present only in Base),
// so crawlers saw two people for one portfolio. All pages must resolve to the
// same canonical Person node and the same three profile links.
describe('Person JSON-LD identity across locales', () => {
  const pages = [
    'index.html',
    'en/index.html',
    'fr/index.html',
    'projects/volta/index.html',
    'en/projects/volta/index.html',
    'fr/projects/volta/index.html',
  ];

  it('uses one @id and one sameAs list on every checked page', () => {
    for (const page of pages) {
      const nodes = jsonLdNodes(readFileSync(resolve(DIST, page), 'utf8'));
      const people = [
        ...nodes.filter((n) => n['@type'] === 'Person'),
        ...nodes
          .filter((n) => n['@type'] === 'WebSite')
          .map((n) => n.author as Record<string, unknown> | undefined)
          .filter((n): n is Record<string, unknown> => Boolean(n)),
      ];
      expect(people.length, page).toBeGreaterThan(0);
      for (const person of people) {
        expect(person['@id'], `${page} Person @id`).toBe(PERSON_ID);
        expect(person['sameAs'], `${page} Person sameAs`).toEqual([...PERSON_SAME_AS]);
      }
    }
  });

  it('homepage Person agrees with WebSite.author', () => {
    for (const page of ['index.html', 'en/index.html', 'fr/index.html']) {
      const nodes = jsonLdNodes(readFileSync(resolve(DIST, page), 'utf8'));
      const site = nodes.find((n) => n['@type'] === 'WebSite');
      const author = site?.author as Record<string, unknown> | undefined;
      expect(author?.['@id'], `${page} WebSite.author`).toBe(PERSON_ID);
      expect(author?.sameAs, `${page} WebSite.author sameAs`).toEqual([...PERSON_SAME_AS]);
    }
  });
});
