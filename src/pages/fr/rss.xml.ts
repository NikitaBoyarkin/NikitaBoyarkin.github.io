// French feed. The RU feed (src/pages/rss.xml.ts) covers `posts` and the EN one
// (src/pages/en/rss.xml.ts) covers `posts-en`; this one covers `posts-fr`, whose
// count grows independently — one feed per locale, so none of them declares a
// language its own items do not match.
import rss from "@astrojs/rss";
import type { APIContext } from "astro";
import { getCollection } from "astro:content";

/** Absolute address of this feed — the channel's `atom:link rel="self"`. */
const SELF = "https://nikitaboyarkin.github.io/fr/rss.xml";

export async function GET(context: APIContext) {
  const posts = (await getCollection("posts-fr", (p) => !p.data.draft)).sort(
    (a, b) => b.data.date.valueOf() - a.data.date.valueOf(),
  );

  return rss({
    title: "Nikita Boyarkin — Articles (FR)",
    description:
      "Articles de Nikita Boyarkin sur l'analyse produit, les tests A/B et la science des données.",
    // Channel link must point at the FR root, not the RU or EN root — feed
    // readers otherwise aggregate FR items under another locale's site URL.
    site: new URL("fr/", context.site ?? "https://nikitaboyarkin.github.io"),
    xmlns: { atom: "http://www.w3.org/2005/Atom" },
    items: posts.map((post) => ({
      title: post.data.title,
      description: post.data.excerpt,
      // Report the edit date when one exists — a revised post is new to a
      // subscriber, and the old code always showed the publication date.
      pubDate: post.data.updated ?? post.data.date,
      link: `/fr/posts/${post.id.replace(/\.md$/, "")}/`,
      categories: [post.data.category, ...post.data.tags],
    })),
    // No <lastBuildDate>: it was the build clock, so every deploy claimed
    // freshness the content did not have. Item dates carry it instead. The
    // self link names this route, so an aggregator that copies the channel
    // keeps pointing readers at the FR feed rather than at the RU one.
    customData: `<language>fr-fr</language><atom:link href="${SELF}" rel="self" type="application/rss+xml"/>`,
  });
}
