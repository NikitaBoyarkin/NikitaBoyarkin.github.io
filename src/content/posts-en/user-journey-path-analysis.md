---
title: "User Journey / Path Analysis: where the user gets lost"
date: 2026-08-27
category: guide
image: /images/og/user-journey-path-analysis.png
tags:
  - product-analytics
  - user-journey
  - path-analysis
excerpt: "A user sees value only after a week — that's not a product problem, it's a path problem. How an analyst breaks down a user journey step by step, finds the bottleneck, and cuts time-to-value from 144 hours to 24."
related:
  - /posts/first-value-moment-activation/
  - /projects/volta/
  - /posts/cohort-triangles-retention/
  - /glossary/funnel/
keywords:
  - user journey analysis
  - path analysis
  - user path analysis
draft: false
---

In a SaaS product for team collaboration, we lost 86% of signups between the first project and value. The dashboard showed a beautiful onboarding funnel, but nobody saw that the median user crawled toward the first "aha moment" for six days — and 88% dropped off before that.

A journey map built from event logs exposed a specific barrier: the team invite step with 30% conversion. Without path analysis, that hole is invisible.

## Short version

User Journey Path Analysis is a systematic breakdown of every step from trigger to goal, measuring time, conversion and emotion at each transition. The goal is to move from the *assumed* experience to the *real* one (what the user actually does in the logs).

The analyst assembles the path from events, segments by step, computes time-to-value by percentiles, looks for bottlenecks, compares the trajectories of converters and drop-offs, and finds anomalous loops.

In the case below, a six-step path was compressed from 144 to 24 hours, lifting D30 retention from 22% to 41% — +570 retained users per month and +$1.23M ARR.

## What a user journey is and why to analyze it

**User Journey** — a detailed description of the experience of interacting with a product: from recognizing the problem to reaching the goal. **Path analysis** — identifying all touchpoints, actions, emotions and pain points along that path.

Four benefits:

