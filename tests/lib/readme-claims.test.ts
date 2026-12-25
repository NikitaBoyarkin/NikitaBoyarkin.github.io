import { describe, it, expect } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { METRICS } from "../../src/lib/metrics";
import { LOCALES } from "../../src/lib/i18n";

// Binding for the headline numbers published in README.md. In 2026-12 the README
// still advertised "две локали (RU и EN), 31 кейс" while the site shipped 3
// locales and 35 cases; every repo gate stayed green because nothing compared
// the prose to the source of truth. This test turns drift into a red suite.
const here = dirname(fileURLToPath(import.meta.url));
const siteRoot = join(here, "..", "..");
const readme = () => readFileSync(join(siteRoot, "README.md"), "utf8");

describe("README headline claims (bound to source of truth)", () => {
  it("project count matches METRICS.portfolio.projects and cards on disk", () => {
    const cards = readdirSync(join(siteRoot, "src", "content", "projects")).filter((f) =>
      f.endsWith(".md")
    );
    expect(METRICS.portfolio.projects as number).toBe(cards.length);
    expect(readme()).toContain(`три локали (RU, EN и FR), ${cards.length} кейсов`);
    expect(readme()).toContain(`**${cards.length} кейсов.**`);
    expect(readme()).toContain(`все ${cards.length} кейсов доской`);
    expect(readme()).toContain(`17 из ${cards.length} кейсов`);
    expect(readme()).not.toMatch(/31 кейс|34 кейса/);
  });

  it("locale list matches LOCALES and names every mirror tree", () => {
    expect(LOCALES).toEqual(["ru", "en", "fr"]);
    const text = readme();
    expect(text).toContain("трёхъязычное портфолио");
    expect(text).toContain("`/en/…` и `/fr/…`");
    expect(text).toContain("`src/pages/en/` и\n  `src/pages/fr/`");
    expect(text).not.toContain("две локали");
  });

  it("curated project table row count matches the README claim", () => {
    const text = readme();
    const section = text.slice(text.indexOf("## Проекты"), text.indexOf("## Стек"));
    const rows = section.split("\n").filter((line) => line.startsWith("| **"));
    expect(rows.length).toBe(17);
    expect(text).toContain(`${rows.length} из ${METRICS.portfolio.projects} кейсов`);
  });

  it("collection, component, route and test counts match disk", () => {
    const config = readFileSync(join(siteRoot, "src", "content.config.ts"), "utf8");
    const collections = (config.match(/^const \w+ = defineCollection/gm) ?? []).length;
    const count = (dir: string, exts: string[]) =>
      readdirSync(join(siteRoot, dir), { recursive: true }).filter((f) =>
        exts.some((e) => String(f).endsWith(e))
      ).length;
    const components = count("src/components", [".astro", ".tsx"]);
    const routes = count("src/pages", [".astro", ".ts", ".tsx", ".mdx"]);
    const tests = count("tests/lib", [".ts"]);
    const text = readme();
    expect(text).toContain(`схемы Zod, ${collections} коллекции`);
    expect(text).toContain(`Двадцать две коллекции`);
    expect(text).toContain(`# ${components} компонентов`);
    expect(text).toContain(`# ${routes} модулей маршрутов`);
    expect(text).toContain(`# ${tests} файлов bun:test`);
  });

  it("content table counts agree with the collection directories", () => {
    const text = readme();
    const section = text.slice(text.indexOf("Двадцать две коллекции"), text.indexOf("### Как добавить проект"));
    for (const base of ["projects", "volta-parts", "posts", "glossary", "library", "networking", "achievements"]) {
      const counts = ["", "-en", "-fr"].map((suffix) => {
        const dir = join(siteRoot, "src", "content", `${base}${suffix}`);
        return readdirSync(dir).filter((f) => /\.(md|mdx)$/.test(f)).length;
      });
      const row = section.split("\n").find((line) => line.startsWith(`| \`${base}\` |`));
      expect(row?.split("|").slice(2, 5).map((c) => c.trim())).toEqual(
        counts.map(String)
      );
    }
    // `about` is one directory holding ru.mdx / en.mdx / fr.mdx, not three twins.
    for (const file of ["ru.mdx", "en.mdx", "fr.mdx"]) {
      expect(readdirSync(join(siteRoot, "src", "content", "about"))).toContain(file);
    }
  });
});
