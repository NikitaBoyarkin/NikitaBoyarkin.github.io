---
title: "vacancy-map — a map of Russia's analytics job market"
description: "An hh.ru snapshot: 729 vacancies across 81 cities, a 141,250 ₽ median stated in 26% of them. A self-rendered SVG map without tiles, a market dashboard and a link graph — 1,635 pages, two languages."
star:
  situation: "The question 'what does an analyst earn in Russia' gets either one vacancy from your feed or an average from a survey nobody can check"
  task: "I needed to collect the whole market, show it as a map, and give every slice its own address that opens the same filter"
  action: "Scraping the hh.ru result page with its embedded JSON, one OR query over 40 phrasings, a Natural Earth basemap projected to Mercator, d3 layers without tiles, a market dashboard, a link graph, a bilingual build and 514 tests"
  result: "The 2026-12-08 snapshot holds 729 vacancies across 81 cities, a salary is stated in 190 of them, the median is 141,250 ₽, and all 1,635 pages are built from one dataset"
track: product
dataset: real
hero: images/vacancy-map.svg
ogImage: /images/og/vacancy-map.png
demo: https://nikitaboyarkin.github.io/vacancy-map/
proof:
  - value: "729 vacancies"
    label: "the 2026-12-08 hh.ru snapshot across 81 cities, after the title filter"
    kind: measured
  - value: "141,250 ₽"
    label: "median salary over the 190 vacancies that state one — 26% of the market"
    kind: measured
  - value: "1,635 pages"
    label: "built from one snapshot: the map, the market dashboard, roles, cities, companies, the graph and every vacancy"
    kind: derived
impact:
  - "The 2026-12-08 snapshot: 729 vacancies across 81 cities; a salary is stated in 190 (26%), the median is 141,250 ₽, remote is 27%, Moscow is 67%"
  - "City medians: Moscow 487 vacancies at 200,000 ₽ over 68 salaries, Saint Petersburg 70 at 158,200 ₽ over 27, Yekaterinburg 20 at 98,875 ₽ over 13"
  - "Roles: data 273 vacancies at a 161,600 ₽ median, product 176 at 169,500 ₽, BI and web 171 at 130,000 ₽"
  - "Experience is monotone in money: no experience 64,975 ₽, 1–3 years 135,000 ₽, 3–6 years 162,101 ₽, 6+ years 450,000 ₽"
  - "1,635 pages from one snapshot in two languages; a slice lives in the address, so a link carries the filter, the grouping and the sort"
  - "514 tests: 385 in TypeScript and 129 in Python, including sitemap parity with built paths and README agreement with stats.json"
tools:
  - Astro
  - TypeScript
  - d3
  - Bun
  - Python
  - PostHog
  - GitHub Actions
date: 2026-11-24
updated: 2026-12-10
github: https://github.com/NikitaBoyarkin/vacancy-map
bet: "A market cannot be shown as one average: it lives in geography and in the fact that a minority states a salary, so the map, the share with a salary and the median over stated salaries have to stand next to each other rather than separately."
failureBar: "A slice is accepted only if it reproduces from the snapshot: README statistics are checked against stats.json by test, the sitemap against built paths, and a closed vacancy never appears in the current snapshot."
retro: "The map paid off: it showed that the market is Moscow plus one St Petersburg and four regional centres, and that 'the average analyst salary' without the 26% caveat says nothing. The expensive part was not the map but the collection: eight queries instead of one produced different sets in the slices and on the map."
related:
  - /projects/sql/
  - /projects/oss-catalog/
  - /projects/site/
  - /projects/tiny/
---

## Situation

The question "what does a product analyst earn in Russia" usually gets one of two answers: a vacancy from your own feed, or an average from a survey that can be neither checked nor sliced. The first is an anecdote about a sample; the second is a number without geography, experience or the share of companies that state a salary at all.

The market itself is public: hh.ru serves its result pages, and inside the HTML of each page there is already a full JSON payload — city with coordinates, company, work format, salary range. What was missing was not the data but a way to show it so that "where and how much" reads from one screen and can be checked by link.

## Task

I needed to collect Russia's analytics market end to end, show it as a map where both the density of demand and the money are visible, and give every slice an address that opens exactly the same filter.

