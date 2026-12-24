// Build-time knowledge graph (FR mirror). Uses the FR collections and French
// section labels. Posts are merged with a RU fallback so the FR graph keeps the
// same node set the RU one has: translated posts keep their FR title/URL,
// untranslated posts appear with their RU title and link to the RU page — the
// same convention `/graph-en.json` already follows.
// Emitted at /graph-fr.json.
import type { APIContext } from "astro";
import { getGraphData } from "../lib/graph-data";

export async function GET(_context: APIContext) {
  const data = await getGraphData("fr");

  return new Response(JSON.stringify(data), {
    headers: { "content-type": "application/json" },
  });
}
