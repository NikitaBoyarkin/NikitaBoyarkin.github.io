---
title: "CatBoost vs LightGBM — a bake-off on uplift, churn and conversion"
description: "Blanket promotion loses 29.5k ₽ per 10,000 contacts; targeting the top uplift decile returns +59.5k ₽ with CatBoost and +12.9k ₽ with LightGBM, and the Qini gap of +0.0137 survives the bootstrap."
star:
  situation: "The claim that CatBoost wins on categorical features is checked on one seed and without a known effect, so the library's advantage and the targeting advantage look identical"
  task: "I needed to compare CatBoost and LightGBM on data shaped like product data, and to separate the library's advantage from the uplift-modelling advantage and the price of constraints"
  action: "Two synthetic generators with known coefficients, S- and T-learners from scikit-uplift, Qini with a paired bootstrap, money from basket size and contact cost, SHAP out of the model itself, every README cell pinned to a reference by test"
  result: "Targeting the top decile returns +59.5k ₽ per 10,000 contacts against −29.5k ₽ for blanket promotion, and the CatBoost–LightGBM Qini gap of +0.0137 does not close in the bootstrap"
track: experiments
dataset: synthetic
hero: images/catboost-bakeoff.svg
ogImage: /images/og/catboost-bakeoff.png
proof:
  - value: "+59.5k ₽"
    label: "CatBoost S-learner profit per 10,000 contacts against −29.5k ₽ for blanket promotion"
    kind: measured
  - value: "+0.0137 Qini"
    label: "CatBoost over LightGBM, 95% bootstrap [+0.0080; +0.0205], share of positive resamples 1.00"
    kind: measured
  - value: "0.00001 AUC"
    label: "the price of monotone constraints in the churn model — quality holds, the explanation becomes defensible"
    kind: derived
impact:
  - "Blanket promotion is loss-making: −29.5k ₽ per 10,000 contacts at an observed ATE of 7.9% and a 10 ₽ contact cost"
  - "Top-decile uplift targeting: CatBoost S-learner +59.5k ₽, oracle +48.0k ₽, LightGBM +12.9k ₽"
  - "Qini: CatBoost S-learner 0.055, T-learner 0.053, LightGBM 0.040; the CatBoost–LightGBM gap is +0.0137 [+0.0080; +0.0205]"
  - "S-learner vs T-learner: +0.0012 [−0.0014; +0.0035], 81% positive resamples — a gap inside the noise, stated as such"
  - "Churn: ROC-AUC 0.8346 for CatBoost against 0.8114 for LightGBM; monotone constraints cost 0.00001 AUC, integer codes instead of cat_features cost 0.0033"
  - "26 tests check every README table cell against reference/metrics_reference.json — change the model without re-pinning a number and the suite goes red"
tools:
  - Python
  - CatBoost
  - LightGBM
  - scikit-uplift
  - pandas
  - SHAP
  - pytest
  - uv + ruff
date: 2026-11-30
updated: 2026-11-30
github: https://github.com/NikitaBoyarkin/catboost-bakeoff
bet: "Blanket promotion loses money not because there is no effect, but because the average effect sits below the cost of a contact: only targeting on a heterogeneous effect earns anything."
failureBar: "A verdict on the library is accepted only as a paired difference with an interval: if the bootstrap covers zero, the gap is declared noise — which is exactly what happened to S-learner versus T-learner."
retro: "The hypothesis that CatBoost wins on high-cardinality categoricals held on churn (+0.0232 AUC) and on uplift (+0.0137 Qini), but it did not become 'CatBoost always wins': on speed LightGBM is three times faster, and on fit-trek the library's edge drowns in 190 positives."
related:
  - /projects/causal/
  - /projects/crm-experiment-lab/
  - /projects/churn/
  - /projects/ml/
---

## Situation

The claim that CatBoost beats LightGBM on categorical features is repeated in interviews and blog posts, but there is usually nothing to check it against on your own stack: a real dataset does not know the true effect, and a comparison on a single seed proves nothing — a genuine library advantage and a lucky split look the same.

Two questions the product asks more often than "which library is better" sit on top of that. Who should get the promotion, if some customers react negatively to a discount while others would have bought anyway. And what actually drives churn, in a model that can be shown at a retention review rather than only in a notebook.

