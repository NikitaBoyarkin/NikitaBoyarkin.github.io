---
title: "Churn + uplift: who should get a discount (causal targeting)"
date: 2026-08-27
category: guide
image: /images/og/churn-uplift-discount.png
tags:
  - retention
  - churn
  - causal-inference
  - uplift
excerpt: "Predicting churn is half the task. The other half is working out who a discount will actually retain, and who doesn't need one or is even put off by it. A two-stage pipeline: churn diagnostics → causal targeting with uplift models."
related:
  - /posts/cohort-retention-guide/
  - /projects/volta/
  - /posts/feature-impact-analysis/
  - /projects/promo/
keywords:
  - churn analysis
  - uplift model
  - who should get a discount
  - causal targeting
  - CATE
draft: false
---

## Short version

Users are leaving, and the product team's first reaction is to hand out discounts to everyone "at risk." That's a mistake: some of them would have stayed anyway (a wasted discount), some will leave no matter what incentive you offer, and a discount might even drive others away.

The right pipeline has two stages. First, churn diagnostics: who is leaving, why, which segments and leading indicators are involved. Then, causal targeting: among those "at risk," who has a positive causal effect from a discount — CATE above zero.

Only those people are worth touching. The success metric isn't the churn score, it's uplift on a randomized A/B group.

## Who leaves: a typology of churn

Before building a model, fix the definition of churn. Without one rule, metrics and conclusions drift. Hard churn: the user performed no target action within window `T` (7, 14, or 30 days). Soft churn: a sharp drop in activity relative to the baseline period.

Churn types split along two axes. By source: voluntary (deleted the account, unsubscribed) and involuntary (subscription didn't renew, bank blocked the card). By timing: early (leaving in the first days or weeks, before completing onboarding) and late (stopped coming back after two years).

Separately, there's paid churn among paying users and seasonal lulls in activity (no logins in summer, returns in autumn). Seasonality isn't churn: it needs its own segment, or the metric gets distorted.

| Type | What it is | Signal |
|------|------------|--------|
| Voluntary | User left on their own | Account deletion, unsubscribe |
| Involuntary | Product removed the user | Subscription didn't renew, card blocked |
| Early | Leaves in the first days/weeks | Didn't finish onboarding |
| Late | Leaves after long-term use | Stopped coming back after months |
| Paid | Churn among paying users | Subscription cancellation |
| Seasonal | Temporary lull | No logins in summer, returns in autumn |

Action: pick an inactivity threshold and lock it in as the baseline. Different thresholds change the metric and the conclusions. Compare churn rate only within comparable segments — paying users leave for different reasons than free ones.

## Why they leave: leading indicators and segmentation

Once churn is defined, segment. Break users down by cohort, platform, and plan. Compare churn vs retained behavior: action frequency, time in product, NPS. The goal is to find 3–5 leading indicators that appear ahead of time, not at the moment of departure.

| Indicator | Why it matters | Response |
|-----------|----------------|----------|
| Drop in login frequency | Losing the habit | Push / re-engagement |
| Onboarding not completed | Never got value | Hint, help on day 2 |
| Viewed "Delete account" | Explicit intent signal | Triggered chat / offer |
| Decline in core feature use | Engagement falling | Personalized email |
| NPS drop | Early sign of dissatisfaction | Feedback + retention offer |

Actionable findings from typical patterns:

- Early churn is more often tied to poor onboarding — improve the first session.
- Paid churn is best predicted by a decline in core feature use, not NPS.
- Returning after 30+ days of inactivity is unlikely — focus on the first 7–14 days.
- Survivorship bias: if you analyze only those who stayed, you risk missing the reasons people left.

Survival analysis (Kaplan–Meier, Cox PH via `lifelines`) and correlations work for finding leading indicators. Validate out-of-time: an indicator that works on train but doesn't hold on a held-out sample isn't an indicator.

## Churn scoring: the churn model

The target variable is binary (left / stayed). Features fall into four groups.

| Group | Examples |
|-------|----------|
| Behavior | Login frequency, sessions, key events, time since last visit |
| Monetization | ARPU, LTV, recent payment amounts, time since last purchase |
| Product | Number of features used in the period, errors, support tickets |
| Context | Acquisition channel, country, device, account age |

Models: logistic regression as baseline, XGBoost / LightGBM / random forest as working models. Metrics: ROC-AUC, precision@k, recall, F1. The class is almost always imbalanced (churn 5–15%), so look at the PR curve and calibration, not just AUC.

```python
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.metrics import precision_recall_curve, average_precision_score
from lightgbm import LGBMClassifier

# features — user feature mart over the activity window
# target — churn_label (1 = left within window T after the cut)
X_train, X_test, y_train, y_test = train_test_split(
    features, target, test_size=0.2, stratify=target, random_state=42
)

model = LGBMClassifier(
    n_estimators=400, learning_rate=0.05, max_depth=6,
    class_weight="balanced", random_state=42
)
model.fit(X_train, y_train)

proba = model.predict_proba(X_test)[:, 1]
prec, rec, _ = precision_recall_curve(y_test, proba)
print(f"PR-AUC: {average_precision_score(y_test, proba):.3f}")

# churn_score for the whole scoring set
features["churn_score"] = model.predict_proba(features)[:, 1]
```

The main feature trap is future leakage. No feature should contain anything that became known after the moment the intervention decision is made. If you trained on data where "time since last purchase" was measured at the end of the window while the decision is made at its start, the model will learn future churn and be useless.

## Uplift targeting: who should get a discount

The churn model says who will leave. It doesn't say who a discount will retain. Those are two different tasks. A discount may be unnecessary for loyal users (they'd have stayed anyway) and useless for those who will leave regardless. What you need is an estimate of the causal effect — CATE (Conditional Average Treatment Effect).

