import { defineConfig } from "astro/config";
import mdx from "@astrojs/mdx";
import react from "@astrojs/react";
import sitemap from "@astrojs/sitemap";
import { satteri } from "@astrojs/markdown-satteri";
import fs from "node:fs";
import path from "node:path";
import githubDark from "shiki/themes/github-dark.mjs";
import { parse as parseYaml } from "yaml";
import { caseSections } from "./src/lib/case-sections-hast.ts";
import { figures } from "./src/lib/figures-mdast.ts";
import { glossaryLinker } from "./src/lib/glossary-linker.ts";
import { localeLinker } from "./src/lib/locale-linker.ts";
import { katexMath } from "./src/lib/katex-math.ts";
import { proseBento } from "./src/lib/prose-bento.ts";
import { wikilinks } from "./src/lib/wikilink.ts";

import icon from "astro-icon";

// github-dark paints comments `#6a737d` — 3.05:1 on the theme's own `#24292e`
// code block, under WCAG AA; axe flags 5 color-contrast nodes on
// /posts/cohort-retention-guide/. GitHub's later revision of that same token is
// `#8b949e`, 4.77:1 on the same background, so exactly one token moves and
// nothing else does: the `#24292e` block the prose layer documents as
// deliberate, every other token colour, and the theme's name/type all stay
// byte-identical (asserted below).
//
// Done here rather than as a CSS override because Shiki writes the colour as an
// inline style on a bare `<span>` with no class — a stylesheet could only reach
// it through an attribute selector carrying a hex literal, and `prose.css` is
// bound by `tests/lib/prose-css.test.ts` to carry no hex at all.
const COMMENT_TOKENS = new Set([
  "comment",
  "punctuation.definition.comment",
  "string.comment",
]);
const shikiTheme = {
  ...githubDark,
  tokenColors: githubDark.tokenColors.map((rule) => {
    const scopes = Array.isArray(rule.scope) ? rule.scope : [rule.scope];
    if (!scopes.some((scope) => COMMENT_TOKENS.has(scope))) return rule;
    return { ...rule, settings: { ...rule.settings, foreground: "#8b949e" } };
  }),
};

// Vite's dev server does not resolve a directory index inside `public/`, so
// `/repo-audit/` 404s under `astro dev` while working on Pages (which does
// resolve it). The same is true of the pre-existing `/games/` and `/demos/`.
// Rewrite only when `public/<path>/index.html` actually exists, so a real Astro
// route can never be shadowed. Dev-only: `configureServer` never runs in a build.
const publicDirIndex = () => ({
  name: "public-dir-index",
  configureServer(server) {
    server.middlewares.use((req, _res, next) => {
      const [pathname, query] = (req.url ?? "").split("?");
      if (pathname.endsWith("/") && fs.existsSync(path.join("public", pathname, "index.html"))) {
        req.url = `${pathname}index.html${query ? `?${query}` : ""}`;
      }
      next();
    });
  },
});

// Per-URL `lastmod` for the sitemap. A single `lastmod: new Date()` stamps every
// URL as "changed today" on every deploy — the one form crawlers learn to ignore.
// Frontmatter is the only honest signal available at config time, so read it
// directly: content collections aren't reachable from this file.
// volta-parts carry no date field, so they stay out of the map — no lastmod
// beats a fabricated one.
const CONTENT_SOURCES = [
  ["src/content/posts", "posts"],
  ["src/content/posts-en", "en/posts"],
  ["src/content/posts-fr", "fr/posts"],
  ["src/content/projects", "projects"],
  ["src/content/projects-en", "en/projects"],
  ["src/content/projects-fr", "fr/projects"],
  ["src/content/glossary", "glossary"],
  ["src/content/glossary-en", "en/glossary"],
  ["src/content/glossary-fr", "fr/glossary"],
];

const lastmodByPath = new Map();
for (const [dir, prefix] of CONTENT_SOURCES) {
  // Directories that don't exist yet (e.g. a not-yet-authored collection) must
  // not crash config evaluation — skip rather than let readdirSync throw.
  if (!fs.existsSync(dir)) continue;
  for (const file of fs.readdirSync(dir)) {
    if (!file.endsWith(".md") || file.startsWith("_")) continue;
    const frontmatter = fs.readFileSync(path.join(dir, file), "utf8").split("---")[1];
    if (!frontmatter) continue;
    const { date, updated } = parseYaml(frontmatter) ?? {};
    const stamp = updated ?? date;
    if (!stamp) continue;
    lastmodByPath.set(`/${prefix}/${file.replace(/\.md$/, "")}/`, new Date(stamp));
  }
}