## Task

I needed to compare CatBoost and LightGBM on data shaped like product data, and to separate three effects that usually get mixed into one conclusion: the gain from native categorical handling, the gain from uplift modelling against blanket promotion, and the price of constraints — monotone rules and categories replaced by integer codes.

## Actions

### Data with a known truth

Two generators with explicit coefficients. `src/dgp.py` is an RCT over 160,000 customers with a heterogeneous effect and sleeping dogs: in loyal segments the promotion's effect is negative, so the average effect and targeting diverge. `src/churn_dgp.py` is churn over 60,000 customers with monotone drivers and random intercepts for 300 cities and 120 acquisition campaigns. The true `p0`, `p1` and `tau` are stored separately and never enter training — otherwise there would be nothing to check the model against. One seed for everything, 42: a different setting changes the numbers, not the conclusions.

### Uplift: who to invite

`SoloModel` (treatment as a feature) and `TwoModels` (two classifiers) from `scikit-uplift`, on top of CatBoost and LightGBM. Qini and uplift@10% are computed on a test set where both arms are visible. Money is computed as `uplift@10% × 10,000 × basket − 10 ₽ × 10,000` — the units marketing discusses the campaign in, not the units of a ranking metric.

### Churn: high-cardinality categoricals

Four variants of one task on one split: native `cat_features`, the same with `monotone_constraints`, the same as integer codes, and LightGBM with the `category` dtype. SHAP comes from `CatBoost.get_feature_importance(type="ShapValues")` rather than a third-party model parser, so the explanation describes exactly the object that ships to production.

### A third dataset: a check on someone else's product

Trial-to-subscription conversion on `fit-trek` — 999 users who started a trial. Features are computed strictly before the trial starts, trial-day sessions are excluded, and the subscription lands 6–17 days after signup, so the target is never visible to the model. This dataset exists so the method is checked on data the bake-off was not tuned on.

### Pinning the numbers

`run.py --write-reference` writes `reference/metrics_reference.json`; `tests/test_readme_numbers.py` checks every README table cell and the top-5 SHAP order against it, and `tests/test_reference.py` compares a fresh run to the reference. 26 tests across six modules. Change the model without re-pinning the numbers and the suite goes red.

Platform reproducibility is handled separately. CatBoost is not bit-identical across OS and CPU: on Linux the same lockfile shifts Qini by ~3e-4. Exact equality is therefore checked only on the reference macOS arm64 machine, and CI carries a 1e-3 tolerance — three times the observed drift and roughly fourteen times smaller than the gap the README argues about. A real pipeline change does not fit inside it.

## Result

**Uplift.** Observed ATE 7.9% against a true 6.9%: the generator knows the truth, the model only sees outcomes. Blanket promotion at a 10 ₽ contact cost and an 89.5 ₽ basket returns **−29.5k ₽** per 10,000 contacts. Top-decile targeting: CatBoost S-learner **+59.5k ₽** (Qini 0.055, uplift@10% 17.8%), CatBoost T-learner +35.0k ₽ (0.053, 15.1%), LightGBM T-learner +12.9k ₽ (0.040, 12.6%), the true-`tau` oracle +48.0k ₽ (0.055, 16.5%).

**CatBoost vs LightGBM.** Paired bootstrap on Qini: **+0.0137 [+0.0080; +0.0205]**, 1.00 of resamples positive. The gap is real.

**S-learner vs T-learner.** **+0.0012 [−0.0014; +0.0035]**, 81% of resamples positive. The interval covers zero: the higher uplift@10% of the S-learner is a lucky top decile, not a proven method advantage. The working default is therefore chosen on another ground — the S-learner is simpler, and the T-learner is used when treatment and control need separate interpretation.

**Churn.** Base churn rate 36.9%. ROC-AUC: CatBoost with `cat_features` **0.8346** (PR-AUC 0.7633, Recall@10% 24.5%, Lift@10% 2.45), the same with monotone constraints 0.8346 (0.7634, 24.5%, 2.45), the same with integer codes instead of categories 0.8313 (0.7582, 24.2%, 2.42), LightGBM with `category` 0.8114 (0.7336, 23.9%, 2.39).

