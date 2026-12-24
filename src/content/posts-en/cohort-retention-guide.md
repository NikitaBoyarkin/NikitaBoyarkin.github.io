---
title: "Cohort retention analysis"
date: 2025-04-10
updated: 2026-08-25
category: guide
image: /images/og/cohort-retention-guide.png
tags:
  - retention
  - cohort-analysis
  - python
  - pandas
  - doka
excerpt: "The cohort retention matrix in Pandas: why the aggregate lies, how to build a triangular table, what its limitations are, and what it actually says about the product. With a real case from volta-banking."
related:
  - /projects/cohort/
  - /posts/rfm-segmentation-practical/
  - /posts/bayesian-ab-testing/
  - /posts/telegram-reporting-bot/
keywords:
  - cohort analysis Python
  - cohort retention matrix pandas
  - user retention by cohort
draft: false
---

## Short version

Cohort analysis groups users by when they started and tracks what share returns in each subsequent period. It answers "does the product retain users over time" — more honestly than a single retention number.

A cohort is a group of people whose first action fell in the same period (usually a month). The retention matrix: rows are cohorts, columns are months since start, and a cell is the share who returned. The result is a triangular table: fresh cohorts have only the first columns filled in.

## Example

Building the matrix in Pandas. Input: an `events` table with `user_id` and `event_date`:

```python
import pandas as pd
import numpy as np

df = pd.read_csv(
  'events.csv', parse_dates=['event_date']
)

# Month of first action = cohort
cohort = (
  df.groupby('user_id')['event_date'].min()
  .reset_index()
  .rename(columns={'event_date': 'cohort_month'})
)
cohort['cohort_month'] = (
  cohort['cohort_month'].dt.to_period('M')
)

# Merge the cohort back onto events
events = df.merge(cohort, on='user_id')
events['activity_month'] = (
  events['event_date'].dt.to_period('M')
)
# Month number since start (period diff)
events['period'] = (
  events['activity_month'].astype('int64')
  - events['cohort_month'].astype('int64')
)

# Matrix: unique users per cohort
counts = (
  events
  .groupby(['cohort_month', 'period'])
  ['user_id'].nunique()
  .reset_index()
)
size = cohort.groupby('cohort_month')['user_id'].nunique()
retention = counts.pivot(
  index='cohort_month',
  columns='period',
  values='user_id',
)
# Divide by cohort size → shares
retention = retention.divide(size, axis=0)
```

The output `retention` is a DataFrame where `retention.loc['2025-01', 3]` is the share of the January cohort that returned 3 months later.

<iframe src="/demos/cohort/index.html" title="Triangular retention matrix: cohorts in rows, months since start in columns, hover over a cell" height="520" loading="lazy" style="width:100%;border:0;border-radius:10px"></iframe>

## How to write it

### Defining a cohort

A cohort is set by the point of the first action. What counts as "first" is decided by the question:

- **First visit** — for a product where activity means showing up.
- **First purchase** — for monetization and LTV.
- **Registration** — for onboarding metrics.

First visit is the safer default: it catches everyone who reached the product. First purchase excludes those who signed up but never bought — that's a separate story.

### Period

The period is the step between columns. A month is the standard for B2C, a week for early startups with a fast cycle, a day for mobile games. Choose the period so that within it most users make at least one return visit.

### Period offset

`period` is the difference between the activity month and the cohort month. `period = 0` is the start month, `period = 1` is the next month. This is not "calendar month number 2", but "month N since the start of that particular cohort".

## How to understand it

### Why the matrix is triangular

The "January 2025" cohort has `period` 0, 1, 2 by March. The "March 2025" cohort has only `period` 0 at the same point. So the upper-right corner is empty — future periods haven't happened yet. These aren't missing data; it's the structure.

### The right edge is unreliable

Later columns have fewer cohorts, so the column average jumps around. If `period = 6` contains only one cohort, its 35% is not "retention at month six" but "retention of one cohort". Don't draw conclusions about long-term retention from the right edge until 5–10 cohorts have accumulated.

### Column 0 = 100% by definition

In month zero the customer is always present — they just started. So `period = 0` is always 100% (or close). This column carries no retention signal; it's the baseline. It's kept as a self-check: if `period = 0` isn't 100%, there's a bug in the code.

### Diagonals and seasonality

If every cohort dips at `period = 3`, that's a product cycle. If a dip hits all cohorts at once in a particular calendar month, that's seasonality or a shared problem (an outage, a release). The "by calendar month" diagonal catches seasonality; the "by period" diagonal catches the product cycle.

### Aggregate retention lies

A single "30% monthly retention" can mean:

- All cohorts retain at 30%.
- New cohorts retain 50%, old ones have slid to 10%.

The second case is a product problem, but the aggregate hides it. The cohort matrix separates these scenarios: the rows show who is holding and who is falling.

## Limitations

The cohort matrix is a powerful but not the only tool. Here is what it doesn't show:

### Classic cohort ≠ rolling retention

