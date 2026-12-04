// Totals the board prints must close: every talk lands in exactly one track
// bucket (incl. «Без трека»), one day group, and the lector split sums to the
// programme size. Run against the real generated data.
import { describe, it, expect } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { programmeOrder } from "../../src/lib/talk-cards";
import { relatedTalks } from "../../src/lib/talks-related";
import { makeSearchBlob, talksStats, themeLabeler } from "../../src/lib/talks-stats";
import type { TalksData, TalksOverlay } from "../../src/lib/talks-graph";

const DATA = JSON.parse(
  readFileSync(join(__dirname, "..", "..", "src", "data", "talks.json"), "utf-8"),
) as TalksData;
const OVERLAY = JSON.parse(
  readFileSync(join(__dirname, "..", "..", "src", "data", "talks-en.json"), "utf-8"),
) as TalksOverlay;

const ordered = programmeOrder(DATA);
const stats = talksStats(DATA, ordered, relatedTalks(DATA), "ru");

describe("talks stats", () => {
  it("gives every talk exactly one track bucket", () => {
    const inBuckets = stats.trackGroups.reduce((n, g) => n + g.talks.length, 0);
    expect(inBuckets).toBe(DATA.talks.length);
  });

  it("puts the untracked bucket last", () => {
    const last = stats.trackGroups[stats.trackGroups.length - 1];
    expect(last.slug).not.toBe(DATA.tracks[0]?.slug);
    expect(last.talks.length).toBe(stats.untrackedCount);
  });

  it("closes the lector split and both day counts", () => {
    expect(stats.talksWithLector + stats.talksWithoutLector).toBe(DATA.talks.length);
    const inDays = stats.dayGroups.reduce((n, g) => n + g.talks.length, 0);
    expect(inDays + stats.unassignedTalks.length).toBe(DATA.talks.length);
    expect(stats.dayCounts.reduce((n, d) => n + d.n, 0)).toBe(DATA.talks.length);
  });

  it("takes the widest theme from the sorted groups", () => {
    expect(stats.widestTheme).toBe(stats.themeGroups[0]?.talks.length ?? 0);
    expect(stats.relatedPairs % 1).toBe(0);
  });

  it("labels themes and folds ё in the search haystack", () => {
    const id = DATA.themes[0].id;
    expect(themeLabeler(DATA, "ru")(id)).toBe(DATA.themes[0].label);
    expect(themeLabeler(DATA, "en")(id)).toBe(DATA.themes[0].labelEn);
    expect(themeLabeler(DATA, "ru")("nope")).toBe("nope");
    const talk = DATA.talks[0];
    const blob = makeSearchBlob(DATA, "ru", OVERLAY)(talk);
    expect(blob).not.toMatch(/ё/);
    expect(blob).toBe(blob.toLowerCase());
  });
});
