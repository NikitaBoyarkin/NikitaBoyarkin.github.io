---
title: "Feature Impact: how to measure a feature's effect when A/B isn't possible"
date: 2026-08-27
category: guide
image: /images/og/feature-impact-analysis.png
tags:
  - causal-inference
  - feature-impact
  - ab-testing
  - statistics
excerpt: "When a feature has already shipped or randomization is impossible, the A/B test stays silent. A causal framework — CUPED, DiD, synthetic control, propensity matching — isolates the feature's clean effect from observational data without mistaking self-selection for benefit."
related:
  - /posts/ab-calibration-simulation/
  - /posts/bayesian-ab-testing/
  - /projects/volta/
keywords:
  - feature impact analysis
  - causal inference product
  - difference in differences
  - synthetic control
  - CUPED
draft: false
---

## Short version

A feature shipped to 100% of users, no A/B test was run, and the product manager asks: "did it do anything?" The usual answer is to compare adoption rate and retention among users who used the feature.

That's self-selection bias: users who found and turned on the feature on their own are almost always more engaged than those who didn't.

The retention difference isn't the feature's effect — it's the difference between two types of users.

Feature Impact Analysis is a methodological framework that separates a feature's causal effect from selection bias.

When a clean A/B isn't possible (the feature is already in production, there are network effects, or ethical or legal constraints on randomization), causal inference methods step in.

The toolkit: CUPED to boost metric sensitivity, propensity matching to balance groups, difference-in-differences for staggered rollouts, synthetic control for geo experiments, and uplift modeling for heterogeneous effects. Below — how to pick a method for the case and which traps wait at each step.

## Why you need a causal framework

Four risks make naive pre/post comparisons or "adoption comparisons" unfit for decisions:

- **Self-selection bias.** Users who discover a feature on their own differ systematically in motivation, engagement, and LTV. The observed difference in metrics is a blend of the feature's effect and the difference between user types.
- **Winner's curse.** If decisions are made only from A/B "winners," the aggregate effect estimate is inflated: large positive results get published, while null and negative ones stay in the drawer.
- **Proxy metric trap.** Optimizing for an intermediate metric (CTR, session depth) harms the North Star — a textbook Goodhart's Law case. Spotify explicitly warns that a short-term proxy win doesn't guarantee North Star growth.
- **Unintended harm.** A local win on the target metric can break guardrail metrics: revenue, latency, NPS, error rate. Without guardrails you learn about the damage after the fact.

## Metric hierarchy and boosting sensitivity

Before choosing an estimation method, work out which metric you're estimating. The North Star (Spotify's Time Spent Listening, Airbnb's Nights Booked) is measured in quarters — useless for a sprint. The experiment metric (OEC) needs to be sensitive, valid as a proxy, and fast: the effect should show up in a week, not a quarter.

| Layer | Example | Time to detect | Owner |
|-------|---------|----------------|-------|
| North Star | Weekly Active Pinners, Nights Booked | Quarter/year | CPO |
| Input metrics | Onboarding completion, invites sent | Month | Product team |
| Experiment metric (OEC) | Streaming hours, active days per user | Week/sprint | Data Analyst |
| Guardrail metrics | Revenue, latency, SRM, NPS | Week | Platform/Trust |
| Counter metrics | Support tickets, chargebacks | Month | Ops/Finance |

You can raise a metric's sensitivity even before choosing a method. CUPED (Controlled-experiment Using Pre-Experiment Data) reduces variance using covariates from the pre-period: if ρ is the correlation between covariate and metric, the effect's variance drops by a factor of `(1 − ρ²)`. At ρ = 0.7 the SE shrinks by about 29% — equivalent to doubling the sample size without growing it.

MLRATE (Meta) does the same via ML-based regression adjustment, while learned composite metrics (ShareChat/Moj, KDD 2024) deliver up to 78% power gain over the delayed North Star. Triggered analysis (LinkedIn XLNT) restricts analysis to users who were actually exposed, cutting noise from those the feature never reached.

## Method selection tree

The estimation method depends on the data structure, not on preferences. The first question is whether you can randomize cleanly.

```
Can you run an A/B test?
├── YES → Standard A/B (t-test / CUPED / MLRATE)
│   ├── Need heterogeneity? → Causal Forest (EconML), Uplift (CausalML)
│   └── Network effects? → Cluster-randomized experiment
│
└── NO (feature already shipped, randomization impossible)
    ├── Staggered rollout? → Difference-in-Differences (Callaway & Sant'Anna)
    ├── One treated geo + donors? → Synthetic Control
    ├── Sharp threshold? → Regression Discontinuity Design
    ├── Can you randomize encouragement? → Encouragement Design + IV
    └── Rich pre-treatment covariates? → Propensity Score Matching / Weighting
```

