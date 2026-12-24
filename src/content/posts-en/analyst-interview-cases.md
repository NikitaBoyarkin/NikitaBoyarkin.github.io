---
title: "Interview cases: how to diagnose a metric drop"
date: 2026-08-27
category: decision-log
image: /images/og/analyst-interview-cases.png
tags:
  - career
  - interview
  - sql
  - case-study
excerpt: "An analyst interview hands you a metric drop and two hours to diagnose it. Two cases — fintech and marketplace — and a universal template: from clarifying context to a recovery plan with stop signals."
related:
  - /posts/data-analyst-portfolio-checklist/
  - /posts/product-analyst-collaboration/
  - /posts/analyst-proactivity/
  - /projects/gmv-drop-rca/
keywords:
  - analyst interview cases
  - diagnosing a metric drop
  - product analytics cases
draft: false
---

## Short version

An operational case in an interview is the most common format for a product or credit analyst role:

- you're given a metric drop,
- the tables,
- and two hours to diagnose it.

A strong answer doesn't start with SQL — it starts with:

- clarifying the context,
- choosing the primary KPI and guardrails,
- and only then moving into segmentation and funnel decomposition.

> This note is a decision-log on two cases from interview preparation practice.

The first is fintech: a drop in approvals for a credit product after a scoring change

