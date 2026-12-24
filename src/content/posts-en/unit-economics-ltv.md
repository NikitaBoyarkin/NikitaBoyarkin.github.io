---
title: "Unit economics: CAC, LTV, payback and cohorts"
date: 2026-08-27
category: guide
image: /images/og/unit-economics-ltv.png
tags:
  - unit-economics
  - ltv
  - cac
  - monetization
excerpt: "Unit economics boils a product down to one question — does the business earn more on each customer than it spends to acquire them. A breakdown of CAC, LTV, CM1/CM2, payback, and why the aggregate lies on cohorts."
related:
  - /posts/cohort-retention-guide/
  - /posts/rfm-segmentation-practical/
  - /projects/volta/
  - /projects/product-ab-funnel/
  - /glossary/ltv/
  - /glossary/cac/
keywords:
  - unit economics
  - LTV
  - CAC
  - payback period
draft: false
---

## Short version

Unit economics is a way of accounting for revenue and costs per unit that brings money into the business: a customer, an order, a subscription, a ride. It comes down to one ratio — does the company earn more from a unit than it spends to acquire and serve it. If yes, the product can be scaled; if not, growth accelerates losses rather than profit.

Two anchor metrics: **CAC** — the cost of acquiring one customer, and **LTV** — the profit from that customer over their entire lifetime in the product. A healthy ratio is LTV to CAC of at least 3:1. Below that, the business earns less than it puts into marketing. Above 5:1, it is under-investing in growth and losing market share.

For a product analyst, unit economics isn't a financial model for investors — it's a working tool: it shows which channels pay back, which cohorts "carry" the product, and which burn money. This guide covers the formulas, when to use each metric, the cohort breakdown, and the typical traps.

## The basic formula and where it works

The canonical unit economics formula reduces to the LTV-to-CAC ratio:

```
LTV : CAC ≥ 3 : 1
```

- **CAC** (Customer Acquisition Cost) — marketing spend divided by the number of customers acquired in the same period. If 25,000 ₽ was spent on targeted ads in a month and 50 buyers came in, CAC = 500 ₽.
- **LTV** (Lifetime Value) — profit from a customer over the entire cycle of their relationship with the product. The classic formula: `LTV = (AVp − VC × AVp) × RPR`, where `AVp` is average order value, `VC` is variable cost per unit (as a share), and `RPR` is the repeat purchase rate over the period.

This model works well when the product has stable repeat purchases and a known lifetime: e-commerce, a fixed-price subscription, delivery. When the cycle is long and customer behavior varies widely, there is no single LTV — you need the cohort approach (below).

## CM1 and CM2: margin before and after marketing

LTV/CAC is the final cut. Inside the product, two intermediate metrics are more useful:

- **CM1** (Contribution Margin 1) = Revenue per unit − Variable cost per unit. Shows what's left after the product's cost of goods (raw materials, delivery, payment processing fee, support), but before marketing.
- **CM2** (Contribution Margin 2) = CM1 − CAC. Shows whether anything is left after acquiring the customer — that is, whether the unit pays for itself.

CM1 answers "are we selling at a profit on the product", CM2 answers "are we selling at a profit on the business". The difference between them is marketing. If CM1 is positive and CM2 is negative, the product is profitable but acquisition channels are burning margin: you can lower CAC, change channels, or raise LTV. If CM1 is negative, the product is unprofitable at the cost-of-goods level, and no marketing will fix that.

An alternative form, convenient for top-down calculation:

```
CM = (ARPU − CPA) × UA
```