Every method has one key assumption that either holds or doesn't — no third option. PSM requires unconfoundedness (all confounders measured) and overlap. DiD requires parallel trends and no anticipation. Synthetic Control requires donors to lie in the convex hull and be free of spillover.

IV requires relevance, exclusion restriction, independence, and monotonicity — valid instruments are rare, and the method estimates LATE (on compliers), not ATE.

## Propensity Score Matching: balancing observational data

When a feature is opt-in and you have rich pre-treatment covariates, PSM builds a synthetic control: each user who enabled the feature is matched to a similar user from the control group by propensity score — the probability of being treated given those covariates.

```python
import pandas as pd
import numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.neighbors import NearestNeighbors

covariates = ['age', 'income', 'tenure_days', 'engagement_score']
ps_model = LogisticRegression(max_iter=1000)
ps_model.fit(df[covariates], df['treatment'])
df['propensity_score'] = ps_model.predict_proba(df[covariates])[:, 1]

# Caliper = 0.2 * SD(logit propensity) — standard heuristic
logit_ps = np.log(df['propensity_score'] / (1 - df['propensity_score']))
caliper = 0.2 * np.std(logit_ps)

treated = df[df['treatment'] == 1].copy()
control = df[df['treatment'] == 0].copy()
nn = NearestNeighbors(n_neighbors=1)
nn.fit(control[['propensity_score']])
distances, indices = nn.kneighbors(treated[['propensity_score']])
mask = distances.flatten() <= caliper

matched_df = pd.concat([treated[mask], control.iloc[indices.flatten()][mask]])
att = (
    matched_df[matched_df['treatment'] == 1]['outcome'].mean()
    - matched_df[matched_df['treatment'] == 0]['outcome'].mean()
)
print(f"ATT = {att:.4f}")
```

Key rules: no post-treatment variables in the propensity model — that breaks identification immediately. Always check common support: if treated propensity is 0.7–0.9 and control is 0.1–0.3, there is no overlap, so trim. And run balance diagnostics before and after matching: the standardized mean difference for every covariate should fall below 0.1.

The weighting version (IPW) instead of matching:

```python
df['ipw'] = np.where(
    df['treatment'] == 1,
    1 / df['propensity_score'],
    1 / (1 - df['propensity_score']),
)
ate_ipw = (
    (df['outcome'] * df['ipw'] * df['treatment']).sum() / (df['ipw'] * df['treatment']).sum()
    - (df['outcome'] * df['ipw'] * (1 - df['treatment'])).sum()
      / (df['ipw'] * (1 - df['treatment'])).sum()
)
```

PSM estimates ATT (the average effect on the treated), not ATE. Say this explicitly in the report: the question was "did the feature help those who used it?", not "would the feature help a random user?".

## Difference-in-Differences with staggered rollout

If the feature rolled out to cohorts at different times (countries, segments, platforms), DiD works: compare the before/after change in the metric between treated and control cohorts.

Classic TWFE regression (`outcome ~ treated + post + treated*post`) with staggered adoption yields biased estimates because of "forbidden comparisons" (Goodman-Bacon 2021) — already-treated cohorts are used as controls for newly treated ones.

The fix is modern estimators: Callaway & Sant'Anna (2021) or Borusyak-Jaravel-Spiess (2024).

```python
import statsmodels.formula.api as smf

df['did_term'] = df['treated'] * df['post']
model = smf.ols('outcome ~ treated + post + did_term', data=df).fit(
    cov_type='cluster',
    cov_kwds={'groups': df['user_id']},  # cluster SE at assignment level
)
# Coefficient on did_term is the ATT
```

For staggered rollout — `diff-diff` with the Callaway & Sant'Anna estimator:

```python
from diff_diff import CallawaySantAnna

cs = CallawaySantAnna()
results = cs.fit(
    panel_data,
    outcome='revenue',
    unit='user_id',
    time='week',
    first_treat='first_exposure_week',  # 0 = never treated
    aggregate='event_study',
)
results.print_summary()
```

A mandatory check is the pre-trend placebo: DiD coefficients for periods before treatment should be near zero. If an "effect" is visible before launch, parallel trends is violated and the whole estimate is invalid.

## Synthetic Control for geo experiments

One treated geo (country, region, city) plus several untreated donor geos — that's the synthetic control scenario. The method builds a weighted combination of donors that reproduces the treated geo's metric as closely as possible before treatment, then compares it with the actual outcome after.

Discord applied SCM to Voice Messages (Brazil vs Synthetic Brazil), Glovo to its courier ranking algorithm in Constanța, PayPal to Delta CV.