## Actions

### Collection

The search page is scraped rather than the API: the result JSON sits inside the HTML, so neither OAuth nor a key is needed. Queries go with `search_field=name`; otherwise hh searches the description and the results fill up with noise.

At first this was eight separate queries joined by `id` — and the map disagreed with the slices, because hh returns different sets for different phrasings. It is now one query with an `OR` over 40 phrasings: eight base roles, adjacent ones (marketing, growth, CJM, customer experience), the gaps in job titles (mobile analytics, monetization, advertising) and the English forms. hh deduplicates the result itself, so the map, the slices and the counters describe one set.

Lead roles are fetched separately: hh truncates a complex `OR` at roughly 730 rows, and new phrasings inside the shared bracket would have dropped as many random rows from the sample. A lead row enters the market only when the title carries a product or data axis — otherwise the query returns "head of the 1C analytics department".

The second filter is the title: only vacancies whose title answers the query enter the snapshot. Data Scientists and AI Engineers that matched on the word "data" never appear on the site. Systems and business analysts are excluded on purpose: they make up two thirds of every vacancy containing "analyst" and would have drowned the product slice.

### The map

The basemap is a separate script: region borders are re-projected to Mercator, simplified, and baked into one SVG. The runtime never draws geography — it moves the finished layer with a CSS transform and lets the browser rasterise the vector at the current zoom, so there is no blur at any level. Markers sit on their own layer, and zoom recomputes only them. No Leaflet, no Mapbox, no tiles.

Coordinates come from the building address, but an address sometimes belongs to another region — a remote vacancy with a foreign office. The rule: if the address is more than 1.5° from the city centre, trust the reference table. That removed a point in Los Angeles from "Moscow".

The switch changes more than colour; it changes what the map measures. "Density" answers *where they hire*: a hexagon grid, rings and labels for named cities, radius by vacancy count. "Salary" answers *where they pay*: equal-size circles coloured by the median range, and a hollow circle means fewer than three vacancies stated a salary and there is no median — that is neither "cheap" nor zero. Close zoom is not a third layer but a different frame: vacancies as points clustered by screen cell, 5 km and 15 km rings around the city centre, and the basemap dimmed, because administrative borders carry no information at Moscow zoom.

### The market dashboard

The analytics page computes everything from the same model: salary distributions with quantiles, companies, format × role, city comparison, skills and a skill × role matrix. Filters in the left panel, grouping and sorting recompute every panel — KPIs, the histogram, coverage, the experience curve, group slices, companies, cities and skills. A slice lives in the address, so a link carries both filter and grouping. Without JS a server-rendered report remains, built from the same model: the same HTML, minus the filters.

Skills are filled in for roughly half the postings, so a share is computed over vacancies with a filled list rather than over the whole snapshot: an empty card means "not stated", not "not required".

### Graph and addresses

The site is built like a knowledge base: a vacancy is an atomic note, while role, city and company are hub notes. The graph draws its edges from the snapshot data, and every node links to a built page — there is no node without an address. Role, city and employer slugs are produced by one module, and that same module feeds the sitemap; otherwise the sitemap drifts from the built paths.

Closed vacancies do not disappear. A vacancy closes, and its page, its salary and its company leave the site, although the fact survives in the snapshot. So `history.json` is built — vacancies from past snapshots with their first and last capture dates — on its own tab. A test holds the promise literally: no archived id appears in the current snapshot.

### Two languages

The English tree is an overlay, not a second site: a page body lives in one component with a `lang` prop, route files are thin wrappers, and dynamic routes share a single `getStaticPaths`. Russian and English therefore cannot drift in markup or in numbers. The language switch goes to the same page rather than the home page, and both versions are linked with `hreflang`. The employer's job description is not translated: it is the employer's text, not our summary. The page count doubled — 818 → 1,635.

### Tests

514 tests: 385 in TypeScript and 129 in Python. Among them the ones that hold the site's promises: the model slice against the browser slice, sitemap parity with built paths, an English twin for every Russian page with mutual `hreflang`, README agreement with `stats.json`, and no archived id in the current snapshot.

## Result

