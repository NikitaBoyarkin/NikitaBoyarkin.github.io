import { describe, expect, it } from "bun:test";
import { buildGraph } from "../../src/lib/graph";

// Mutation-controlled guard for buildGraph's structural memoisation. Before
// 2026-12 every project/glossary page in all three locales rebuilt the full
// graph from scratch (~180 identical builds per `astro build`). A key that
// ignores an input field would return a stale graph, so the second test changes
// one field and asserts the result really differs.
const opts = (title = "Volta") => ({
  projects: [
    {
      id: "volta.md",
      data: {
        title,
        track: "experiments",
        related: [],
        children: [],
        tools: [],
        description: "",
      },
    },
  ],
  posts: [],
  parts: [],
  lang: "ru" as const,
});

describe("buildGraph memoisation", () => {
  it("reuses the graph for structurally equal fresh inputs", () => {
    const first = buildGraph(opts());
    const second = buildGraph(opts());
    expect(second).toBe(first);
  });

  it("recomputes when an input field changes (mutation control)", () => {
    const before = buildGraph(opts("Volta"));
    const after = buildGraph(opts("Renamed case"));
    expect(after).not.toBe(before);
    expect(after.nodes.find((n) => n.id === "p:volta")?.label).toBe("Renamed case");
    expect(before.nodes.find((n) => n.id === "p:volta")?.label).toBe("Volta");
  });
});
