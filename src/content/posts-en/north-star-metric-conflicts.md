---
title: "North Star and metric conflicts: why a single metric breaks the product"
date: 2026-08-27
category: framework
image: /images/og/north-star-metric-conflicts.png
tags:
  - metric-design
  - north-star
  - metrics
  - goodhart
excerpt: "The North Star Metric focuses a team on one metric of value, but without guardrails and a metric tree it provokes the very conflicts that break the product. A breakdown through documented cases at Bing, Yandex, and B2B SaaS."
related:
  - /posts/dashboards-that-dont-lie/
  - /posts/cohort-retention-guide/
  - /projects/posthog/
  - /glossary/north-star-metric/
  - /glossary/guardrail-metric/
keywords:
  - north star metric
  - metric tree
  - Goodhart's law
  - metric conflict
  - guardrail metrics
draft: false
---

## Short version

The North Star Metric (NSM) is one metric that best reflects the value a product delivers to users and predicts long-term growth. Around it sits a metric tree: input → output → business result, while guardrails protect the system from local optimization.

Without that scaffolding, NSM turns into a lottery: teams optimize a number while the product degrades. Goodhart's law — "when a measure becomes a target, it ceases to be a good measure" — isn't theory, it's documented practice at Bing, Yandex, and dozens of B2B SaaS companies.

## A metric system, not a single number

North Star Metric is a compass, not a dictator. A metric works only in combination with three levels:

| Level | What we measure | Example |
|---|---|---|
| **Business Result** | The final business outcome | Revenue, Retention, LTV |
| **Output (NSM)** | The key value-delivering action | Completed deals per month |
| **Input** | Triggers leading to the NSM | First search, feature activation |

Input metrics are leading indicators: they move before the NSM and revenue. If you watch only the NSM, you learn about a problem when it's already too late. If you watch only inputs, you can't tell whether the signal ever reached the money. The metric tree links both ends through causality, not correlation.

Example NSMs for different products:

| Product | North Star Metric | Why it fits |
|---|---|---|
| SaaS editor | Collaborative documents per month | Reflects team engagement |
| Streaming | Hours of key content watched | Tied to retention and subscriptions |
| Marketplace | Completed transactions | Both buyer and seller got value |

An NSM is chosen through funnels, event tracking, correlation analysis, and A/B tests. Correlation with retention is necessary but not sufficient. Without checking causality, the metric becomes a superstition.

### NSM vs OMTM

| Criterion | North Star Metric | One Metric That Matters |
|---|---|---|
| Horizon | Long-term, stable | Short-term, changes by phase |
| Role | Company-wide compass | Priority of a quarter/sprint |
| Link to business | Value + growth | The specific lever right now |

NSM doesn't replace OMTM. These are different tools: NSM sets direction for years, OMTM focuses a quarter. Confusing them means either losing long-term focus or trying to move an entire company with one metric at once.

## Guardrails — the armor of NSM

Guardrail metrics protect the NSM from local optimization. They signal when improving one number damages another. Typical guardrails:

- Time on task
- NPS / satisfaction rating
- Support tickets
- Audience quality, margin
- Cohort retention

The rule is simple: optimize the NSM, but guardrails must not fall below their thresholds. If revenue grows while churn creeps up, that isn't growth — it's pulling money from the future into the present.

## How Goodhart breaks metrics

Goodhart's law: "when a measure becomes a target, it ceases to be a good measure." The mechanism is simple — as soon as KPIs and bonuses depend on a metric, the team finds a way to maximize it without necessarily improving the product. What gets optimized is the measurement, not the value.

In products this shows up as follows: an intermediate metric rises while user value stands still or falls. A/B tests win on the primary metric, while qualitative feedback says things got worse. Without guardrails and qualitative signals, this is discovered months later — when retention or revenue collapses.

## Real cases of metric conflicts

Below are documented cases where optimizing for one metric broke another. I use them at work as a reminder: "which guardrail did we forget?"

### Bing: Queries per User as a false North Star