Users split into four groups by their response to the incentive.

| Group | Response | What to do |
|-------|----------|------------|
| Sure things | Stay even without a discount | Don't spend budget |
| Persuadables | Leave without a discount, stay with one | Give the discount |
| Lost causes | Leave either way | Don't spend budget |
| Sleeping dogs | Might leave because of the discount (annoyed by the email) | Avoid |

The uplift model's goal is to find Persuadables. Churn score doesn't work here: a high churn score says how likely someone is to leave, not how sensitive they are to the intervention. Lost causes also have high churn scores — and a discount is useless for them.

Approaches to estimating CATE:

| Approach | Idea |
|----------|------|
| Two-model (T-learner) | Two models: on treated and control. Difference of predictions = uplift |
| S-learner | One model with the treatment flag as a feature. Simple, but underestimates the effect |
| X-learner | T-learner correction via segment weighting |
| Causal Forest | Nonlinear CATE estimation via an ensemble of trees with honest splitting |

Metrics: Qini coefficient and AUUC (Area Under Uplift Curve) — the causal-effect analogues of ROC-AUC. Final validation: a randomized A/B test estimating ITT and CATE.

```python
import pandas as pd
from causalml.inference.meta import XLearner
from causalml.inference.tree import CausalRandomForestRegressor
from sklearn.ensemble import RandomForestRegressor, RandomForestClassifier

# df — historical A/B test on discounts
# W — treatment flag (1 = received discount, 0 = control)
# Y — binary outcome (1 = retained)
# X — feature matrix (same as churn model + context)

learner = XLearner(
    outcome_learner=RandomForestClassifier(n_estimators=300, random_state=42),
    effect_learner=RandomForestRegressor(n_estimators=300, random_state=42),
)
learner.fit(X=df[feature_cols], treatment=df["W"], y=df["Y"])

df["cate"] = learner.predict(X=df[feature_cols])

# ranking: uplift × churn_score × LTV
df["target_value"] = df["cate"] * df["churn_score"] * df["ltv"]
df = df.sort_values("target_value", ascending=False)
```

Important: an uplift model needs a historical randomized experiment. If discounts were handed out not at random but "by business logic" (to whoever complained), the model will learn selection bias, not the intervention's effect. Without A/B, you can't build uplift honestly.

## Case: predicted uplift 0.15, actual lift 3pp

The model predicted uplift of 0.15 — a user offered the discount would buy 15 percentage points more often than without it. We send it to 1,000 such users. Actual lift: 3pp. What went wrong?

This is a significant deviation from the model's expectation, and the cause is the two-model approach's bias. In a T-learner the variances of the two models add up, and at the edges of the distribution you get inflated uplift predictions — false-high. The model is confident where there is little data.

Diagnostics and fix:

- Validate uplift on an honestly randomized group, not on a hold-out from training. An A/A check on a random subsample should give lift ≈ 0.
- Move from T-learner to X-learner or Causal Forest — they correct the bias through weighting.
- Retrain on a larger dataset with additional feature engineering for covariates (channel, plan, prior activity).
- Check treatment/control imbalance: if treated is 5% of the sample, variance blows the estimate apart.

The discount isn't "too small" — that's not the reason. And uplift "always coming in 70–80% below prediction" isn't normal, it's a symptom of broken validation. A proper model on proper randomization produces lift close to the predicted CATE, within the confidence interval.

## The pipeline

The full pipeline from data to campaign:

1. Collect features over the activity window (no future leakage)
2. Train the churn model → churn_score
3. Use a historical A/B test on discounts (or run a new one)
4. Train the uplift model → CATE
5. Rank by uplift × churn_score × LTV
6. Launch the campaign for Persuadables
7. Measure the result in a new A/B test

Discount business logic isn't only CATE. Size: fixed amount, percentage, or personalized via LTV. Channel: push / email / SMS / in-app — accounting for cost and spam risk. Constraints: campaign budget, communication frequency, expiry. Ethics and cannibalization: a discount shouldn't systematically devalue the product, or you'll degrade monetization among users who were paying full price.

Pitfalls:

- Future leakage in features — the most common reason a model "works on train, is dead in production."
- Treatment/control imbalance in historical data.
- Discounts correlate with seasonality and promotions — control for that via covariates.
- The effect may depend on the channel, not only the discount size. Test the channel separately.

## Takeaways

- Fix the churn definition and inactivity threshold before starting analysis. Different thresholds mean different metrics and different conclusions.
- Early churn is an onboarding problem, late churn is a decline in core feature use. Treat them with different measures, not one "retention offer for everyone."
- Churn score ≠ uplift. Lost causes have high churn scores, and a discount is useless for them. The targeting goal is Persuadables, not "everyone who is leaving."
- An uplift model requires a randomized A/B test. On biased historical data it learns selection bias, not a causal effect.
- The two-model approach inflates variance and gives false-high uplift. Validate on an honestly randomized group, and move to X-learner / Causal Forest.
- Rank by `uplift × churn_score × LTV`, not by churn score alone. The offer should go where the causal effect is largest, not where the churn risk is largest.
