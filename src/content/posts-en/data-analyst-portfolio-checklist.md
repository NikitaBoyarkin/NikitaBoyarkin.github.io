---
title: "Data analyst portfolio checklist"
date: 2025-05-22
updated: 2026-08-11
category: note
image: /images/og/data-analyst-portfolio-checklist.png
tags:
  - portfolio
  - career
  - data-analyst
  - article
excerpt: "What I check before sending a portfolio to a hiring manager — based on reviewing my own and others'. Seven items in three groups."
related:
  - /posts/rfm-segmentation-practical/
  - /posts/cohort-retention-guide/
  - /posts/bayesian-ab-testing/
keywords:
  - analyst portfolio checklist
  - data analyst portfolio
  - how to format an analyst portfolio
draft: false
---

A good portfolio isn't a dozen projects, it's a few clear stories showing how you think with data.

Below is what I check before sending it to a hiring manager.

Seven items grouped into three parts.

## Short version

An analyst's portfolio wins not on the number of projects, but on the clarity of the stories about how the analyst thinks with data.

The post collects a checklist of seven items in three groups:

- content strength,
- honesty and quality,
- presentation and maintenance.

The reader gets concrete criteria to check a portfolio against before sending it to a hiring manager.

## Part 1. Content strength

### One strong project beats five weak ones

Pick 2–4 projects where you can explain:

- What question you answered.
- What data you used.
- Which method you chose and why.
- What recommendation followed from the analysis.

### Metrics are specific

> Avoid phrases like "improved retention".

Use numbers: "found a 14 pp gap in week-2 retention between paid and organic cohorts".

A concrete number is verifiable and memorable.

### Context, not just the conclusion

Five points per project:

- Business context.
- Hypothesis.
- Method.
- Insight.
- Impact or recommendation.

Without context, a pretty chart is just a picture.

With context, it's an argument.

## Part 2. Honesty and quality

### Show the mess, not only the result

Real analysis includes missing values, odd distributions, and dead ends.

Mention them briefly.

A hiring manager wants to see judgment, not a polished final chart.

Honesty about dead ends signals maturity more strongly than success does.

### Code must be readable

Even if a project is mostly SQL or Python, add a README and clear variable names.

Nobody expects production quality, but an unreadable notebook catches the eye.

> Bonus: one paragraph on "how to run it" — and the reviewer won't close the tab.

## Part 3. Presentation and maintenance

### Keep the site fast

A portfolio site should load quickly.

- Heavy images,
- slow dashboards,
- broken links create a bad first impression before anyone reads a project.

Check: LCP < 2.5 s, images ≤ 200 KB, no layouts that grow vertically.

### Update regularly

A portfolio that looks abandoned signals that you aren't working on your skills.

Add a "Now" page or a blog — they show current work.

A last-updated date in the footer removes the question "is this still alive?".

## In practice

I applied this checklist to my own portfolio — this site.

What I found:

- **Content strength**:

> four projects (funnel, A/B, retention, segmentation) — each with context, method, insight. Meets item 1.

- **Specific metrics**:

> the A/B test reports +4.82 pp, p < 0.0001, MDE +5 pp.

Not "it got better".

- **Honesty**:

> in project notes I mention where the data is synthetic (fit-trek) and where it's real (volta-banking).

Without this, a reviewer can't tell a simulation from work with a real DWH.

- **Code**:

> every project has a README, the `uv` environment is documented.

But some notebooks are still unreadable — work in progress.

- **Site**:

> static Astro, loads fast.
> No broken links — `make check` catches them.

- **Updates**:

> the "Writing" blog with dates shows the site is alive.

The checklist isn't a veto, it's a mirror.

Run your portfolio through it before sending: whatever lands in "work in progress" goes into the backlog, not into excuses.

## Quick checklist

| #   | Item                     | Criterion                                                      |
| --- | ------------------------ | -------------------------------------------------------------- |
| 1   | **One strong project**   | 2–4 projects with context, method, insight, recommendation     |
| 2   | **Specific metrics**     | Numbers, pp, p-value, MDE — not "it got better"                |
| 3   | **Context**              | Business context → Hypothesis → Method → Insight → Impact      |
| 4   | **Honesty**              | Missing values, dead ends, synthetic data mentioned            |
| 5   | **Readable code**        | README, clear names, "how to run it"                           |
| 6   | **Fast site**            | LCP < 2.5 s, images ≤ 200 KB, no broken links                  |
| 7   | **Regular updates**      | Date in the footer, blog or "Now" page                         |

> Final thought: a portfolio is an argument that you'll be useful to the team.

Every project should answer the implicit question: "what will this person do for us?"

## Related posts

- [RFM segmentation in practice](/posts/rfm-segmentation-practical/)
- [Cohort retention analysis](/posts/cohort-retention-guide/)
- [Bayesian A/B test](/posts/bayesian-ab-testing/)