**The 2026-12-08 snapshot.** 729 vacancies across 81 cities. A salary is stated in 190 of them — 26% of the market. The median over stated salaries is 141,250 ₽. Remote work is 27%, Moscow's share is 67%.

**Geography.** Moscow: 487 vacancies, a 200,000 ₽ median over 68 stated salaries. Saint Petersburg: 70 and 158,200 ₽ over 27. Yekaterinburg: 20 and 98,875 ₽ over 13. Kazan: 11 and 137,012 ₽ over 6. Nizhny Novgorod: 9 and 124,300 ₽ over 8.

**Roles.** Data — 273 vacancies at a 161,600 ₽ median. Product analyst — 176 and 169,500 ₽. BI and web — 171 and 130,000 ₽. Systems — 21 and 161,025 ₽. Other — 88 and 110,000 ₽.

**Experience.** The median rises monotonically: no experience 24 vacancies at 64,975 ₽, 1–3 years 302 at 135,000 ₽, 3–6 years 341 at 162,101 ₽, 6+ years 62 at 450,000 ₽. The last step is not "seniors" from job titles but hh's experience field, which is always filled.

**Market freshness.** By hh counters, of 730 open vacancies 88 (12%) were posted within the last day, 53 (7%) within 1–3 days, 121 (17%) within 3–7 days, and 468 (64%) within a month. This slice comes from hh counters rather than from map points: the parser does not see every result page.

**Build.** 1,635 pages from one snapshot in two languages: the map, the market dashboard, indexes and pages for five roles, 81 cities, an employer board, a link graph, a vacancy board and a page per vacancy. A slice lives in the address, so a link carries the filter, the grouping and the sort.

**Tests.** 514: 385 in TypeScript and 129 in Python.

## What I learned

The map turned out to be an argument, not decoration. Russia's analytics market is Moscow, one St Petersburg centre and four regional ones, and the map shows it at once — whereas the table of city medians shows it only if you read the whole table. But the same slice also exposed the weak spot: 67% of vacancies in one city is a property of the market, not a collection bug, and the map honestly looks like one large dot.

The second lesson is about the cost of a question nobody asked up front. While collection ran as eight queries, the map and the slices described different sets, and no test caught it: every number was individually right and jointly wrong. One OR query solved it not by care but by removing the possibility of disagreement.

The third is about 26%. A median over stated salaries is useful exactly to the extent that it says loudly that a quarter of the market states a salary, and that companies hiding it usually pay above the median. The number without that caveat looks more precise than it is.

## Discussion points

- **Why a bespoke SVG instead of Leaflet or Mapbox.** I needed a basemap that does not blur at zoom and does not pull tiles into a static build: a finished layer plus a CSS transform gives both without a library and without the network.
- **Why a hollow circle instead of zero.** "No salary stated" is a state, not "cheap" and not zero; those vacancies enter no money group, and the map says so in words in the tooltip.
- **Why closed vacancies stay in the archive.** Otherwise the collected corpus leaves no trace and snapshot history loses its point: the market is the current snapshot, but the corpus is wider.
- **What I would do differently.** Test "one set" from day one: the map-versus-slices divergence was the most expensive defect, and it was found by eye.

## Limitations

Moscow dominates: 67% of vacancies in one city. That is a property of the market, but it makes the map look like one large dot.

A salary is stated in 26%: medians are computed over those only, and the sample is biased — companies hiding a salary usually pay above the median.

One date, one slice: vacancies live for weeks, and a re-collection shows a different picture; `generated` in `stats.json` records the date.

Grade from the title is not exposed as a filter: "senior" appears in only some titles, so hh's experience field is used instead.

Age is computed from hh counters rather than from our rows, so the shares refer to hh's count of open vacancies, not to the points on the map.

The second source — Avito's career site — does not publish salary ranges, so its rows enter neither the medians nor the money bands and live on their own tab.

## Documentation

- `README.md` — the snapshot, the slices, the collection method, geocoding traps and limitations.
- `data/collect.py` — hh.ru result and lead-role collection; `data/build_web.py` — the site model build.
- `src/lib/graph-layout.ts`, `src/lib/search.ts` — graph layout and one ranker for every page.
- Checks: `bun run build` → `bun test` → `pytest tests/`; README statistics are generated by a script, never hand-edited.