where `ARPU` is average revenue per user (including those who didn't buy), `CPA` is cost per acquisition action, and `UA` is the number of users acquired. `ARPU = ARPPU × CR`, where `ARPPU` is revenue per paying user and `CR` is purchase conversion. This form is handy when you have traffic-level data rather than individual customer records.

## Payback period and LTV:CAC — two different metrics

A common confusion: LTV:CAC and payback period measure the same thing. They don't.

- **LTV:CAC** — the ratio of lifetime profit to acquisition cost. How many rubles of profit each ruble of marketing brings over the customer's entire lifetime.
- **Payback period** — how many months it takes for profit from a customer to cover CAC. If CAC = 500 ₽ and monthly CM2 = 125 ₽, payback = 4 months.

LTV:CAC shows whether a customer pays back in principle. Payback shows how fast. At the same LTV:CAC of 3:1, a product with a 2-month payback is dramatically more resilient than one with an 18-month payback: shorter cash return cycle, less exposure to market shifts, lower working capital requirement.

At early stages, payback matters more than LTV:CAC: while the product is young, the LTV forecast horizon is short, and the only thing you can genuinely measure is whether a customer pays back for themselves before the data goes stale. For a mature product with a long history, LTV:CAC becomes the more reliable metric.

## Unit economics by cohort: why the aggregate lies

The main mistake when working with LTV is computing a single metric for the whole product. Real LTV depends on when the customer arrived and through which channel. A cohort that came in January via contextual ads and a cohort that came in June via the referral program have different CAC, different conversion, different churn — and therefore different LTV. The aggregate averages them out and hides the signal.

The cohort breakdown solves this: customers are grouped by month of first purchase, and CAC, LTV, and payback are computed separately for each cohort. The result is a triangular matrix: rows are cohorts, columns are months since first purchase, cells are cumulative profit from the cohort by that month.

Specifically, why the aggregate lies:

- **Fresh cohorts show low LTV** — they simply haven't had time to accumulate purchases. Comparing them on equal terms with mature cohorts makes it look like the product is degrading. In reality it's an artifact of short observation.
- **Channels get mixed together.** Paid traffic with high CAC and organic traffic with zero CAC rolled into one LTV:CAC give an "average hospital temperature". A paid channel may be loss-making, with organic masking it.
- **Seasonality blurs the signal.** Cohorts that started in-season behave differently from out-of-season cohorts — even with no product changes.

## Python: cohort calculation and interpretation

A working calculation in pandas. Input: a `users` table with channel and acquisition cost, and an `orders` table with revenue, profit, and date:

```python
import pandas as pd

users = pd.DataFrame({
    'user_id': [1, 2, 3, 4, 5],
    'channel': ['organic', 'organic', 'paid', 'paid', 'paid'],
    'cac': [0, 0, 500, 500, 500],
    'registered_at': pd.to_datetime([
        '2024-01-05', '2024-01-10',
        '2024-01-08', '2024-01-12', '2024-01-15',
    ]),
})

orders = pd.DataFrame({
    'user_id': [1, 1, 2, 3, 3, 4, 5],
    'profit': [1500, 900, 1200, 2400, 1800, 600, 300],
    'order_date': pd.to_datetime([
        '2024-01-15', '2024-02-10', '2024-01-20',
        '2024-01-20', '2024-02-15', '2024-01-25', '2024-02-01',
    ]),
})

# Cohort = month of first purchase
orders['order_month'] = orders['order_date'].dt.to_period('M')
first = (
    orders.groupby('user_id')['order_date'].min()
    .dt.to_period('M')
    .rename('cohort')
)
orders = orders.join(first, on='user_id')
orders['period'] = (
    orders['order_month'].astype('int64')
    - orders['cohort'].astype('int64')
)

# Cumulative profit by cohort and period
cohort_profit = (
    orders.groupby(['cohort', 'period'])['profit']
    .sum()
    .groupby(level=0)
    .cumsum()
    .reset_index()
)

# Cohort size and LTV matrix
size = orders.groupby('cohort')['user_id'].nunique()
ltv_matrix = cohort_profit.pivot(
    index='cohort', columns='period', values='profit'
).divide(size, axis=0)

# CAC by channel
cac_by_channel = users.groupby('channel')['cac'].mean()
print('CAC by channel:')
print(cac_by_channel)
print('\nCumulative LTV per customer by cohort:')
print(ltv_matrix.round(1))
```

The output gives two things. First, CAC by channel, so you see what a customer costs in each source. Second, a triangular matrix of cumulative LTV, where `ltv_matrix.loc['2024-01', 1]` is the profit from the January cohort by its first month of life.

Take the hypothetical numbers from the calculation above. The `paid` channel has CAC = 500 ₽, `organic` — 0 ₽. Cumulative LTV by month 1 for the January cohort is 600 ₽. It looks like the paid channel has already paid back: 600 > 500. But by M2, cumulative LTV diverges across users: some made a repeat purchase, others left. By M3 cumulative LTV is 1,250 ₽ in one cohort and 400 ₽ in another.

Interpretation:

- The `paid` channel pays back within a 1–2 month horizon for "strong" cohorts and doesn't pay back for "weak" ones. This isn't a channel problem — it's an audience selection problem. Hypothesis: targeting needs to be tighter.
- The `organic` channel always pays back because CAC = 0. But its volume is limited, and relying on it alone means capping growth.
- Payback period for the paid channel on a "strong" cohort is 1 month. On a "weak" one it never arrives. This means LTV:CAC = 3:1 on average across the paid channel is false comfort: the average hides loss-making cohorts.

The conclusion invisible from the aggregate: the paid channel works only for part of the cohorts. Without the cohort breakdown this would stay hidden behind an "average" LTV:CAC of 2:1, and the decision would be "increase the paid budget". The right decision is to segment the audience before scaling.

## Typical traps

LTV isn't a "true" number, it's a forecast. It depends on the horizon, on how you calculate churn, and on which margin you assume. Several mistakes recur more than others:

- **LTV "lies" on early cohorts.** A fresh cohort's cumulative LTV is always low — simply because little time has passed. Extrapolating it to the full lifecycle is an error: you're projecting linearly something that in fact decays along a curve. If you need to estimate the LTV of a cohort that has lived 2 months, either wait or use a decay model (retention curve → integral), but don't compute "monthly LTV × 12".
- **Confusing payback and LTV:CAC.** "LTV:CAC = 3:1, so everything is fine" — no. If payback is 18 months, the business freezes cash for a year and a half, and any market shift during that time turns 3:1 into 1:1. Payback and LTV:CAC measure different things: the first is speed of return, the second is full payback. Track both.
- **Not splitting units by channel and period.** Conversion differs across channels. Adding Yandex Direct and the referral program into one CAC gives an average that describes neither channel. Compute CAC and LTV separately for each traffic source.
- **Not including advertising in costs.** If you compute LTV as revenue without subtracting CAC, you get "the customer brought 1,000 ₽". But if 1,200 ₽ was spent acquiring them, the unit is loss-making. LTV is profit, not revenue.
- **Including all inventory rather than what was sold.** If 200 units were purchased and 120 sold, variable costs must be counted on the 120 sold. Otherwise unit cost is understated and LTV is overstated.
- **ARPU ≠ ARPPU.** ARPU divides by all users, ARPPU only by paying ones. Mixing them produces an error equal to the purchase conversion factor. If conversion is 6%, ARPU = ARPPU × 0.06 — a 16-fold difference.

## Conclusions

Unit economics isn't a final report for an investor, it's an analyst's working tool. Its value isn't a single LTV:CAC number, but the fact that it forces you to split by channel, cohort, and period — and see where the product earns and where it burns.

Minimal starting set: compute CAC by channel, build a cohort matrix of cumulative profit, estimate payback for each cohort separately. If payback arrives within 2–3 months for most cohorts, the product can be scaled. If payback never arrives for a third of cohorts, scaling will accelerate losses, and what needs fixing isn't marketing but the product or audience selection.

LTV is a forecast, not a fact. Any LTV number has a confidence interval, and the shorter the observation horizon, the wider that interval. For early cohorts work with payback, for mature ones with LTV:CAC. And never merge them into a single metric: they answer different questions.