- **empathy** — the team sees the product through the customer's eyes;
- **bottlenecks** — the path shows *where* in the sequence mass is lost (an aggregate funnel can't);
- **prioritization** — resources go to the barrier with the biggest drop-off;
- **holistic view** — the analysis captures the ecosystem: search, ads, support.

A journey map consists of layers:

- persona;
- trigger/goal;
- touchpoints;
- actions;
- thoughts and feelings;
- pain points;
- opportunities.

Each layer answers its own question: *who* is walking the path, *why* they came, *where* they meet the product, *what* they do, *what* they think, *what* gets in the way, *how* to fix it.

## Analysis methods: from funnel to sequences

Path analysis isn't one technique but a set of methods, each answering its own question.

- **Path funnel.** How many reached each step, what percentage dropped off between steps. Answers "where is mass lost". Good for linear journeys, but hides branches and loops.
- **Common paths.** Instead of a predefined sequence — real trajectories: `A → B → C → D` for 32% of users, `A → C → B → D` for 18%, `A → B → B → C` for 9%. Reveals workarounds and loops that a funnel averages away.
- **Time-to-conversion by step.** For each transition — the time distribution: median, p75, p90. Median matters more than mean — the distribution is skewed, and a heavy tail pulls the mean up.
- **Segmentation of converters vs drop-offs.** Which steps do converters take that drop-offs don't? Which first-week event is the strongest predictor of retention? The basis for finding the First Activation Event.
- **Anomalous loops.** Users repeating a step 3+, 5+, 10+ times — a sign of friction: a form won't submit, a button can't be found, KYC won't pass. Often the most concrete actionable signal.
- **Comparison by segments.** How does the path differ by channel, device, geo, plan? One product can have two distinct customer journeys for two segments.

The methodology has five stages: scope → data collection (logs + interviews) → journey map → pain points → recommendations. It's an Analyze → Improve → Measure → Repeat cycle.

## Case: team collaboration SaaS, time-to-value 6 days

### Problem context

A SaaS product for team collaboration, 3,000 new signups per month. Product complaint: "Users only see value after a week." Business goal: reduce time-to-value. Without path analysis it's unclear where the time is lost: onboarding? creating a project? inviting the team? a collaboration session?

### Step 1: Map the current path

I assemble the path from event logs: for each user I find the time of the first occurrence of each event since signup and compute the distribution.

```sql
WITH user_journey AS (
  SELECT
    u.user_id,
    u.signup_date,
    MIN(CASE WHEN e.event_name = 'onboarding_completed'
             THEN e.event_date END) AS onboarding_completed,
    MIN(CASE WHEN e.event_name = 'first_project_created'
             THEN e.event_date END) AS first_project,
    MIN(CASE WHEN e.event_name = 'team_member_invited'
             THEN e.event_date END) AS first_invite,
    MIN(CASE WHEN e.event_name = 'collaboration_session'
             THEN e.event_date END) AS first_collaboration,
    MIN(CASE WHEN e.event_name = 'value_moment'
             THEN e.event_date END) AS value_moment
  FROM users u
  LEFT JOIN events e ON u.user_id = e.user_id
  WHERE u.signup_date >= CURRENT_DATE - INTERVAL '3 months'
  GROUP BY u.user_id, u.signup_date
),
time_deltas AS (
  SELECT user_id,
    EXTRACT(EPOCH FROM (onboarding_completed - signup_date)) / 3600 AS hours_to_onboarding,
    EXTRACT(EPOCH FROM (first_project - signup_date))     / 3600 AS hours_to_project,
    EXTRACT(EPOCH FROM (first_invite - signup_date))      / 3600 AS hours_to_invite,
    EXTRACT(EPOCH FROM (value_moment - signup_date))      / 3600 AS hours_to_value
  FROM user_journey
)
SELECT 'Signup → Onboarding' AS step,
       AVG(hours_to_onboarding) AS avg_hours,
       MEDIAN(hours_to_onboarding) AS median_hours,
       PERCENTILE_CONT(0.75) WITHIN GROUP (ORDER BY hours_to_onboarding) AS p75,
       PERCENTILE_CONT(0.90) WITHIN GROUP (ORDER BY hours_to_onboarding) AS p90
FROM time_deltas
UNION ALL
SELECT 'Signup → First Project', AVG(hours_to_project), MEDIAN(hours_to_project),
       PERCENTILE_CONT(0.75) WITHIN GROUP (ORDER BY hours_to_project),
       PERCENTILE_CONT(0.90) WITHIN GROUP (ORDER BY hours_to_project)
FROM time_deltas
UNION ALL
SELECT 'Signup → Team Invite', AVG(hours_to_invite), MEDIAN(hours_to_invite),
       PERCENTILE_CONT(0.75) WITHIN GROUP (ORDER BY hours_to_invite),
       PERCENTILE_CONT(0.90) WITHIN GROUP (ORDER BY hours_to_invite)
FROM time_deltas
UNION ALL
SELECT 'Signup → Value Moment', AVG(hours_to_value), MEDIAN(hours_to_value),
       PERCENTILE_CONT(0.75) WITHIN GROUP (ORDER BY hours_to_value),
       PERCENTILE_CONT(0.90) WITHIN GROUP (ORDER BY hours_to_value)
FROM time_deltas;
```

Current path in hours:

| Step | Mean | Median | P75 | P90 |
|---|---|---|---|---|
| Signup → Onboarding | 2.5 | 1.2 | 3.0 | 5.5 |
| Signup → First Project | 18 | 8 | 24 | 48 |
| Signup → Team Invite | 72 | 48 | 96 | 144 |
| Signup → Collaboration | 120 | 96 | 144 | 192 |
| **Signup → Value** | **168** | **144** | **192** | **240** |

The problem isn't onboarding (1.2 hours), but somewhere between the first project (8 hours) and the team invite (48 hours).

Median time-to-value is 144 hours, six days. p90 is 240 hours, ten days. That means half of the users who reach value wait a week, and 10% wait almost a week and a half.

### Step 2: Correlation between time-to-value and retention

Before optimizing, I check that time-to-value really predicts retention. I split users into buckets by the day they reached value and look at D30 retention.

```sql
WITH ttv_analysis AS (
  SELECT
    u.user_id,
    EXTRACT(DAY FROM (v.value_moment - u.signup_date)) AS days_to_value,
    CASE
      WHEN EXTRACT(DAY FROM (v.value_moment - u.signup_date)) <= 1 THEN 'same_day'
      WHEN EXTRACT(DAY FROM (v.value_moment - u.signup_date)) <= 3 THEN 'within_3d'
      WHEN EXTRACT(DAY FROM (v.value_moment - u.signup_date)) <= 7 THEN 'within_7d'
      ELSE 'after_7d'
    END AS ttv_bucket,
    MAX(CASE WHEN e.event_date > u.signup_date + 23
              AND e.event_date <= u.signup_date + 30
             THEN 1 ELSE 0 END) AS retained_d30
  FROM users u
  JOIN events v ON u.user_id = v.user_id AND v.event_name = 'value_moment'
  LEFT JOIN events e ON u.user_id = e.user_id
  WHERE u.signup_date >= CURRENT_DATE - INTERVAL '4 months'
    AND u.signup_date < CURRENT_DATE - INTERVAL '1 month'
  GROUP BY u.user_id, days_to_value
)
SELECT ttv_bucket, COUNT(*) AS users,
       ROUND(AVG(retained_d30) * 100, 2) AS d30_retention
FROM ttv_analysis
GROUP BY ttv_bucket;
```

Result:

| TTV bucket | Users | D30 Retention |
|---|---|---|
| Same day | 450 | 68% |
| Within 3 days | 1,200 | 52% |
| Within 7 days | 900 | 31% |
| After 7 days | 450 | 12% |

Users who reach value on the signup day are retained 5.7× better than those who get there after a week. The correlation between time-to-value and retention is r = 0.73. That's one of the strongest predictors of retention, so the path is worth compressing.

### Step 3: Path funnel — where the barrier is

Now I look for the specific bottleneck — the 30-day path funnel.

```sql
WITH funnel AS (
  SELECT 'signed_up' AS step, COUNT(*) AS users
  FROM users WHERE signup_date >= CURRENT_DATE - INTERVAL '30 days'
  UNION ALL
  SELECT 'completed_onboarding', COUNT(DISTINCT user_id) FROM events
  WHERE event_name = 'onboarding_completed'
    AND event_date >= CURRENT_DATE - INTERVAL '30 days'
  UNION ALL
  SELECT 'created_first_project', COUNT(DISTINCT user_id) FROM events
  WHERE event_name = 'first_project_created'
    AND event_date >= CURRENT_DATE - INTERVAL '30 days'
  UNION ALL
  SELECT 'invited_team_member', COUNT(DISTINCT user_id) FROM events
  WHERE event_name = 'team_member_invited'
    AND event_date >= CURRENT_DATE - INTERVAL '30 days'
  UNION ALL
  SELECT 'had_collaboration', COUNT(DISTINCT user_id) FROM events
  WHERE event_name = 'collaboration_session'
    AND event_date >= CURRENT_DATE - INTERVAL '30 days'
  UNION ALL
  SELECT 'reached_value', COUNT(DISTINCT user_id) FROM events
  WHERE event_name = 'value_moment'
    AND event_date >= CURRENT_DATE - INTERVAL '30 days'
)
SELECT step, users,
       ROUND(users * 100.0 / FIRST_VALUE(users) OVER () AS 2) AS pct_of_top,
       LAG(users) OVER () - users AS drop_off,
       ROUND(users * 100.0 / LAG(users) OVER () AS 2) AS step_conversion
FROM funnel;
```

The funnel:

| Step | Users | % of top | Drop-off | Step conversion |
|---|---|---|---|---|
| Signed up | 3,000 | 100% | — | — |
| Completed onboarding | 1,950 | 65% | -1,050 | 65% |
| Created first project | 1,365 | 45.5% | -585 | 70% |
| **Invited team member** | 410 | 13.7% | **-955** | **30%** |
| Had collaboration | 287 | 9.6% | -123 | 70% |
| Reached value | 201 | 6.7% | -86 | 70% |

The critical barrier is `invited_team_member`: step conversion 30%, 955 users dropped off. Before and after it, conversion is 65–70%, meaning the product works, while inviting the team is the friction. That's the bottleneck path analysis reveals and a top-level funnel doesn't.

### Step 4: Hypotheses and changes

Three hypotheses for the barrier:

- (1) inviting requires an email address;
- (2) no templates — an empty project is intimidating;
- (3) value requires a collaborative session — you have to wait for others.

Changes in sprint 24:

- **Solo mode** — value without inviting the team, pre-populated templates in one click, interactive tutorial;
- **simplified invite** — invite by link instead of email, auto-invite from contacts, skip invite;
- **quick start** (separately) — template projects "Project Kickoff" (2 minutes to set up), "Sprint Planning" (3 minutes), "Team Retrospective" (5 minutes).

### Step 5: A/B test results

I compare time-to-value and retention before and after the changes.

```sql
SELECT group_name, COUNT(*) AS users,
  MEDIAN(EXTRACT(EPOCH FROM (value_moment - signup_date)) / 3600) AS median_ttv_hours,
  ROUND(AVG(CASE WHEN EXTRACT(DAY FROM (value_moment - signup_date)) = 0
                 THEN 1 ELSE 0 END) * 100, 2) AS same_day_value_pct,
  ROUND(AVG(retained_d30) * 100, 2) AS d30_retention
FROM (
  SELECT
    CASE WHEN signup_date < '2026-03-15' THEN 'control' ELSE 'treatment' END AS group_name,
    user_id, signup_date, value_moment, retained_d30
  FROM users_with_value
  WHERE signup_date >= CURRENT_DATE - INTERVAL '60 days'
) test_data
GROUP BY group_name;
```

Outcome:

| Metric | Control | Treatment | Δ |
|---|---|---|---|
| Median TTV (hours) | 144 | 24 | -83% |
| Same day value | 8% | 42% | +34 pp |
| Within 3 days | 28% | 68% | +40 pp |
| D30 Retention | 22% | 41% | +19 pp |

Business impact: retained users per month grew from 660 to 1,230 (+570). At ARPU $30/month and an average lifetime of 6 months — +$102,600 MRR, +$1.23M ARR annualized. The correlation between TTV and retention stayed at r = 0.73 — the mechanics didn't change, the distribution did: more people landed in the same-day zone, where retention is 68%.

## SQL and Python for sequence analysis

In the case above the path was nearly linear — `MIN(CASE WHEN ...)` per step was enough. In a real product paths branch, so you need a different approach: aggregate events into an array and analyze the array.

A PostgreSQL skeleton for extracting popular paths:

```sql
WITH ordered_events AS (
  SELECT user_id, event_name,
         ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY event_date) AS step_n
  FROM events
  WHERE event_date >= CURRENT_DATE - INTERVAL '30 days'
),
paths AS (
  SELECT user_id, ARRAY_AGG(event_name ORDER BY step_n) AS path
  FROM ordered_events GROUP BY user_id
)
SELECT path, COUNT(*) AS users FROM paths
GROUP BY path ORDER BY users DESC LIMIT 20;
```

`ARRAY_AGG ... ORDER BY` collects an ordered sequence of events — that's the raw path. Grouping by the array gives trajectory frequencies. For long paths, truncate the array to the first N steps.

A Python skeleton for finding common paths and loops:

```python
import pandas as pd
from collections import Counter

def common_paths(events: pd.DataFrame, max_len: int = 5, top: int = 20):
    """Return the top-N most common trajectories of length ≤ max_len."""
    paths = (
        events.sort_values(["user_id", "event_at"])
             .groupby("user_id")["event_name"]
             .apply(lambda s: tuple(s.tolist()[:max_len]))
    )
    return Counter(paths).most_common(top)

def loops(events: pd.DataFrame, repeat_threshold: int = 3):
    """Users with one event repeated ≥ repeat_threshold times in a row."""
    def has_loop(seq):
        last, count = None, 0
        for x in seq:
            if x == last:
                count += 1
                if count >= repeat_threshold:
                    return True
            else:
                last, count = x, 1
        return False
    return (
        events.sort_values(["user_id", "event_at"])
             .groupby("user_id")["event_name"]
             .apply(lambda s: has_loop(s.tolist()))
             .loc[lambda s: s].index.tolist()
    )
```

`common_paths` gives frequencies of real trajectories, `loops` gives users stuck in loops (a sign of friction: a button can't be found, a form won't submit).

For graph analysis of transitions, networkx works well: nodes are events, edges are transitions, weights are frequencies. PageRank on such a graph surfaces "narrow screens" that most trajectories pass through.

## Comparing the paths of converters and drop-offs

The most actionable slice is comparing the trajectories of those who reached value with those who gave up.

Algorithm: label `converter` (has `value_moment` within 30 days) and `churned` (has `signed_up`, no `value_moment`, but has events in the first 7 days). Build common paths for the first 5–7 steps for each segment.

Then find steps with a gap `P(step | converter) − P(step | churned)`; check that the gap isn't selection bias (if a step is only taken by "good" users from a long-running channel, that's correlation, not a lever).