> (the main one, because the author's goal is an analyst role at a bank).

The second is a marketplace: a drop in conversion after an iOS release (the second, illustrative one).

> Together the two cases form a universal diagnostic template I reproduce at any interview with an operational task.

## Step 1. Clarify the context and choose the metrics

> A weak candidate opens SQL right away.

> A strong one spends the first 10 minutes clarifying, because without that any query ends up answering the wrong question.

**Fintech case.**

The boss says: "Approval dropped from 45% to 38%, the business is losing 200 customers a day."

The first mistake is accepting approval rate as the primary KPI.

In a credit product, approval is a proxy, not the goal.

The goal is expected profit per application: `Expected Profit per Application = (approved × average interest rate) − (defaults × losses)`.

Until the candidate restates the primary KPI in money, they are solving for a metric, not for the business problem.

Guardrails in fintech are stricter than in e-commerce:

- default rate < 10% (portfolio quality),
- approval rate > 35% (business viability),
- and an implicit ban on rejecting customers who have successfully paid in the past.

Without these constraints, "roll back the scoring" is a blind decision.

**Marketplace case.**

The boss says: "Conversion dropped from 8% to 5% after the iOS release."

Here the primary KPI is simpler — Revenue per paying user on iOS, because that's directly money.

But the guardrails follow the same logic:

- App crash rate > 2% — immediate rollback,
- Payment error rate > 5% — problem on the provider's side.

What to clarify in the first 10 minutes:

- Is the drop statistically significant or just noise? How many events per day?
- Is the drop on one platform only or on all of them?
- Were there parallel A/B tests running at the time of the release?
- What is the observation horizon — hours, days, weeks? In a credit product, defaults surface months later; in e-commerce, within minutes.

## Step 2. Segment to localize the problem

After clarifying, the first SQL query isn't about the funnel — it's about segmentation.

The goal is to answer "exactly where is the drop":

- platform,
- version,
- geo,
- user segment.

**Marketplace — segmentation by platform.**

The first query compares conversion across iOS, Android and Web for two days.

If iOS dropped while Android and Web are stable — it's an app-specific bug, not a systemic one.

If all three dropped — the problem is in shared components:

- the payment provider,
- analytics,
- data.

```sql
SELECT
  os,
  DATE(event_ts) as date,
  COUNT(DISTINCT session_id) as sessions,
  COUNT(CASE WHEN checkout_step = 'payment_success' THEN 1 END) as success,
  ROUND(100.0 * COUNT(CASE WHEN checkout_step = 'payment_success' THEN 1 END)
    / COUNT(DISTINCT session_id), 2) as cvr_pct
FROM events_checkout
WHERE DATE(event_ts) IN (CURRENT_DATE - INTERVAL 1 DAY, CURRENT_DATE)
  AND os IN ('iOS', 'Android', 'Web')
GROUP BY os, DATE(event_ts)
ORDER BY os, date DESC;
```

**Fintech — segmentation by user segment.**

In a credit product, segmentation goes by user tenure and income.

New users with low income are hit hardest — if the new scoring version cuts precisely this segment, that's not "portfolio quality improvement" but a systemic skew.

```sql
SELECT
  CASE
    WHEN DATEDIFF(YEAR, signup_date, CURRENT_DATE) < 2 THEN 'new_user'
    ELSE 'established_user'
  END as user_segment,
  CASE
    WHEN income_level < 30000 THEN 'low_income'
    WHEN income_level < 60000 THEN 'mid_income'
    ELSE 'high_income'
  END as income_bracket,
  cd.scoring_version,
  COUNT(DISTINCT cd.application_id) as applications,
  ROUND(100.0 * COUNT(CASE WHEN cd.decision = 'approved' THEN 1 END) /
    COUNT(DISTINCT cd.application_id), 2) as approval_rate,
  ROUND(AVG(cd.approved_amount), 2) as avg_approved_amount
FROM credit_decisions cd
JOIN users u ON cd.user_id = u.user_id
WHERE DATE(cd.decision_date) BETWEEN CURRENT_DATE - INTERVAL 30 DAY AND CURRENT_DATE
GROUP BY user_segment, income_bracket, scoring_version
ORDER BY scoring_version DESC, user_segment, income_bracket;
```

> The principle is the same:

- segmentation answers "who exactly was affected",
- not "how much did the metric fall".

We already know the number from the prompt — we need localization.

## Step 3. Check the data and tracking

Before explaining the drop, verify that the drop is real.

This is the step weak candidates skip entirely.

Standard checks:

- Did event tracking break?

  > If there are half as many events with the same traffic, that's not a metric drop — it's an analytics drop.

- Did the metric definition change?
  > In fintech — did the `decision` field change in new records?
- Is there a parallel experiment distorting the picture?
  > The `experiments` table is the first one to join.
- Was there a one-day outlier pulling the whole period?

> In the marketplace case, checking parallel experiments is mandatory: if 20% of traffic was in an A/B test for a new cart design, the conversion drop may be a mix artifact rather than a release bug.

## Step 4. Decompose the funnel

Once localized, the next query decomposes the funnel step by step.

The goal is to find the exact step where conversion falls.

**Marketplace — funnel steps by version.**

We compare conversion between the steps `cart_view → checkout_start → payment_form → payment_confirm → payment_success` split by `app_version`.

- If the drop is between `checkout_start` and `payment_form` — a bug in the payment form UI;
- if between `payment_confirm` and `payment_success` — a problem with the payment provider.

```sql
SELECT
  app_version,
  checkout_step,
  COUNT(DISTINCT session_id) as users,
  ROUND(100.0 * COUNT(DISTINCT session_id) /
    LAG(COUNT(DISTINCT session_id)) OVER (PARTITION BY app_version
      ORDER BY CASE checkout_step
        WHEN 'cart_view' THEN 1
        WHEN 'checkout_start' THEN 2
        WHEN 'payment_form' THEN 3
        WHEN 'payment_confirm' THEN 4
        WHEN 'payment_success' THEN 5
      END), 2) as step_cvr_pct
FROM events_checkout
WHERE os = 'iOS' AND DATE(event_ts) = CURRENT_DATE
GROUP BY app_version, checkout_step
ORDER BY app_version, checkout_step;
```

**Fintech — application steps by scoring version.**

The credit funnel has different steps: `application → documents → scoring → sanctions → decision`.

The query by `application_step` and `scoring_version` shows at which step the new version cuts applications.

```sql
SELECT
  application_step,
  scoring_version,
  COUNT(DISTINCT application_id) as applications,
  COUNT(CASE WHEN step_status = 'approved' THEN 1 END) as approved,
  ROUND(100.0 * COUNT(CASE WHEN step_status = 'approved' THEN 1 END) /
    COUNT(DISTINCT application_id), 2) as approval_rate
FROM loan_applications
WHERE DATE(applied_date) BETWEEN CURRENT_DATE - INTERVAL 30 DAY AND CURRENT_DATE
GROUP BY application_step, scoring_version
ORDER BY scoring_version DESC, application_step;
```

> Principle: one query — one funnel step with a version/segment cut.

If a candidate writes one "big" query over the whole funnel without `LAG`, they lose the conversion step between stages.

## Step 5. Hypotheses and verification via SQL

Once the step is localized, we formulate hypotheses and test them with queries.

In interview cases, hypotheses aren't a list of "what could be wrong" — they're a list of "what exactly I'm checking with the next query".

**Marketplace — the Apple Pay hypothesis.**

If the drop is at `payment_form → payment_confirm` and only on iOS, the first hypothesis is a broken integration for a specific payment method.

The query below checks success rate by `payment_method` and `app_version` on iOS: if Apple Pay is 34% and Stripe is 98%, the diagnosis is confirmed.

```sql
SELECT
  payment_method,
  app_version,
  COUNT(*) as attempts,
  COUNT(CASE WHEN payment_status = 'success' THEN 1 END) as success,
  ROUND(100.0 * COUNT(CASE WHEN payment_status = 'success' THEN 1 END) /
    COUNT(*), 2) as success_rate,
  ROUND(AVG(CASE WHEN payment_status = 'success' THEN amount ELSE NULL END), 2) as avg_amount,
  STRING_AGG(DISTINCT error_code, ', ') as errors
FROM payments p
JOIN events_checkout e ON p.session_id = e.session_id
WHERE DATE(p.created_at) = CURRENT_DATE
  AND e.os = 'iOS'
GROUP BY payment_method, app_version
ORDER BY success_rate ASC, attempts DESC;
```

**Fintech — the rejection reason hypothesis.**

If the new version cuts at the scoring step, look at `reason_code`.

If the share of rejections with reason `insufficient_income` rose from 15% to 35% while other reasons stayed stable, that's a specific rule change, not general conservatism.

```sql
SELECT
  scoring_version,
  reason_code,
  COUNT(DISTINCT application_id) as rejections,
  ROUND(100.0 * COUNT(DISTINCT application_id) /
    SUM(COUNT(DISTINCT application_id)) OVER (PARTITION BY scoring_version), 2) as pct_of_rejections
FROM credit_decisions
WHERE decision = 'rejected'
  AND DATE(decision_date) BETWEEN CURRENT_DATE - INTERVAL 30 DAY AND CURRENT_DATE
GROUP BY scoring_version, reason_code
ORDER BY scoring_version DESC, rejections DESC;
```

## Step 6. Business impact and portfolio quality

In the fintech case, this step is the key one.

A drop in approval from 45% to 38% looks bad, but can be justified if defaults fell more than revenue.

We compute net expected profit per loan: interest income minus default losses.

```sql
SELECT
  cd.scoring_version,
  COUNT(DISTINCT cd.application_id) as approved,
  ROUND(AVG(cd.interest_rate), 2) as avg_interest_rate,
  ROUND(AVG(cd.approved_amount), 0) as avg_loan_amount,
  ROUND(SUM(cd.approved_amount * cd.interest_rate / 100) / COUNT(*), 2) as avg_annual_interest_income,
  ROUND(SUM(d.loss_amount) / COUNT(DISTINCT cd.application_id), 2) as avg_loss_per_loan,
  ROUND(
    SUM(cd.approved_amount * cd.interest_rate / 100) / COUNT(*) -
    SUM(d.loss_amount) / COUNT(DISTINCT cd.application_id), 2
  ) as net_expected_profit_per_loan
FROM credit_decisions cd
LEFT JOIN defaults d ON cd.application_id = d.application_id
WHERE DATE(cd.decision_date) BETWEEN CURRENT_DATE - INTERVAL 90 DAY AND CURRENT_DATE - INTERVAL 30 DAY
  AND cd.decision = 'approved'
GROUP BY cd.scoring_version
ORDER BY cd.scoring_version DESC;
```

In the marketplace case, business impact is simpler: average order value × share of iOS traffic × conversion drop × number of sessions.

With an average order value of $50, 40% iOS traffic and 100k sessions a day, the loss is $58–100k over 24 hours.

That's the estimate that justifies an immediate rollback.

## Step 7. Recovery plan with stop signals

A strong candidate doesn't just "find the problem" — they propose a plan with stop criteria.

Without stop signals, a plan is just a wish.

**Fintech — a 3-month hybrid strategy.**

Don't roll back scoring completely; test a hybrid:

- for new users with low income — `old_version`,
- for everyone else — `new_version`.

Pilot on 50% of traffic, monitor approval and default rate after 30 days.

Stop signal: default rate > 10% in any cohort — roll back.

**Marketplace — immediate rollback + canary.**

Roll back the previous iOS version while engineers inspect the diff of the payment flow.

After the fix — a canary rollout:

- 5% of traffic for 2 hours,
- then 25%,
- then 100%.

Stop/go criteria:

- Apple Pay success rate ≥ 95% and iOS CVR ≥ 7.5% — go;
- delta > 10% within an hour — stop.

## Step 8. Red flags in the interview

Interviewers apply pressure — they're checking whether the candidate can hold up under it.

Two typical pressure moves and strong answers.

**Pressure: "maybe it's an external factor".**

In the marketplace: "Maybe the Apple Pay gateway was down; even if we roll back, it will still drop."

- Weak answer

> "let's look at the logs".

- Strong answer

> "if the gateway were down, Android/Web would have dropped too.
>
> Success there is 98%.
>
> This is an app-specific bug; let's verify with an integration test of 100 payments".

Principle: an external factor hits all platforms evenly, an app-specific one hits only a single platform.

**Pressure: "you rolled back, but how do you make sure it doesn't break again".**

> Weak — "we'll be more careful".

> Strong — "canary 5% → 25% → 100% with monitoring, automated regression tests on 500 payments across all methods, real-time alert on success_rate by provider, and a post-mortem on why QA missed the bug".

Principle: process, not intention.

**Fintech pressure: "the new version is correct and approving more is dangerous".**

Strong answer — look at the economics.

If the new version is cheaper on defaults (6% vs 8%), but we lose on volume and net profit falls, that's a bad trade.

Hybrid:

- for categories where the new version improves the outcome — use it,
- for the rest — keep the old one.

## How to speak in the interview

A few practical rules that separate a strong answer from an average one.

> Say out loud what you're checking.

"I'm now checking the hypothesis that the drop is only on iOS" — it sounds banal, but the interviewer follows your line of reasoning.

A silent candidate who writes correct queries loses to a talkative candidate with the same queries.

> Name metrics explicitly.

- Not "conversion", but "CVR from checkout_start to payment_form".
- Not "revenue", but "net expected profit per loan".

Precision in language = precision in thinking.

Separate the primary KPI from guardrails.

- Primary — what we optimize,
- guardrails — what we don't break.

In fintech, approval is a guardrail, not the primary KPI.

In the marketplace, crash rate is a guardrail; the primary KPI is revenue.

Always propose a plan, not just a diagnosis.

A found cause without a recovery plan is half an answer.

A plan without stop signals is a quarter of an answer.

## Takeaways

> **Clarify before SQL.**

- First 10 minutes — clarify context, choose the primary KPI and guardrails.
- Without that, any query ends up answering the wrong question.

> **Segmentation localizes, decomposition narrows down.**

- First query — segmentation (platform/version/segment),
- second — funnel decomposition by steps.

One query — one funnel step with a version cut.

> **Check the data before explaining.**

- The drop may be an artifact of tracking, a definition change, or a parallel experiment.

- Before explaining — confirm the drop is real.

> **Business impact in money, not percentages.**

- In fintech — net expected profit per loan; in the marketplace — estimated 24-hour loss.
- Percentages don't justify a rollback; money does.

> **A plan with stop signals.**

Not "let's roll back and see", but concrete stop/go criteria, an observation horizon and an escalation threshold.

In fintech — a hybrid strategy with a default rate threshold; in the marketplace — a canary with a success rate threshold.

> **Red flags are about process, not intention.**

"We'll be more careful" — weak answer.

"Canary + regression tests + real-time alert + post-mortem" — strong.

The interviewer is checking whether you can build a process, not make promises.