The price of each decision, measured as ΔROC-AUC: **monotone constraints — 0.00001**, so "more silent days → higher risk" is free and makes the model defensible; **integer codes instead of `cat_features` — 0.0033**: small, but the meaning goes with the quality, because the tree splits on `city_137 > city_082` and that explanation cannot be shown to the business; **CatBoost vs LightGBM — 0.0232 AUC** in CatBoost's favour on this scheme.

The top-5 by SHAP matches the generator: `days_since_last_order`, `orders_30d`, `sessions_14d`, `tenure_days`, `failed_payments`. The model found the causal structure, not a split artefact.

**Trial conversion.** 999 users, 190 purchases — a 19.0% rate. ROC-AUC (5-fold OOF) **0.746** with a 0.712–0.782 interval, PR-AUC 0.338, Recall@10% 19.5%, Lift@10% 1.95. Five features carry 82% of the SHAP attribution, and they are not "acquisition channel" but recency and intensity of use before the trial. Depth 3 gives 0.746, depth 4 gives 0.733, depth 6 gives 0.726: on 190 positives deep trees memorise the funnel, so the model keeps `depth=3` rather than the grid's best.

**Speed.** On the uplift leg LightGBM trains 3.0–3.3 times faster: 5.04 s against 15.20 s for the S-learner and 16.66 s for the T-learner (from `fit_seconds` in `reference/metrics_reference.json`, macOS arm64). That is enough to pick LightGBM where the categoricals are low-cardinality.

## What I learned

"Library A is better" is a statement about the data scheme, not about the library. CatBoost won on churn, where 300 cities and 120 campaigns genuinely carry signal, and won on uplift — but the same edge disappeared on fit-trek with 190 positives, and that is the correct result rather than a failure: a difference you cannot show with an interval is not knowledge.

The second lesson is about what makes a comparison a comparison. The paired bootstrap turned "CatBoost looks better" into +0.0137 [0.0080; 0.0205] and "the S-learner looks better" into +0.0012 [−0.0014; 0.0035] — that is, into a refusal to conclude. Without the interval both claims would have sounded equally confident, and one of them would have been false.

The third is about money. While the effect was measured in Qini, the loss-making nature of blanket promotion was invisible: a ranking metric does not know the price of a contact. Converting to roubles per 10,000 contacts made obvious what was already obvious to marketing and not at all obvious to the model.

## Discussion points

- **Why compare against blanket promotion rather than propensity scoring.** What is measured is "uplift targeting beats blanket promotion", not "uplift beats an ordinary propensity model": the second arm does not exist in the lab, and passing one off as the other would be a substitution.
- **Why the S-learner stays the default at equal quality.** The interval covers zero, so there is nothing to compare the methods on; the simpler model wins, and the T-learner is taken for separate interpretation.
- **Why the CI tolerance is part of the conclusion, not infrastructure trivia.** Without an explicit tolerance the test either fails on platform drift or stops catching real changes; 1e-3 separates one from the other.
- **What I would do differently.** Add the second arm — propensity scoring — and confirm profit on a holdout instead of recomputing it from the observed ATE.

## Limitations

Synthetic data: the coefficients are chosen, not estimated. "CatBoost is better" holds for this data scheme, not for data in general.

One seed for everything: the bootstrap intervals cover test uncertainty, not generator uncertainty.

A 50/50 split with equal arms is a simplification. A real CRM split is closer to 90/10, and the variance of uplift@k grows with the imbalance.

Profit is computed from the observed ATE; in production it has to be confirmed by a holdout experiment rather than by a model.

fit-trek was produced by a script rather than received from a product team: it is a check of the method on a familiar dataset, not external validation.

## Documentation

- `README.md` — result tables, the decision, limitations and the platform caveat.
- `src/dgp.py`, `src/churn_dgp.py` — generators carrying the true `p0`, `p1`, `tau`.
- `reference/metrics_reference.json` — the reference every README number is pinned to.
- Quick start: `uv sync` → `uv run python run.py --write-reference` → `uv run pytest`.
- `uv run pytest` — 26 tests, including the README-to-reference check.
