// Sätteri mdast plugin: keep internal content links inside the locale of the
// document that carries them.
//
// EN and FR prose is authored as a mirror of RU Markdown, so its body links
// start as `/projects/<slug>/`, `/posts/<slug>/`, `/glossary/<slug>/` etc. A
// reader clicking one of those from `/fr/posts/...` was silently taken back to
// Russian even though an `/fr/...` twin of the target exists. This rewrites the
// link only when that twin is actually on disk; a genuinely untranslated target
// keeps its RU URL (the Translation fallback contract in CONTEXT.md).
import { existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const CONTENT_DIRS: Record<string, string> = {
  posts: 'posts',
  projects: 'projects',
  'projects/volta': 'volta-parts',
  glossary: 'glossary',
  library: 'library',
  networking: 'networking',
  achievements: 'achievements',
};

const SOURCE_MARKER = /\/(?:posts|projects|glossary|library|volta-parts|networking|achievements)-(en|fr)\//;
const LINK_RE = /^\/((projects\/volta|posts|projects|glossary|library|networking|achievements)\/[^/?#]+)\/?$/;

interface LinkNode {
  type: 'link';
  url: string;
}

interface LinkerContext {
  parent(node: unknown): { type?: string } | undefined;
  replaceNode(node: unknown, replacement: unknown[]): void;
}

interface LocaleLinkerPlugin {
  name: string;
  link(node: LinkNode, ctx: LinkerContext): void;
}

/**
 * Factory consumed by Sätteri's `mdastPlugins`. Returns `false` for RU and
 * non-content documents, so the plugin is a no-op outside `-en`/`-fr` prose.
 */
export function localeLinker(): (ctx: { fileURL: URL | undefined }) => LocaleLinkerPlugin | false {
  return (ctx) => {
    const fileURL = ctx.fileURL;
    if (!fileURL) return false;
    let normalized: string;
    try {
      normalized = fileURLToPath(fileURL).split('\\').join('/');
    } catch {
      return false;
    }
    const locale = SOURCE_MARKER.exec(normalized)?.[1];
    if (!locale) return false;
    const fromModule = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'content');
    const contentRoot = existsSync(join(fromModule, 'posts-en'))
      ? fromModule
      : resolve(process.cwd(), 'src', 'content');

    return {
      name: 'locale-linker',
      link(node, linkCtx) {
        if (linkCtx.parent(node)?.type === 'link') return;
        const match = LINK_RE.exec(node.url);
        if (!match) return;
        const dir = CONTENT_DIRS[match[2]];
        if (!dir) return;
        const slug = match[1].split('/').pop();
        if (!slug) return;
        const base = join(contentRoot, `${dir}-${locale}`, `${slug}.md`);
        const altMdx = join(contentRoot, `${dir}-${locale}`, `${slug}.mdx`);
        if (!existsSync(base) && !existsSync(altMdx)) return;
        linkCtx.replaceNode(node, [
          { ...node, url: `/${locale}${node.url.endsWith('/') ? node.url : `${node.url}/`}` },
        ]);
      },
    };
  };
}
