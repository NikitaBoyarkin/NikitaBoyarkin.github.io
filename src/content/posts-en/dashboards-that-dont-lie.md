---
title: "Dashboards that don't lie: principles of product visualization"
date: 2026-08-22
updated: 2026-08-25
category: guide
image: /images/og/dashboards-that-dont-lie.png
tags:
  - python
excerpt: "A dashboard doesn't lie on purpose — it leaves things out: observation age, context, where exactly the aggregate was computed. Five principles that keep product dashboards honest."
related:
  - /projects/streamlit/
  - /projects/supabase/
  - /posts/cohort-triangles-retention/
  - /projects/sales-calls/
keywords:
  - dashboard principles
  - product visualization
  - dashboard doesn't aggregate
  - honest analytics
  - streamlit dashboard
draft: false
---

## Short version

A dashboard isn't a picture, it's a claim. "Retention 45%" on a chart looks just as tidy as "retention 45%, true only for cohorts older than 3 months." Visualization must carry caveats, not hide them.

Five principles that keep dashboards honest:

- **The dashboard rearranges, it doesn't aggregate.** The calculation lives once in SQL/the pipeline; the dashboard reads ready-made metrics and lays them out along axes.
- **The caption is more precise than the chart.** Unit, window, observation age, definition of "active" — all of it in the title, not in a comment.
- **Compare like with like.** Cohorts of the same age, periods of the same length, segments with the same denominator.
- **Empty is data.** No data ≠ zero. Unclosed cohorts, missing events, N<30 — show them explicitly.
- **One panel, one question.** A zoo of 30 charts answers no question at all.

## Example

The mistake: the dashboard recomputes the metric on the fly from raw events.

```python
# ❌ Dashboard aggregates again — everyone gets their own answer
df = read_all_events()
retention = df.groupby(["cohort", "age"]).agg(...)
```

Right: the calculation is in the pipeline, the dashboard lays out what's ready.

```python
# ✅ Pipeline computed it once, dashboard reads it
retention = pd.read_parquet("metrics/retention.parquet")
st.line_chart(
    retention.pivot(index="cohort", columns="age", values="pct")
)
```

## How to write it

1. **Metric in the pipeline, caveat in the caption.** Chart title: "M1–M12 retention, cohorts by signup month, %". Everything that matters for interpretation goes in the title.
2. **Observation age on every cohort chart.** Don't fill unclosed cells with zeros; label them "cohorts younger than 6 months not shown" or leave them empty.
3. **Definitions next to the metric.** "Active = ≥1 session", "revenue = net, after refunds" — as the first line of the panel description.
4. **Significance threshold.** Show small N in gray or tagged "<30 — don't draw conclusions".
5. **One panel = one question.** Onboarding funnel, cohort retention, MRR by plan — three panels, three questions.

## How to understand it

### Why "the dashboard doesn't aggregate" is a principle, not an architectural detail

If two dashboards compute "retention" from the same events with different queries, they'll produce different numbers and start a war over "whose chart is right." When the metric is computed in one place (SQL view, parquet, pipeline), dashboards differ only in axes, not in numbers. Metric disagreements are almost always different aggregation code, not different eyesight.

### Empty is data

A cohort matrix with an empty bottom-right corner says "these cohorts are still too young" — that's information. A dashboard that silently turns empty into zero tells a lie: "retention dropped to zero." Same with missing events, with N<30, with tracking switched off.

### Beauty doesn't replace honesty

Gradient palettes and animated transitions don't make a number correct. The first rule of dashboard review isn't "is it pretty?", it's "which data isn't shown, and why."

## Tips

- Label every axis and every unit — "items", "%", "€", "month since signup".
- Sort segments by size, not alphabetically — the eye finds the main thing faster.
- The "rearranging" check: delete the dashboard — the numbers in the SQL pipeline should remain.
- For thresholds (KPIs), show both the target line and the confidence band.
- Mobile context: tables scroll, key KPIs go at the top, not deep down.

## In practice

In [Product Analytics Dashboard (Streamlit)](/projects/streamlit/) the dashboard reads precomputed metrics over a synthetic SaaS dataset (8,000 users): AARRR funnel, cohort retention, MRR/ARPU/logo churn, segments. The panel "rearranges" ready-made aggregates instead of recomputing them from raw events — one answer, no matter who opens the dashboard.

[Sales Calls Analytics Dashboard](/projects/sales-calls/) follows the same scheme: a 4-step funnel with drop-off broken down by type, weighted contact losses, engagement by hour and day. And [Supabase](/projects/supabase/) has a dashboard that "reshapes, does not aggregate" on top of RLS.

## Interview Q&A

<details>
<summary>❓ Why shouldn't a dashboard aggregate data itself?</summary>

Because two panels computing one metric with different code will produce different numbers and start a fight over "correctness." When the metric is computed once in the SQL pipeline, dashboards differ only in axes and filters, not in values. A metric disagreement almost always means "different aggregation code", not "different eyesight".

— Nikita Boyarkin
</details>

<details>
<summary>❓ How do you show unclosed cohorts and small samples?</summary>

Unclosed cohorts — an empty triangle in the matrix with an explicit observation-age label, not zero. Small samples (N<30) — in gray, with no conclusions and a significance threshold. The rule: empty is data, and the dashboard should say so in words rather than silently turning empty into zero.

— Nikita Boyarkin
</details>

## Links

- [Product Analytics Dashboard (Streamlit)](/projects/streamlit/) — AARRR, cohorts, MRR on synthetic SaaS data
- [Sales Calls Analytics Dashboard](/projects/sales-calls/) — call funnel with drop-off breakdown
- [Why the aggregate lies: cohort retention triangles](/posts/cohort-triangles-retention/) — observation age at the data level
