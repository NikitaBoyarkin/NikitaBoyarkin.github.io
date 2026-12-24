---
title: "Why we moved to Bayesian A/B testing"
date: 2025-03-15
updated: 2026-08-25
category: decision-log
image: /images/og/bayesian-ab-testing.png
tags:
  - ab-testing
  - bayesian
  - statistics
  - article
excerpt: "Frequentist p-values bred a culture of peeking: 34 of 127 experiments showed significance and then reversed. How Bayesian inference changed the workflow."
related:
  - /projects/ab/
  - /posts/rfm-segmentation-practical/
  - /posts/cohort-retention-guide/
  - /posts/telegram-reporting-bot/
keywords:
  - Bayesian A/B testing
  - peeking p-value error
  - probability of direction A/B
draft: false
---

Over 2024 the team ran 127 experiments. 34 showed early significance and then reversed once the planned sample size was reached. The cost: delayed launches, disappointed stakeholders, and creeping distrust of the data. This note is a decision-log: why we moved away from frequentist p-values to Bayesian inference.

## Short version

A post about why the team abandoned frequentist p-values in favor of Bayesian inference. It covers the mechanics of peeking, the Probability of Direction metric, and a minimal PyMC example. The reader gets a comparison of the frequentist and Bayesian approaches plus practical criteria for choosing between them — depending on experiment duration, number of metrics, and interpretation requirements.

## The peeking problem

The classical frequentist approach assumes a fixed sample size set before the experiment starts. Every time you peek at the results before reaching that size, you inflate Type I error. In practice this means: "p < 0.05 at half the sample" is not proof, it's a lottery.

We tried sequential testing with O'Brien–Fleming boundaries. It helps, but the math is opaque to product managers: "why is p < 0.05 right now if we can't stop?" is hard to explain.

<iframe src="/demos/bayesian/index.html" title="Peeking at p-values vs Bayesian posterior: move the sample size and compare how each metric behaves" height="460" loading="lazy" style="width:100%;border:0;border-radius:10px"></iframe>

## The Bayesian alternative

Bayesian inference answers not "is there an effect", but "how likely is it that the effect is positive". That reframing changes how you communicate with product.

The key metric is **Probability of Direction (PoD)**: the probability that the treatment beats the control. PoD = 0.97 reads as "with 97% probability, variant B is better". A product manager understands this without a statistics course.

A minimal PyMC example — comparing two conversion rates via beta priors:

```python
import pymc as pm
import arviz as az

# Successes and attempts per group
ctrl_s, ctrl_n = 320, 5000
trt_s,  trt_n  = 380, 5000

with pm.Model() as m:
    # Uniform priors — no strong assumptions
    p_ctrl = pm.Beta("p_ctrl", alpha=1, beta=1)
    p_trt  = pm.Beta("p_trt",  alpha=1, beta=1)
    # Likelihoods — binomial
    pm.Binomial("y_ctrl", n=ctrl_n, p=p_ctrl, observed=ctrl_s)
    pm.Binomial("y_trt",  n=trt_n,  p=p_trt,  observed=trt_s)
    # Difference and probability of a positive effect
    delta = pm.Deterministic("delta", p_trt - p_ctrl)
    trace = pm.sample(2000, tune=1000, random_seed=42)

# Probability of Direction
pod = (trace.posterior["delta"] > 0).mean()
print(f"PoD = {float(pod):.3f}")
```

`az.summary(trace)` will show posterior means, HDI, and the probability of direction. The main point: the posterior updates smoothly as data arrives, with no "significant / not significant" thresholds.

## In practice