// https://astro.build/config
export default defineConfig({
  site: "https://nikitaboyarkin.github.io",
  output: "static",
  trailingSlash: "ignore",
  // Prefetch linked pages so the next navigation is instant. `prefetchAll` is
  // OFF: with it on, a pointer sweep over the drawer pulled every anchor's page
  // (566 KB for the noindex `/repo-audit/`, 615 KB for `/colleague/`). Links opt
  // in with `data-astro-prefetch` — the drawer's destinations in `Base.astro`
  // do, and `/repo-audit/` carries `data-astro-prefetch="false"`.
  prefetch: { prefetchAll: false, defaultStrategy: "hover" },
  // v7 default is 'jsx', which strips whitespace between inline elements;
  // keep the v5/v6 boolean behaviour to avoid layout regressions.
  compressHTML: true,
  // Three locales: RU at the root, EN and FR mirrored under their prefixes.
  // `fr` was added as a full surface (routes, chrome, collections), not a
  // translation of RU at request time — every French URL is a prerendered page
  // with its own frontmatter, its own `<html lang>` and its own hreflang partner.
  i18n: {
    defaultLocale: "ru",
    locales: ["ru", "en", "fr"],
    routing: { prefixDefaultLocale: false },
  },
  build: {
    format: "directory",
  },
  // Only the comment token differs from the stock github-dark theme — see the
  // derivation next to the import at the top of this file.
  markdown: {
    shikiConfig: { theme: shikiTheme },
    // Sätteri runs the mdast pipeline; @astrojs/markdown-remark is not installed,
    // so `markdown.remarkPlugins` would throw. The glossary linker is a no-op on
    // every file outside `src/content/{glossary,glossary-en,posts,posts-en,projects,projects-en}`.
    // Order matters, and it is load-bearing in one direction only:
    // 1. math runs first so a term name inside `\text{…}` never gets a markdown
    //    link injected into its LaTeX;
    // 2. wikilinks run BEFORE the glossary linker. Both rewrite the same `text`
    //    node, and the glossary linker splits it around the term it links. A
    //    `[[slug|label]]` whose label contains a glossary term therefore used to
    //    survive as literal brackets: the node was cut before the wikilink regex
    //    could see it (measured 2026-10-31 on the live Volta wikilink). Running
    //    wikilinks first makes the label a `link` child, which the glossary
    //    linker skips — which is also what prevents a nested `<a>`;
    // 3. figures runs last: by then a wikilink or glossary label is a `link`
    //    child, and the figure span skips anything inside a link — a link must
    //    never turn orange.
    processor: satteri({
      mdastPlugins: [katexMath(), wikilinks(), glossaryLinker(), localeLinker(), figures()],
      // Wraps a project case body's H2 runs into the panels of the nested
      // dashboard on the project page; a no-op on every other collection.
      // Posts stay one continuous scroll with a TOC, so the post-body panel
      // cutter is gone from this pipeline.
      //
      // `proseBento` runs after it: a case section becomes a card inside its
      // panel, and every other reading surface (post, term, library source)
      // becomes a board of cards directly. See `src/lib/prose-bento.ts`.
      hastPlugins: [caseSections(), proseBento()],
    }),
  },
  // Keep the OneWorks 3D hero out of the default page load.
  //
  // HeroAvatar.astro reaches the scene only via
  // `void import('../lib/avatar/mount-hero')` after an explicit opt-in click, yet
  // the built pages were downloading it anyway. Two rounds of chunking were
  // needed:
  //
  // 1. Rollup merged avatar modules with the *analytics* entry (they shared a
  //    helper), so `analytics.<hash>.js` statically imported `mount-hero.<hash>.js`
  //    (117 486 B raw / 32 811 B gzip). Splitting `src/lib/avatar/*` and
  //    `node_modules/@oneworks/*` into `avatar-3d` fixed that import.
  //
  // 2. But the shared helper that both entries imported is Vite's own
  //    `\0vite/preload-helper.js`, and Rollup parks a shared module in the
  //    largest chunk that needs it — the 1 MB avatar chunk. So every entry that
  //    preloads a lazy chunk statically imported `avatar-3d.<hash>.js` instead.
  //    Giving the preload helper its own tiny chunk removes the last static edge
  //    from the initial graph to the 3D scene.
  //
  // Verified by walking the static `from"./x.js"` edges of every script in
  // `dist/index.html`: `avatar-3d` is reachable only through the dynamic
  // `import("./avatar-3d...")` inside HeroAvatar, never on the default load.
  vite: {
    // Dev-only: makes `astro dev` resolve `public/<dir>/` the way Pages does.
    plugins: [publicDirIndex()],
    build: {
      rollupOptions: {
        output: {
          // `codeSplitting.groups` is rolldown's own chunking API (this build
          // runs on rolldown 1.2.6, not Rollup). `manualChunks` matched the
          // preload-helper id but rolldown ignored the assignment and still
          // parked the helper in the largest chunk that imported it.
          codeSplitting: {
            groups: [
              {
                name: "vite-preload",
                test: /vite[\\/]preload-helper/,
                priority: 20,
              },
              {
                name: "avatar-3d",
                test: /[\\/]src[\\/]lib[\\/]avatar[\\/]|[\\/]node_modules[\\/]@oneworks[\\/]/,
                priority: 10,
              },
            ],
          },
        },
      },
    },
  },
  // Deep-link redirects for the consolidated about-cluster (S1.2/S1.4).
  // Old routes collapse into /about anchors; /start becomes the in-page jump nav.
  redirects: {
    "/whois/": "/about/#who",
    "/work-with-me/": "/about/#work",
    // 2026-12-26: the «Сейчас» and «Ценность» tabs were removed from /about.
    "/now/": "/about/",
    "/start/": "/about/#start",
    "/value/": "/about/",
    "/en/whois/": "/en/about/#who",
    "/en/work-with-me/": "/en/about/#work",
    "/en/start/": "/en/about/#start",
    "/en/value/": "/en/about/",
    // 2026-12-27: the «Заметки» (/notes/) and «Гайды» (/notes/guides/) sections
    // were removed; their URLs — and the pre-merge /guides/ — forward to the
    // writing index, where every post already lives.
    "/guides/": "/writing/",
    "/notes/": "/writing/",
    "/notes/guides/": "/writing/",
    "/en/notes/": "/en/writing/",
    "/en/notes/guides/": "/en/writing/",
    "/fr/notes/": "/fr/writing/",
    "/fr/notes/guides/": "/fr/writing/",
    // 2026-11-01: there is no /posts/ index — the list of posts lives at
    // /writing/. The bare prefix is what a visitor types after trimming a slug.
    // 2026-12-26: the «Найм» section was removed. Its own URLs and the two
    // older generations of persona landings (`/hr/`, `/manager/`, `/colleague/`
    // and their `/hire/{role}/` sub-pages, RU and EN) still get forwarded,
    // since they were linked from CVs and old chats — now to /about/, which
    // carries the CV-facing summary.
    "/hire/": "/about/",
    "/en/hire/": "/en/about/",
    "/fr/hire/": "/fr/about/",
    "/hr/": "/about/",
    "/manager/": "/about/",
    "/colleague/": "/about/",
    "/hire/hr/": "/about/",
    "/hire/manager/": "/about/",
    "/hire/colleague/": "/about/",
    "/en/hr/": "/en/about/",
    "/en/manager/": "/en/about/",
    "/en/colleague/": "/en/about/",
    "/en/hire/hr/": "/en/about/",
    "/en/hire/manager/": "/en/about/",
    "/en/hire/colleague/": "/en/about/",
    // 2026-12-27: the «Навигация» section was removed; its three URLs forward
    // to the matching locale's home.
    "/navigation/": "/",
    "/en/navigation/": "/en/",
    "/fr/navigation/": "/fr/",
    "/posts/": "/writing/",
    "/en/posts/": "/en/writing/",
    // 2026-11-03: legacy base path from before the repo rename (S1.1). Every
    // URL the old project site ever served sat under this prefix; nothing is
    // published there now, so GitHub Pages answers with the 404 page
    // (634 views / 65 people over 90 days in PostHog). Static output cannot
    // emit a wildcard page per nested path, so this exact rule covers the
    // prefix root and `src/pages/404.astro` strips the prefix for deep paths.
    "/Personal_Projects.github.io/": "/",
  },
  integrations: [// Base UI islands on `/` (the «Найм» menu). The site is otherwise Astro-only;
  // this integration is scoped to that one interactive surface.
  react(), // MDX inherits `markdown.processor` (satteri) by default — the /about body
  // is authored as .mdx so its copy is editable without touching .astro.
  mdx(), sitemap({
    i18n: {
      defaultLocale: "ru",
      locales: { ru: "ru-RU", en: "en-US", fr: "fr-FR" },
    },
    changefreq: "weekly",
    priority: 0.7,
    // No top-level `lastmod`: it would override the per-URL value below.
    serialize: (item) => {
      const lastmod = lastmodByPath.get(new URL(item.url).pathname);
      return lastmod ? { ...item, lastmod } : item;
    },
    // `/r/<target>/` is a click-tracking hop, not a page: it forwards
    // immediately and carries `noindex`, so it must not be crawled.
    // `/dev/` is the break-ui harness: `Astro.rewrite('/404')` turns every
    // path under it into the 404 page in a build, so the routes exist but
    // publish nothing to index.
    filter: (page) =>
      !page.includes("/404/") &&
      !page.includes("/r/") &&
      !page.includes("/feedback/") &&
      !page.includes("/dev/"),
  }), icon()],
});