A classic cohort matrix counts retention as "was the user active at least once in period N". Rolling retention (or return retention) counts differently: a user is retained if they returned in period N **or later**. Rolling retention is always greater than or equal to classic retention and better reflects long-term loyalty, but it misses "gaps" in activity.

### No weighting by activity

The matrix doesn't distinguish a user who shows up once a month from one who shows up every day. For "engagement" metrics (daily active, session length) you need separate tools — on top of the cohort breakdown.

### Comparing cohorts is not an A/B test

A retention difference between the "January" and "February" cohorts can be caused by seasonality, a change in traffic channels, or audience composition — not only by a product change. For causal conclusions you need an A/B test inside a single cohort.

### Small cohorts are noisy

If a cohort has fewer than ~100 users, retention shares jump from 0% to 100% from period to period. For B2B or niche products with few customers, cohort analysis is better done by week or day rather than by month.

### Survivorship bias in long-term columns

The right edge of the matrix consists of cohorts that "survived" to that period. If the product changed — and it does — older cohorts lived through a different version of the product. Their retention doesn't predict how new cohorts will behave at the same ages.

## Tips

- Define the cohort to fit the question: visit / purchase / registration.
- `period = 0` is always 100% — if it isn't, look for a bug in the code.
- The right edge of the matrix is unreadable with few cohorts — don't draw conclusions.
- Slice by channel, platform, plan: cohorts from paid ads behave differently from organic ones.
- Retention without a goal is just a number. Compare against the product's benchmark or past cohorts.
- Refresh the matrix monthly; shifting the step recalculates all cohorts.
- Don't confuse retention with churn: retention = share who returned, churn = share who left.

## In practice

In [volta-banking](https://github.com/NikitaBoyarkin) — neobank analytics — the cohort matrix found a step-change that the aggregate hid. In September 2024 the progress bar in the KYC flow was changed (project 2: the A/B test gave +4.82 pp, p<0.0001). Cohorts before and after the fix diverged:

- Post-fix cohorts (Sep–Dec 2024) show M1 retention **10–12 pp higher** than pre-fix cohorts.
- All cohorts plateau by M5–M6 — a natural segment of loyal users.
- The post-fix plateau settles higher (~25–28%) — the fix lifted both activation and long-term retention.

What the matrix gave that the aggregate could not:

- You can see exactly where it improved (M1, not M0) — so the fix affected return, not start.
- You can see the plateau — meaning that after M5, pushing retention is more expensive than pushing activation.
- Slices by channel and plan revealed a 3× LTV gap between Premium and Free — a separate monetization hypothesis.

Startup recipe:

1. Take raw events, define the cohort by first visit.
2. Compute `period` via the difference of `astype('int64')` periods (faster and cleaner than `apply`).
3. Pivot into a matrix, divide by cohort size.
4. Read column M1 first — it's the most sensitive to onboarding quality.
5. Add slices: channel, plan, platform. One slice = one hypothesis.
6. Compare cohorts before/after a product change — the step-change is visible in the rows.

## Interview Q&A

<details>
<summary>❓ How does retention differ from churn?</summary>

Retention is the share of users who returned in period N. Churn is the share who left. In the simple case `retention + churn = 1`, but the definitions diverge: retention is counted from the original cohort, while churn is often counted from the active base at the start of the period. So "retention 30%" and "churn 70%" may describe different things. Clarify the definition on the spot.

— Nikita Boyarkin
</details>

<details>
<summary>❓ Should a cohort be defined by first visit or first purchase?</summary>

Depends on the question. First purchase — for monetization, LTV, RFM. First visit — for retention as presence, onboarding, activation. A common mistake is computing retention from purchases in a freemium product where 80% never pay: the matrix will show "everyone churns", even though users aren't buying, they are coming back. Match the definition to the metric the question asks about.

— Nikita Boyarkin
</details>

<details>
<summary>❓ Why is the right edge of the cohort matrix unreliable, and how do you live with it?</summary>

Later columns have fewer cohorts — by March the "January" cohort has reached M2, while "March" has only reached M0. An average for column M6 over a single cohort is not "retention at month six", it's the retention of one cohort.

Live with it this way: don't draw conclusions about long-term retention until the column holds 5–10 cohorts; for LTV forecasting use only filled columns and a decay model, not an average over the right edge.

— Nikita Boyarkin
</details>

## Links

- **[Cohort Analysis with Python](https://github.com/NikitaBoyarkin/volta-banking)** — full cohort matrix code + visualization in the volta-banking project.
- **[Cohort Analysis — Wikipedia](https://en.wikipedia.org/wiki/Cohort_analysis)** — basic terminology and history of the method.
- **[Retention Cohorts — Amplitude](https://amplitude.com/blog/cohort-retention-analysis)** — a product view of cohorts: when to choose which type of retention.
- **[How to Lie with Retention](https://andrewchen.com/how-to-lie-with-retention-curves/)** — Andrew Chen on how retention curves are manipulated (and how not to fall for it).
- **[Volta Dashboard](https://github.com/NikitaBoyarkin/volta-banking)** — interactive dashboard with a cohort matrix, slices, and an LTV model.