Key constraints: donors must not be exposed to spillover (if the feature leaks from Brazil into Argentina through shared users, Synthetic Brazil is contaminated), the pre-period must be long enough, and the result is local — you can't extrapolate to other markets.

Placebo test: pretend in turn that each donor is the treated unit and check that the true treated unit really stands out against the distribution of placebo effects.

## Heterogeneity: who the feature helps and who it hurts

The average effect is half the answer. The other half is who the feature works for. Uplift modeling (CausalML) and Causal Forest (EconML) estimate CATE — the conditional average treatment effect by segment — and answer the business question "who should we show the feature to?".

```python
from econml.dml import CausalForestDML
from sklearn.ensemble import GradientBoostingRegressor, GradientBoostingClassifier

est = CausalForestDML(
    model_y=GradientBoostingRegressor(),
    model_t=GradientBoostingClassifier(),
    discrete_treatment=True,
    cv=5,
)
est.fit(df[y_name], df[t_name], X=df[x_names])
treatment_effects = est.effect(df[x_names])
lb, ub = est.effect_interval(df[x_names])
```

Uplift Random Forest from CausalML produces a Qini curve: how much better the uplift model is than random targeting. If the Qini score is positive and stable on holdout, it makes sense to show the feature only to the segment with positive predicted uplift, and hide it from the segment with negative uplift. That turns an analytical finding into a product policy.

## Guardrail metrics and validation

Any causal analysis without guardrails is optimization in the dark. Airbnb reports that ~25 experiments per month are flagged by guardrails, and ~20% are stopped.

Meta uses SRM (Sample Ratio Mismatch) as a trust guardrail — if the actual group ratio differs from the expected one, the experiment is invalid until the cause is found.

For observational estimates the analogous guardrails are: check that there is no regression on revenue, latency, error rate, or NPS.

Robustness is checked three ways:

- **Placebo / falsification tests.** Pre-trend placebo for DiD, donor placebo for SCM, fake cutoff for RDD, A/A for ML counterfactuals. If the method finds an "effect" where none can exist, the method is broken.
- **Sensitivity analysis.** Rosenbaum bounds: how strong an unmeasured confounder would have to be to flip the result. Oster bounds: the degree of selection on unobservables relative to observables.
- **DoWhy refutation.** Replace treatment with a random variable, drop a random subsample, add a placebo common cause — if the estimate "jumps" under these, it can't be trusted.

A Twitter/X study (2021) showed that standard observational methods (matching, regression adjustment, IPTW) in most cases don't even get the sign of the effect right relative to ground-truth RCTs. Conclusion: observational estimates are always validated through placebo tests and sensitivity analysis, and decisions are made with the estimate's fragility in mind.

## Decision framework

Once you have an estimate, the decision isn't reduced to "positive effect → ship." The decision matrix:

| Scenario | Action |
|----------|--------|
| Experiment: positive effect + clean guardrails | Roll out to 100% |
| Experiment: positive effect + guardrails negative | Escalate; revenue/latency severity = stop |
| Experiment: null effect, but positive CATE for a segment | Targeted rollout (uplift modeling) |
| Observational: positive, but sensitivity fragile | Don't roll out to 100%; gather more data or run a validation A/B |
| Observational: positive + robust + consistent with business logic | Roll out with a 5–10% holdback group for 30–90 days |

The holdback group is the only honest way to confirm an observational estimate: keep 5–10% of users without the feature for 30–90 days and compare. If the observed effect matches the predicted one, the feature stays; if they diverge, roll it back.

## Takeaways

- The A/B test remains the gold standard. If you can randomize cleanly, no causal method gives greater validity. Causal inference is a tool for when A/B is impossible, not a replacement for it.
- Self-selection bias is the main enemy of observational analysis. The difference between users who turned the feature on themselves and those who didn't is almost never equal to the feature's effect. Ignoring this systematically inflates the perceived value of features.
- Modern DiD is mandatory for staggered rollouts. Classic TWFE regression with staggered adoption gives biased estimates due to forbidden comparisons. Use Callaway & Sant'Anna or Borusyak-Jaravel-Spiess.
- Synthetic Control is the choice at the geo level, but with hard constraints: donors must not be exposed to spillover, the pre-period must be long, and the result is local.
- Uplift modeling answers the business question "who should we show it to?". CausalML and EconML let you build a targeted policy — show the feature only to the segment with positive CATE.
- Guardrail metrics protect against local optimization. Without them you learn about damage to revenue or retention after the fact. SRM, latency, error rate, and NPS are a mandatory part of the report, not an optional appendix.