In the [volta-banking](https://github.com/NikitaBoyarkin) project — an A/B test of a progress bar in KYC — I used the **frequentist** approach: chi-square test on KYC completion, MDE +5 pp, α = 0.05, power = 80%, duration 28 days, fixed sample size. Plus a bootstrap 95% CI for the difference in conversion. Result: +4.82 pp, p < 0.0001, effect confirmed in 7 of 11 segments.

Why not Bayesian for that particular test:

- MDE and sample size were agreed with stakeholders in advance — peeking was excluded procedurally, not statistically.
- One primary criterion, short duration — the frequentist test is faster and more understandable to the team.
- The bootstrap CI gave a business-readable estimate of the effect without MCMC.

Where Bayesian would have been more honest:

- Long experiments where stakeholders look every week — peeking is inevitable, and PoD is robust to interim checks.
- Several related metrics — a Bayesian hierarchical model handles them together, without Bonferroni corrections.
- Early stops — when you need to decide "should we continue" before the planned end, the posterior gives the probability of an effect right now.

In both cases what matters isn't the method but discipline: fix the hypothesis, primary metric, MDE, and duration in advance. Without that, Bayesian won't save you either.

## Interview Q&A

<details>
<summary>❓ How does Bayesian A/B testing differ from the frequentist approach at the level of the question each method answers?</summary>

Frequentist answers "what is the probability of seeing data this extreme or more extreme, assuming the null hypothesis is true" — that's the p-value; it says nothing about the probability of the hypothesis.

Bayesian answers "what is the probability that the effect is positive, given the data and the priors" — a direct statement about the parameter.

The difference is fundamental: the p-value is about the data under a fixed hypothesis, while the posterior is about the hypothesis under fixed data.

— Nikita Boyarkin
</details>

<details>
<summary>❓ What is peeking and why does it inflate Type I error?</summary>

Peeking is checking the p-value repeatedly before the planned sample size is reached. At α = 0.05 each check gives a 5% chance of a false positive when the null is true. With k checks, the probability of at least one false alarm grows as `1 − (1 − α)^k` — with 10 checks that's ~40%.

Fixes: fixed sample size with a decision only once it's reached, sequential testing with adjusted boundaries (O'Brien–Fleming, alpha-spending), or a Bayesian posterior, which updates correctly under interim checks.

— Nikita Boyarkin
</details>

<details>
<summary>❓ How do you choose a prior for a Bayesian A/B test, and what happens with weak data?</summary>

Weak data means few observations or a rare event. Then the prior determines the conclusion. Beta(1,1) is uniform, uninformative, and a safe starting point.

If you have a historical conversion rate, use an informative prior (for example, a Beta with mean equal to the historical conversion). An anti-pattern is a very narrow, strong prior on small data: it will overwhelm the observations.

Rule: with a small sample, state the prior explicitly and run a sensitivity analysis (check the conclusion under two different priors).

— Nikita Boyarkin
</details>

<details>
<summary>❓ In what cases does Bayesian A/B testing lose to the frequentist approach?</summary>

1. **Fixed sample size agreed in advance** — if MDE, duration, and stopping rule are approved before launch, the frequentist test is simpler and cheaper to compute.
2. **One primary criterion, short experiment** — a classic z/χ² test requires no MCMC sampling and is understood by any DS without a Bayesian background.
3. **Regulatory / audit requirements** — in some industries (pharma, supervised fintech) the frequentist approach remains the de facto standard, and a Bayesian posterior may not pass validation.
4. **Transparency of power analysis** — for a frequentist test, power and MDE are computed analytically; for a Bayesian one, via simulations, which is harder to communicate.

Bottom line: Bayesian isn't a silver bullet, but a tool for scenarios with peeking, multiple metrics, and a need for interpretability for non-technical stakeholders.

— Nikita Boyarkin
</details>

## Conclusion

Moving to Bayesian inference doesn't cancel experimental discipline, but it changes the language data science uses with product. Instead of "p < 0.05 — significant, p ≥ 0.05 — not significant" you get a continuum of probabilities that holds up under interim checks and is understandable without a statistics course.

| Criterion | Frequentist approach | Bayesian approach |
|---|---|---|
| Question | What is the probability of such data under H₀? | What is the probability of an effect given the data? |
| Robustness to peeking | Low (inflates α) | High (posterior updates correctly) |
| Interpretation for product | p-value, confidence intervals | PoD, HDI, probability of effect |
| Multiple metrics | Corrections (Bonferroni, FDR) | Hierarchical models without corrections |
| Early stopping | Sequential testing + boundaries | Posterior on current data |
| Computational complexity | Low (analytic formulas) | Medium (MCMC / variational inference) |
| Power analysis | Analytical | Via simulations |

**When to choose which:**

- **Bayesian** — long experiments, peeking is inevitable, several related metrics, need for a business interpretation like "with X% probability".
- **Frequentist** — short test with one criterion, agreed MDE, regulatory requirements, team without Bayesian experience.

In both cases what matters is the hypothesis, primary metric, and effect size fixed before launch. Without that, neither the p-value nor the posterior will save you.
