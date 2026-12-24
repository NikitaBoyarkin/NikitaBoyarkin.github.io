// Build-time HTML link localiser for authored Markdown bodies.
//
// EN/FR prose mirrors RU Markdown, so internal content links start at `/posts/`,
// `/projects/`, `/glossary/` etc. Sätteri's mdast plugins only run for `.mdx`
// content in this Astro 7 setup; `.md` posts and cases need the same rewrite on
// their rendered HTML. A link is prefixed only when the target actually exists
// in that locale's collection — an untranslated target keeps its RU URL
// (Translation fallback in CONTEXT.md).
import { existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { localePrefix, type Locale } from './i18n';

const CONTENT_DIRS: Record<string, string> = {
  'projects/volta': 'volta-parts',
  posts: 'posts',
  projects: 'projects',
  glossary: 'glossary',
  library: 'library',
  networking: 'networking',
  achievements: 'achievements',
};

const HREF = /href="\/((projects\/volta|posts|projects|glossary|library|networking|achievements)\/[^"?#]+)\/?"/g;
// Vite may rewrite `import.meta.url` for bundled modules, so prefer the
// source-relative root and fall back to the repo root Astro builds from.
const FROM_MODULE = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'content');
const FROM_CWD = resolve(process.cwd(), 'src', 'content');
const CONTENT_ROOT = existsSync(join(FROM_MODULE, 'posts-en')) ? FROM_MODULE : FROM_CWD;

function hasTwin(dir: string, locale: Locale, slug: string): boolean {
  const base = join(CONTENT_ROOT, `${dir}-${locale}`, `${slug}.md`);
  const mdx = join(CONTENT_ROOT, `${dir}-${locale}`, `${slug}.mdx`);
  return existsSync(base) || existsSync(mdx);
}

/** Rewrite internal content hrefs in rendered prose to the document's locale. */
export function localizeContentLinks(html: string, lang: Locale): string {
  if (lang === 'ru') return html;
  const prefix = localePrefix(lang);
  return html.replace(HREF, (full, route: string, kind: string) => {
    const dir = CONTENT_DIRS[kind];
    const slug = route.replace(/\/$/, '').split('/').pop();
    if (!dir || !slug || !hasTwin(dir, lang, slug)) return full;
    return `href="/${prefix}${route}${full.endsWith('/"') ? '' : '/'}"`;
  });
}
