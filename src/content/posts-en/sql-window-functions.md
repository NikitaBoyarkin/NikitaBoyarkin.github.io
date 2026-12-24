---
title: "Window functions: gaps-and-islands, top-N, range-join for stickiness"
date: 2026-08-15
updated: 2026-08-23
category: guide
image: /images/og/sql-window-functions.png
tags:
  - sql
  - duckdb
excerpt: "Three window-function patterns that set a product analyst apart: gaps-and-islands for streaks, partitioned top-N, and range-join for DAU/MAU stickiness. On DuckDB, no server required."
related:
  - /projects/sql/
  - /posts/cohort-triangles-retention/
  - /projects/delivery/
keywords:
  - gaps and islands sql
  - window functions duckdb
  - retention streak sql
  - partitioned top N sql
  - DAU MAU stickiness sql
draft: false
---

## Short version

Window functions are aggregation without collapsing rows: `ROW_NUMBER()`, `LAG()`, `SUM() OVER (...)` keep the original granularity and attach a window-derived value to every row. Three patterns cover most real product tasks:

- **Gaps-and-islands** — find continuous runs (streaks, "consecutive sessions", periods of activity).
- **Partitioned Top-N** — top items per group ("top 3 products by revenue in each category").
- **Range-join** — gather activity within a range (DAU/MAU, "how many days active in a month").

The examples below use DuckDB, which can subtract an integer from a date and works straight off a single file, with no server.

## Example

Streaks: split a user's activity into islands (consecutive days) and compute the length of each.

```sql
WITH flagged AS (
  SELECT
    user_id,
    activity_date,
    activity_date - ROW_NUMBER() OVER (
      PARTITION BY user_id ORDER BY activity_date
    ) AS grp
  FROM activity
)
SELECT
  user_id,
  COUNT(*)         AS streak_len,
  MIN(activity_date) AS started,
  MAX(activity_date) AS ended
FROM flagged
GROUP BY user_id, grp
HAVING COUNT(*) >= 5
ORDER BY streak_len DESC;
```

The idea: within a continuous run, `activity_date - row_number` is constant. A missed day shifts `grp` — producing separate islands. Grouping by `user_id, grp` collapses each island into one row.

## How to write it

### Gaps-and-islands: the island label

The key trick is subtracting `ROW_NUMBER()` from the date. While days run consecutively, the difference stays constant; on a gap it changes. That turns a stream of dates into island groups, which are then collapsed with `GROUP BY`.

### Partitioned Top-N: rank within a group

```sql
SELECT * FROM (
  SELECT
    product_id,
    revenue,
    ROW_NUMBER() OVER (
      PARTITION BY product_id ORDER BY revenue DESC
    ) AS rn
  FROM sales
) ranked
WHERE rn <= 3;
```

`ROW_NUMBER()` numbers rows within each `product_id` in descending order of revenue. The outer query cuts at `rn <= 3`. For "top 3 per category", just change `PARTITION BY` to the category.

### Range-join: DAU/MAU and stickiness

Stickiness = DAU / MAU — the average share of a month's active users who are active on a given day. To compute "how many days in the month each user was active", you can range-join activity days onto the month:

```sql
SELECT
  u.user_id,
  COUNT(DISTINCT a.day) AS active_days,
  COUNT(DISTINCT d.day) AS days_in_month
FROM users u
JOIN activity a  ON a.user_id = u.user_id
JOIN (SELECT generate_series(
        DATE '2026-01-01',
        DATE '2026-01-31',
        INTERVAL 1 DAY
      ) AS day) d
  ON a.day BETWEEN d.day AND d.day
GROUP BY u.user_id;
```

The average DAU/MAU across months is stickiness. For "strong" products it holds at 0.2–0.3; for habitual tools it's higher.

## How to understand it

### Why row groups, not values

The key difference between window functions and aggregates: they don't lose rows. `GROUP BY` reduces hundreds of rows to one and permanently loses the context of neighboring rows. A window function reads the window around the current row and returns a value to that row — which is why you can build running sums, ranks, and `LAG` differences with it.

### The islands trap: empty windows

If a user has no activity in between, islands only "stick together" when you subtract `ROW_NUMBER()`. It's important to select unique dates first (`SELECT DISTINCT user_id, activity_date`), otherwise duplicate dates throw off the numbering and slice false islands.

### Stickiness ≠ product quality

DAU/MAU is visit frequency, not value. A calculator with high stickiness and zero revenue isn't a win. Read stickiness alongside the retention triangle and monetization, not on its own.

## Tips

- Always `DISTINCT` on (user, date) before islands.
- `ROW_NUMBER()` vs `RANK()`: if equal values need equal placement, use `RANK`/`DENSE_RANK`.
- Choose `PARTITION BY` by the meaning of the group: user, product, region. Too many groups makes the query slow — check the plan.
- `generate_series` is the simplest way to build a calendar in DuckDB; use it for range-join rather than a calendar table on disk.
- Pull each pattern into a CTE named for its meaning (`flagged`, `ranked`, `active_days`) — the query reads top to bottom like a story.

## In practice

The [SQL Analytics Case Study](/projects/sql/) project collects 26 self-contained cases on DuckDB — from funnel to revenue attribution.

Each case is a single `.sql` file with the question and approach in a leading comment: gaps-and-islands for streaks, partitioned top-N for top products, range-join for stickiness, `LAG` deltas, DAU/MAU. The data is synthetic (seed = 42, ~183k events) and deterministic, and the cases come with regression tests: pytest checks that the SQL keeps returning the expected metrics after any generator change.

## Interview Q&A

<details>
<summary>❓ What are gaps-and-islands and how do you solve them in SQL?</summary>

Gaps-and-islands is the task of finding continuous runs in a stream of events: streaks, activity periods, "consecutive days". The classic solution is to subtract `ROW_NUMBER()`, computed in a window ordered by date, from the date.

Within a continuous run the difference is constant; on a gap it changes — so the stream is cut into islands that are then collapsed with `GROUP BY user_id, grp`. A `DISTINCT` on (user, date) is mandatory beforehand.

— Nikita Boyarkin
</details>

<details>
<summary>❓ How do you compute top-N within a group?</summary>

With a subquery using `ROW_NUMBER() OVER (PARTITION BY group ORDER BY metric DESC)`, followed by an outer `WHERE rn <= N`. Ranking inside each group is independent, and the metric's order defines "top". For equal metric values that should share the same place, use `RANK()` or `DENSE_RANK()`.

— Nikita Boyarkin
</details>

## Links

- [SQL Analytics Case Study](/projects/sql/) — 26 cases on DuckDB with regression tests
- [Why the aggregate lies: cohort retention triangles](/posts/cohort-triangles-retention/) — stickiness read alongside retention
