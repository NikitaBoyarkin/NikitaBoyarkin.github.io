/** `draft.mdx` / `draft.md` → `draft`.
 *
 *  Lives on its own because three modules need it and one of them may not import
 *  `astro:content`: `src/lib/library.ts` (collection ids), and
 *  `src/lib/library-catalog.ts` (card slugs), which the unit tests load without
 *  a build. A second copy would drift on the `.mdx` extension — the collection
 *  now holds both spellings. */
export function slugOf(id: string): string {
  return id.replace(/\.mdx?$/, '');
}
