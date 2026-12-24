---
title: "Volta case study: funnel, A/B, and retention on synthetic neobank data"
date: 2026-08-20
updated: 2026-09-27
category: decision-log
image: /images/og/volta-neobank-case-study.png
tags:
  - ab-testing
  - retention
  - statistics
  - funnel
  - segmentation
excerpt: "A full product analytics cycle on a synthetic neobank: where the funnel leaked, how CUPED and an A/A test kept Type I error honest, what cohort triangles showed, and why 4 segments beat 125 cells."
related:
  - /projects/volta/
  - /posts/cohort-triangles-retention/
  - /posts/cohort-retention-guide/
  - /posts/ab-calibration-simulation/
  - /posts/bayesian-ab-testing/
keywords:
  - neobank product analytics
  - KYC funnel conversion
  - A/B test CUPED
  - cohort retention analysis
  - bank customer segmentation
draft: false
---

## Short version

Volta is a portfolio training case: neobank analytics on synthetic data, where every result is reproducible (seeded pipelines) and every decision passes a ship-gate. Four sequential projects: **funnel** → **A/B test** → **retention** → **segmentation**. What follows isn't a "results report" but a decision log: where users were lost, how we stopped statistics from lying, and what came out of it.

## Context: why synthetic data

There is no production bank data, and teaching datasets don't give a systematic picture. So the data was generated with a fixed seed: a deterministic pipeline, repeatable from run to run. That changes the working culture: any conclusion can be re-checked by rerunning, not "taken on trust". Synthetic data isn't a substitute for real data, but for methodology it's more honest than silently borrowing someone else's.

## Funnel: where onboarding leaked

We computed the onboarding funnel up to the first productive action. The bottleneck by step conversion was **KYC** (**56.6%**); the largest absolute loss was at registration (**2,682** users) — different metrics pointing to different steps.

Hypothesis: the form was too long and lacked intermediate confirmation. Changing the flow (KYC split into steps with a progress indicator) lifted conversion **55.8% → 61.5%**: **+5.72pp at Z = 5.82, p < 0.0001**, above the MDE of **+5pp**.

Effect estimate: with a realistic audience that is ≈ **€208.5K over 12 months** at an ROI of about **13.9×** on **€15K** dev cost (payback 5.6 months). Lifetime LTV here is converted to monthly ARPU and summed across the cohorts of the year — otherwise the same lifetime would be counted twelve times.

The numbers are synthetic, but the estimation mechanics are the same as for a real fix: conversion × number of users × ARPU × months the cohort lives.

## A/B: how we kept statistics from lying

The funnel result said "there is an effect", but it had to be verified as an experiment, not as a slice. Test design:

- **CUPED** with the covariate "number of sessions before the test" — removed part of the noise without growing the sample.
- **A/A test** before launch: Type I error = **0.050**, within noise around **5%** — the method doesn't imagine significance.
- **Bonferroni** for multiple metrics (conversion, time to completion, abandonment rate) — multiplicity control.
- **Ship-gate**: release only if the confidence interval doesn't cross zero and the effect agrees with the business threshold.

The lesson isn't in the numbers but in the order: calibrate the instrument first, then draw conclusions. An A/A test is cheap; a silently broken test is expensive.

## Retention: what the triangles showed

Retention was measured with cohort triangles (signup month × age), not "the average across everything".

Reading along the diagonal: post-fix cohorts hold **61–67%** at M1 versus **51–53%** for older ones, **M3 retention +9.2pp**, which gives **+€282K/year in incremental LTV** (the same synthetic estimate).

The observation: the new onboarding improves both the first week (users reach value faster) and month 3 (less churn after the "honeymoon"). Without triangles this conclusion would have been hidden behind the average.

A caveat I added later: a pre/post test gives correlation, not causality — it ignores the shared monthly trend.

So the effect was double-checked with a difference-in-differences design: **ATT +9.09pp, 95% CI [+6.21; +11.96]**, flat pre-trends, placebo ≈ **0**; activation under the naive estimate is **+6.29pp** versus **+4.92pp** under DiD. The step along the diagonal isn't a coincidence with the trend.

## Segmentation: 4 profiles instead of 125 cells

On a set of behavioural features (transactions per month, average ticket, savings, logins, P2P, revenue) we ran clustering, not classic RFM: at a neobank "activity" is broader than purchases.

We got **4 segments with a personalized monetization strategy**: Power Users (upsell), Growth Users (cross-sell), Casual Users (retention campaigns), Dormant Users (reactivation). Rule: one segment = one action = one success metric.

## Where the effect didn't work

An average effect is a convenient way to notice nothing.

HTE slice of the A/B test by age: 35–44 gave **+11.0pp** (**p < 0.001**), while **45+ gave +1.4pp and was not significant**.
At the same time, via the referral channel 45+ convert worse than all other segments (**4.8%** versus **29.6%** for the anchor) — and yet within 45+ referral remains the best channel (**64.1%**). The friction there is trust, not UX, and splitting the form doesn't fix it.

The second limitation is sample size: there are few post-fix cohorts, so estimates on them are noisy. **+€282K/year** is an order of magnitude, not a forecast.

## Lessons

| Lesson | What confirms it in the case |
|---|---|
| **Calibrate the instrument first** | A/A test before launch: Type I error stayed within noise around **5%** — the test didn't imagine significance. Cheaper than a week spent dissecting a false positive. |
| **Compare cohorts of the same age only** | Comparing "new" and "old" without accounting for age lies upward. Triangles aren't decoration, they're how you avoid lying. |
| **A segment without an action is garbage** | **4** segments with a personalized monetization strategy work better than **125** cells without one. |
| **Synthetic data is honest when labeled** | All numbers are synthetic, but the estimation mechanics (conversion × users × LTV) are the same as for a real fix. |
| **The average effect hides segments** | HTE slice: 35–44 **+11.0pp** versus 45+ **+1.4pp** (not significant). |

## In practice

The case is reproducible end to end: data is generated by a seeded pipeline, each of the four projects is a separate script with a ship-gate.
The run order matches the decision order: funnel → A/B → retention → segmentation.

Order matters more than method: calibrate the instrument first, then draw conclusions. Then even synthetic data yields a methodology you can carry over to real data.

## Links

- [Volta Neobank — Product Analytics](/projects/volta/) — four parts of the case with code and charts
- Case parts: [funnel](/projects/volta/funnel/) · [progress bar A/B](/projects/volta/ab/) · [retention](/projects/volta/retention/) · [segmentation](/projects/volta/segmentation/)
- [KYC 45+ breakdown](/projects/volta/kyc-45/) — where the non-significant effect in the older segment came from
- [Causal validation of KYC (DiD)](/projects/volta/causal-kyc/) — causal estimate instead of pre/post
- [Cohort retention analysis](/posts/cohort-retention-guide/) — how to build the triangular matrix
- [Calibrating A/B methods with simulation](/posts/ab-calibration-simulation/) — how each module was verified
- [Why the aggregate lies: cohort retention triangles](/posts/cohort-triangles-retention/) — the tool used to read retention
- [Why we moved to Bayesian A/B testing](/posts/bayesian-ab-testing/) — an alternative framework for the same questions
