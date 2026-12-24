---
title: "Reproducible data pipelines: from seed to CI"
date: 2026-08-18
updated: 2026-08-25
category: guide
image: /images/og/reproducible-data-pipelines.png
tags:
  - python
  - sql
excerpt: "Analytics starts not with a chart, but with a pipeline you can re-run. A typed event catalog, seeded generators, regression tests in CI — how to set up data so conclusions are repeatable."
related:
  - /projects/posthog/
  - /projects/supabase/
  - /projects/sql/
  - /projects/airflow/
keywords:
  - reproducible data pipeline
  - typed event catalog
  - seeded data generator
  - data regression tests
  - CI for analytics
draft: false
---

## Short version

An analyst's conclusion is worth exactly as much as the ability to re-check it. If a number can't be reproduced — by running one script with the same input — it isn't a number, it's an impression. So an analyst's first deliverable isn't a chart, it's a pipeline that re-runs.

Three pillars of reproducibility:

- **Seeded generator** — synthetic data is deterministic (fixed seed), giving the same result run after run.
- **Typed event catalog** — a single source of truth about which events exist in the product and with which properties.
- **Regression tests in CI** — code and data can't quietly go stale: a generator change that breaks a metric stops the build.

## Example

A typed event catalog is a schema describing an event, its properties, and its required fields:

```python
# event_catalog.py — source of truth for the event
class Event(TypedDict):
    name: str
    user_id: str
    ts: int  # unix ms
    properties: dict

EVENTS = {
    "app_open": {"required": ["user_id"]},
    "signup": {"required": ["user_id", "channel"]},
    "trial_start": {"required": ["user_id", "plan"]},
    "subscribe": {"required": ["user_id", "plan", "amount_usd"]},
}
```

A seeded generator — the same data on every run:

```python
import numpy as np
import pandas as pd

rng = np.random.default_rng(42)  # determinism
n = 10_000
df = pd.DataFrame({
    "user_id": np.arange(n),
    "signup_month": rng.integers(0, 18, n),
    "sessions_per_week": rng.poisson(3, n),
})
```

## How to write it

1. **Event catalog first.** Without a schema, the generator will churn out improvisations. Describe the events and required properties — then the generator, the import code, and the tests all read the same truth.
2. **Seed and only seed.** No "random" runs: `np.random.default_rng(seed)` and fixed parameters. Changing the seed is a deliberate change to the data, not noise.
3. **Separate generation from computation.** The generator writes the raw dataset; the analytics pipeline reads it. One generator → many reports with identical inputs.
4. **Regression tests on metrics.** For every calculation, an invariant: "sum across segments = total", "count of unique ≥ 0", "funnel is non-increasing". A failing test means a change in data or code broke something.
5. **CI as the guard.** `pytest` + linter run on every push. The pipeline can't "quietly rot."

## How to understand it

### Why synthetic data is legitimate

Learning and portfolio data are almost always synthetic — and that's fine as long as it's labelled honestly. Synthetic data doesn't replace real data, but it's excellent for testing methodology: known ground truth, controlled noise, repeatable experiments. "Synthetic data makes the methodology battle-tested": simulation doesn't make a method correct, but it makes verifying the method possible.

### The event catalog is a contract between teams

When an event gains a field that isn't in the catalog, it's either a new property (update the catalog) or an import bug (catch it with a test). The catalog isn't documentation "for later", it's the type that code is written against.

### Data tests ≠ code tests

Code can be syntactically valid and still produce wrong metrics. So tests check not functions, but data invariants: key uniqueness, ranges, consistency of aggregates. This guards against regressions the compiler can't see.

## Tips

- One seed for the whole dataset, not one per row — otherwise correlations across tables fall apart.
- Never change event properties silently: a catalog break is a new minor version.
- Scrub PII fields at generation time, not in the report — fewer chances of a leak.
- Compute metrics once in SQL/the pipeline; let the dashboard "rearrange" instead of re-aggregating.
- A regression test for every metric you show externally: if it isn't tested, it can break silently.

## In practice

In [TaskFlow — PostHog Product Analytics Pipeline](/projects/posthog/) the event catalog is the single source of truth: a typed dictionary of events read by the traffic generator, by capture/identify/group with PII scrubbing, and by the analysis. CI (`pytest` + `ruff`) + Docker + `render.yaml` for deployment. Analytics reads the same events the simulator sends — no divergence between "data" and "report".

In [Product Analytics + A/B on Supabase](/projects/supabase/) the principle is taken all the way: SQL views compute the funnel, cohorts, MRR, DAU — the Streamlit dashboard merely "rearranges" what's already computed instead of aggregating on the fly. Row Level Security isolates data by organization at the database level.

## Interview Q&A

<details>
<summary>❓ How do you ensure analytical calculations are reproducible?</summary>

With three things: a seeded generator that produces the same data on every run, a typed event catalog as a single source of truth, and regression tests on metric invariants that run in CI. If a metric can't be recomputed by running a script with the same input, it isn't a metric, it's an impression.

— Nikita Boyarkin
</details>

<details>
<summary>❓ Why test data and not just code?</summary>

Code can be syntactically correct and still produce wrong metrics: the generator changed, a field became nullable, the funnel stopped being monotonic. Tests on data invariants — key uniqueness, ranges, consistency of aggregates — catch regressions the compiler can't see.

— Nikita Boyarkin
</details>

## Links

- [TaskFlow — PostHog Product Analytics Pipeline](/projects/posthog/) — event catalog + simulator + CI
- [Product Analytics + A/B on Supabase](/projects/supabase/) — "dashboard rearranges, doesn't aggregate" + RLS
- [SQL Analytics Case Study](/projects/sql/) — regression tests on SQL invariants