Control by segmenting by channel and cohort. Steps with a large positive lift are candidates for the First Activation Event. Steps with a large negative lift are candidates for a barrier.

## Analyst checklist

- Start with "why": which path, for which persona, with what goal. Without scope, path analysis turns into poking around in logs.
- Collect data, not guesses: quantitative logs show *what*, qualitative interviews show *why*.
- Measure the time distribution, not the mean. Median, p75, p90 — the mean is useless on skewed data.
- Look for the bottleneck with the biggest drop-off, not optimizing every step in a row.
- Segment converters and drop-offs — comparing trajectories is the most direct route to a hypothesis.
- Check the barrier for selection bias before an A/B test: a step's correlation with retention may be a channel artifact.
- Iterate: Analyze → Improve → Measure → Repeat.

## Takeaways

- **User Journey** isn't a single chart but a set of methods. The funnel shows where mass is lost, common paths show how users actually move, time-to-conversion shows where they get stuck, and comparing converters with drop-offs shows what separates success from churn.
- Look for the **bottleneck**, not improving everything at once. One step — the team invite with 30% conversion — cost 955 drop-offs. Fixing it added +19 pp of retention; fixing onboarding (65%) would have given an order of magnitude less.
- **Time-to-value** is the strongest predictor of retention. Correlation r = 0.73, a 5.7× gap in D30 retention between same-day and after-7d. Compressing TTV from 144 to 24 hours lifted retention from 22% to 41%.
- Measure the **distribution**, not the mean. Median 144 hours vs mean 168 hours is the difference between "six days" and "seven days" in how the problem is framed.
- **Path analysis** is a cycle, not a report. After changing the path, measure the result, find the next bottleneck, repeat.
- **Solo mode and templates** beat the invite as a barrier. When a product's value depends on other users, the cheapest lever is to deliver the first value without them: solo mode + templates cut the path to value by 83%.