Microsoft Bing chose "queries per user" as its North Star in the fight against Google. Teams started shipping features that made users issue more queries to find the same answer: pushing results down, adding more "related searches" blocks, extra intermediate clicks. A/B tests won on the primary metric.

The conflict: users searched more but found answers more slowly. Qualitative feedback showed growing frustration. The metric incentivized a worse UX — classic Goodhart.

The reversal: they moved to minimizing queries per session plus maximizing sessions per user. The idea — a satisfied user comes back often and leaves quickly because they find the answer right away. The North Star stayed (engagement growth), but the shape of the metric shifted from "more queries" to "fast answer."

Lesson: the shape of the NSM determines the direction of optimization. "More queries" and "fast answer" are different goals even if both are about engagement.

### Yandex: offline copies of pages in the mobile browser

The feature saved any page to the device: on return it loaded instantly, preserving scroll position. At first glance — pure benefit.

- The useful action grew: users opened more tabs.
- Total navigations to websites could fall — previously pages were sometimes opened twice.
- Offline views generate no ad impressions, punishing the ecosystem.

The conflict: "tabs opened" rose while "ad impressions" fell. The team optimized UX but hit the business model.

Lesson: a UX metric disconnected from revenue is only half the picture. The guardrail here should have been revenue per session.

### Yandex: browser promo page — micro vs macro conversion

Optimizing for the "Download" click showed growth. But:

- The micro-conversion "download click" rose.
- The macro-conversion "install" wasn't guaranteed — people might download and not install.
- Above that sit usage and return visits: installed, but never used.

The team took a higher-level metric as a proxy — total navigations to websites from the browser. That shifted the focus from "downloaded" to "actually used."

Lesson: optimizing the lower funnel without a link to the upper funnel means buying expensive visitors who leave after the first page.

### Yandex: start screen wallpapers

They counted daily wallpaper changes as a proxy for engagement. It turned out users were changing a background they disliked. The metric rose; there was no value.

The team tried to track precise preferences, wandered into "blind thickets," and came back to retention — a slow but honest signal. They decided: if retention stays flat after release, kill the feature.

Lesson: a "simple" proxy metric often rewards the wrong behavior from the one you meant to measure. A slow honest signal beats a fast false one.

### Yandex Browser: Dzen widgets on the start page

They added news and weather widgets right into the browser.

- Browser retention and in-browser navigations to websites grew.
- Users stopped going to Yandex's homepage for that same content.
- The homepage has other features (emergency alerts, social responsibility) that suffered.

The browser team "ate" another product's metrics. The fix: widgets started linking to the Yandex homepage instead of showing content inside the browser.

Lesson: in a product ecosystem, one team's metric can cannibalize another's. Guardrails apply not only inside a product, but across a company's products.

### Amoeba: $120M ARR B2B SaaS — acquisition vs retention

A quarter of record growth: CAC down 15%, leads up 30%, MQL→SQL conversion stable, new logos +22%. The team optimized the funnel.

Six months later:

- NRR fell from 118% to 104% for those cohorts.
- 90-day churn rose from 6% to 11% (especially from paid social).
- Time-to-first-expansion grew 40%.
- Product engagement dropped 18%.

The cause: optimizing for conversion and cheap CAC brought in low-fit customers. The product didn't change — the audience quality did. Damage: $2.3M in at-risk ARR, CAC payback rose from 18 to 26+ months.

Lesson: acquisition metrics without a retention guardrail are a luxury only a product with infinite LTV can afford. In reality, low-fit customers destroy unit economics.

### Fortune 150 Energy Company: UX redesign killed enrollment

The team launched a homepage redesign: the page got 40% shorter, brand messaging, a modal window instead of a separate plan-search page, simplified navigation. The primary metric — plan search initiation — came out flat.

Twenty-one days after full rollout they found a double-digit drop in completed enrollments.

Why: the modal removed the "commitment threshold." Moving to a separate page was a signal of "I've started the task," while a modal read as an easily dismissible pop-up. In short — a "UX improvement" killed macro-conversion.

