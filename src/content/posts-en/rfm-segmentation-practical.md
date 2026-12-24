---
title: "RFM customer segmentation"
date: 2025-04-24
updated: 2026-08-25
category: framework
image: /images/og/rfm-segmentation-practical.png
tags:
  - rfm
  - segmentation
  - customer-analytics
  - sql
  - doka
excerpt: "RFM splits customers along three axes — recency, frequency, monetary — and turns scoring into action. A practical framework with SQL, a breakdown of the nuances, and a case study."
related:
  - /projects/rfm/
  - /posts/cohort-retention-guide/
  - /posts/bayesian-ab-testing/
  - /posts/telegram-reporting-bot/
  - https://github.com/NikitaBoyarkin/volta-banking
keywords:
  - RFM segmentation SQL
  - RFM scoring quantiles
  - customer segmentation by recency and frequency
draft: false
---

## Short version

RFM segmentation places each customer along three axes:

- **Recency** — how many days have passed since the last purchase.
- **Frequency** — how many purchases in the period.
- **Monetary** — how much money the customer brought in.

Each axis gets a score from 1 to 5 based on quantiles.

The three scores together form a cell like `R5-F4-M3` — "a loyal customer with a high Recency score but an average Monetary score".

The cell is turned into a segment:

- "champions",
- "at risk",
- "lost"

> and each segment gets its own action.

The method is popular because it works on almost any transactional data and doesn't require machine learning.

It's interpretable: marketing understands "champions" without a translation.

## Example

Basic SQL to compute the three metrics for each customer over the last 12 months:

```sql
SELECT
  customer_id,
  -- Recency: days since the last purchase
  DATEDIFF(
    CURRENT_DATE,
    MAX(order_date)
  ) AS recency,
  -- Frequency: number of unique orders
  COUNT(DISTINCT order_id) AS frequency,
  -- Monetary: revenue over the period
  SUM(amount) AS monetary
FROM orders
WHERE order_date >= DATE_SUB(
  CURRENT_DATE,
  INTERVAL 12 MONTH
)
GROUP BY customer_id;
```

The output is a table with one customer per row and three numbers.

Next, those numbers are turned into scores from 1 to 5 and assembled into segments.

<iframe src="/demos/rfm/index.html" title="Interactive RFM segment map: 5×5 grid by recency and frequency, hover over a cell" height="540" loading="lazy" style="width:100%;border:0;border-radius:10px"></iframe>

## How to write it

The score on each axis is the number of the quantile the customer landed in.

Five quantiles = five scores.

In SQL it's convenient to compute with `NTILE(5)`:

```sql
WITH metrics AS (
  -- The query from the "Example" section goes here
  SELECT customer_id,
         recency,
         frequency,
         monetary
  FROM rfm_raw
),
scored AS (
  SELECT
    customer_id,
    -- Recency is inverted: fewer days = better
    6 - NTILE(5) OVER (ORDER BY recency) AS r,
    NTILE(5) OVER (ORDER BY frequency) AS f,
    NTILE(5) OVER (ORDER BY monetary) AS m
  FROM metrics
)
SELECT *,
  CONCAT('R', r, '-F', f, '-M', m) AS rfm_cell
FROM scored;
```

`NTILE(5)` splits rows into five equal-sized groups and returns the group number.

For Frequency and Monetary "more = better", so the sort is ascending.

For Recency "fewer days = better", so the score is inverted with `6 - NTILE(...)`.

Possible score values are integers from 1 to 5 on each axis. The resulting cell is a string like `R4-F3-M5`.

That gives 5 × 5 × 5 = 125 cells in total.

In practice you don't need that many segments, so cells are grouped into 5–10 business segments by rules.

## How to understand it

### Why Recency is inverted

Recency is the only axis where "less" means "better".

A customer who bought yesterday is more valuable than one who bought six months ago.

If you ignore that and score ascending, champions get `R1` and lost customers get `R5`, and the segment logic is upside down.

Inverting with `6 - NTILE(5)` puts long-absent customers in `R1` and recent ones in `R5`.

### The observation window changes the segment

The period over which the metrics are computed determines the result.

Over 30 days, frequency 2 is an active customer.

Over 365 days, frequency 2 is a one-off buyer.

Choose the window to fit the product cycle:

- for subscriptions — 1–3 months,
- for retail — 6–12 months,
- for real estate — several years.

### `NTILE` breaks on ties

`NTILE(5)` splits into equal groups of rows, not equal values.

If many customers share the same frequency (say, 1 purchase), quantile boundaries cut through a group of identical values — two customers with frequency 1 get different scores.