Lesson: flat on the primary metric doesn't mean flat everywhere. Without watching downstream metrics, you can celebrate a successful redesign while enrollments fall off.

## A conflict of definitions, not numbers

Sometimes a metric conflict is a definition conflict. Different teams look at "the same thing" and see different things.

### $5M Single Source of Truth → 17 Sources of Lies

The company spent $5M on a data warehouse, data lake, lakehouse, MDM, and data mesh. Asked by the board "how many customers do we have," four teams gave four answers:

| Team | Customers | Source | Definition |
|---|---|---|---|
| Finance | 42,573 | Data warehouse | Recognized revenue |
| Sales | 38,912 | CRM | Signed contracts |
| Product | 51,246 | Lakehouse | Anyone who logged in |
| Marketing | 67,892 | CDP | Email subscribers |

The root: each team defined "customer," "revenue," and "active user" its own way. Trying to impose a single definition only multiplied the conflict.

### InfluxData: 10 minutes of reconciliation at every meeting

Data was scattered across PostgreSQL (product), Marketo (marketing), Salesforce (CRM), Domo (BI), and Google Analytics (web). Marketing and sales looked at the same business and saw different numbers. The first 10 minutes of leadership meetings went to reconciling dashboards instead of discussing growth.

### What to do

Sergey Gromov, in his essay *The Single Source of Truth Illusion*, argues the problem is semantic, not technical. Revenue for product is $1,000 at the moment of payment. For finance it's $83/month on the revenue recognition schedule. Both numbers are correct in their own context.

Gromov's conclusion: what's needed isn't "one version of the truth," but **a system that explains every version of the truth** — governed, documented, contextual metrics. The analyst doesn't pick which team is "right"; they reconcile definitions and make the difference explicit.

## How to design guardrails

A guardrail isn't "one more metric" — it's a constraint. A few practical rules:

1. **One guardrail per threat.** If the NSM can be "gamed" by lowering quality — guardrail on quality. If by cannibalizing a neighboring product — guardrail on the neighbor's metric. If by a low-quality audience — guardrail on retention/quality.
2. **A threshold, not a trend.** "Churn no higher than 5%" works better than "churn shouldn't grow." A threshold gives a clear trigger.
3. **A guardrail is causally, not correlationally, linked to the NSM.** If there's no mechanism between them, the guardrail is just noise.
4. **Measure the guardrail on the same cohort as the NSM.** Comparing this quarter's NSM with last quarter's churn is a lag trap.
5. **Qualitative signals are guardrails too.** NPS, support tickets, and session replays catch what numbers don't see right away.

## Balancing metrics

When the NSM and a guardrail conflict, the team makes the decision explicitly, not "by default." The format:

- Fix the NSM and guardrails with thresholds before launching the experiment.
- Describe the decision rule: "NSM grows + guardrail within threshold → roll out; NSM grows + guardrail breached → discuss the trade-off."
- Log decisions: why we accepted growth at the cost of a 2 pp drop in NPS. Without this, six months later nobody remembers why the metric moved.

## Takeaways

- **An NSM without a metric tree is a number without levers.** Input metrics give you what can be moved today; output and business result show where it leads tomorrow.
- **Guardrails are a mandatory part of the system, not an option.** Without them Goodhart doesn't fire immediately, but it always fires. Better to put a constraint in place before launch than clean up the aftermath six months later.
- **The shape of the NSM determines the direction of optimization.** Bing proved that "more queries" and "fast answer" are different goals. Choose a metric that rewards value, not activity for activity's sake.
- **Micro-conversion without macro is half the picture.** More "Download" clicks without more installs is noise, not a win. Link the funnel layers explicitly.
- **A metric conflict in an ecosystem is a team conflict.** Dzen/browser widgets cannibalizing Yandex's homepage is a case where one team's metric "ate" another's. Guardrails must be cross-product.
- **A single source of truth is an illusion if definitions aren't aligned.** The analyst starts by reconciling definitions, not by picking the "right" dashboard. The goal is a system that explains every version of the truth, not one that imposes a single one.