That's noise.

Fixes:

- Use ranks (`RANK`/`DENSE_RANK`) and split manually by thresholds.
- Agree on thresholds up front: "Recency ≤ 30 days = 5 points".
- For Frequency, treat "no purchases" as a separate zero segment.

### Quantiles vs mean

Sometimes a score is computed relative to the mean: "above average = 5".

That breaks segmentation on a skewed distribution — in e-commerce 80% of customers have 1 purchase, and "above average" catches almost no one.

Quantiles are steadier: each score holds ~20% of the base, so segments are comparable in size.

## Tips

- Pick the observation window to fit the product cycle, not the default 12 months.
- Always invert Recency — it's the most common mistake.
- Frequency = 0 (no purchases in the window) is a separate "dormant" segment; don't mix it with frequency 1.
- Build 5–10 segments, not 125. The business can't handle that many distinct actions.
- Check segment sizes: "champions" should be 5–20%, not 80%.
- The same customer lands in different segments across different windows — that's normal, not a bug.
- Monetary without Frequency means little: one large order ≠ loyalty.

## In practice

In [volta-banking](https://github.com/NikitaBoyarkin/volta-banking) — neobank analytics — I didn't use classic RFM with quantile scores 1–5.

Instead I applied K-Means to a set of behavioural features:

- transactions per month,
- average ticket,
- savings balance,
- logins per week,
- P2P transfers,
- monthly revenue.

It's an RFM-style approach: the same idea of "recency + activity + money", but in multidimensional form.

Why not classic RFM:

- At a neobank "activity" isn't only purchases.
  > Logins, P2P, and savings carry signals of loyalty, and they don't fit into R/F/M.
- K-Means on standardized features finds natural clusters instead of imposing boundaries via quantiles.
- The segments came out more meaningful:
  - "Power Users",
  - "Growth Users",
  - "Casual Users",
  - "Dormant Users"

  > tied to revenue and a monetization strategy for each cluster.

Classic RFM with quantiles is good when there isn't much data, there are exactly three features, and you need fast, interpretable segmentation without ML.

When there are more than three features and they are heterogeneous, clustering is more honest.

In both cases the main deliverable isn't the scores, it's the action per segment:

- "Dormant Users → push reactivation with cashback",
- "Growth Users → upsell to Premium".

Recipe for starting with classic RFM:

1. Compute R/F/M over a window that fits the product cycle.
2. Assign scores with `NTILE(5)`, inverting Recency.
3. Collapse the 125 cells into 6–8 segments using `CASE WHEN` rules.
4. One action and one success metric per segment.
5. Re-check after 2–4 weeks: segments shift, actions get refined.

## Interview Q&A

<details>
<summary>❓ How many segments should come out of RFM?</summary>

5–10. Fewer than five is too coarse and loses the distinctions between groups.

More than ten and marketing can't run a separate action for each one; segmentation turns into an academic exercise.

The 125 R×F×M cells are collapsed into 6–8 business segments using `CASE WHEN` rules.

> Rule: one segment = one action = one success metric.

— Nikita Boyarkin
</details>

<details>
<summary>❓ When should you choose classic RFM, and when K-Means clustering?</summary>

Classic RFM — when there are exactly three features (recency, frequency, monetary), there isn't much data, and you need interpretability without ML: the business reads the segments without translation.

K-Means — when there are more than three features and they are heterogeneous (logins, P2P, balance, channel), and quantile boundaries impose artificial thresholds.

K-Means finds natural clusters, but requires feature standardization and a stability check (reruns with different seeds).

— Nikita Boyarkin
</details>

<details>
<summary>❓ What do you do with customers whose Monetary = 0?</summary>

These are customers with zero-value purchases — refunds, free trials, accounting errors.

Don't mix them with paying customers in the general scoring.

Options:

- a separate "zero monetary" segment,
- a filter before scoring,
- or replacing Monetary with "average ticket" / "margin".

The main thing is not to hand them an M5 score by quantile if there are many zeros: they'll distort the distribution and push real big spenders into M4.

— Nikita Boyarkin
</details>

## Links

- [volta-banking — neobank RFM clustering](https://github.com/NikitaBoyarkin/volta-banking) — full analysis code with K-Means, segment profiles, and monetization strategies
- [Cohort Retention Guide](/posts/cohort-retention-guide/) — cohort analysis as a complement to RFM
- [Bayesian A/B Testing](/posts/bayesian-ab-testing/) — testing hypotheses on segments
- [RFM Dashboard](/projects/rfm/) — interactive segment map
