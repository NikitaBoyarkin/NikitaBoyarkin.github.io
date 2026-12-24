---
title: "Product × Analyst: three collaboration cases"
date: 2026-08-27
category: decision-log
image: /images/og/product-analyst-collaboration.png
tags:
  - career
  - data-analyst
  - collaboration
excerpt: "Three cases from practice where an analyst and a product manager worked on the same task: analytics sign-off arriving too late, the product manager as a bottleneck, and building a new product from scratch. What each case gave the business and the collaboration patterns that grew out of them."
related:
  - /projects/volta/
  - /posts/data-analyst-portfolio-checklist/
  - /posts/telegram-reporting-bot/
keywords:
  - product analyst collaboration
  - three cases
  - data analyst collaboration
  - how to work with a product manager
draft: false
---

## Short version

A product manager and an analyst most often collide on the same task at the business-analysis stage — where:

- the process is described by roles,
- user problems are recorded,
- and a requirement is formed before systems analysis kicks in.

This is exactly where the work most often turns into chaos:

- the analyst goes off and builds a solution without alignment,
- the product manager only sees the result in testing,
- a junior drowns in a new domain.

This note is a decision-log on three cases from the ITSM 365 (Naumen) team's practice, each of which forced a process rebuild and an explicit assignment of responsibility between the parties.

## Where the product manager and the analyst overlap

In a product with an established cycle (Delivery), the analyst enters the task after product analysis — when it is already clear what we are building and why.

Their area is business analysis of a specific process:

- which user problems led to the task,
- how they work today,
- what the full process looks like by role.

In a new product (Discovery), the analyst comes in even earlier — they need to:

- describe the process from scratch,
- gather the roles,
- the stages,
- pain points and constraints.

On both tracks, the point of maximum overlap with the product manager is the business-analysis stage.

After that, the analyst hands the result off to a system analyst or developer, and the cost of changes rises sharply.

If the product manager didn't step in at this stage, the change request will arrive during testing, and someone will have to redo the work.

The three cases below are three different ways this overlap point can break — and what we did to make it work.

## Case 1. Analytics sign-off: the product manager sees the solution too late

### Task

Delivery for a flagship product.

The analyst gets a task to refine a specific process — for example, which columns to show the user in lists.

While the team was small, the rule was "whoever did the analytics also implemented it" — views of the product were similar, and there were few mistakes.

When the team grew, each analyst developed their own "sense of beauty" and their own experience.

A common scenario:

- the analyst works out a solution →
- passes the task downstream →
- the solution lands in testing →
- the product manager sees the result and realizes they disagree.

The columns the analyst kept almost all of ("important for the user") were cut by the product manager — to avoid horizontal scrolling and visual overload, taking UX, first impression, and marketing into account.

But this became clear too late.

### How the analyst intervened

We introduced a separate **analytics sign-off** stage: the analyst brings their solution to the product manager before handing the task to a system analyst or developer.

The product manager looks at the task from the perspective of the product as a whole — marketing, UX, sales, consistency with other modules.

### What it gave the business

- Two perspectives on the solution before it costs money in development.
- The analyst's and product manager's actions are aligned — no surprise changes in testing.
- The product manager stays informed about how their product works down to the details.
- The analyst isn't alone with the task — there is an escalation point for disputed decisions.

### Who is responsible for what

Analyst:

- task deadlines,
- formatting the result,
- support through systems analysis and implementation,
- questions and escalation to the product manager.

Product manager:

- the end result in the form of the product
- and disputed questions the analyst cannot resolve.

> Key takeaway of the case: the cost of a change grows non-linearly as the task moves down the pipeline.

Analytics sign-off is cheap control over an expensive mistake.

## Case 2. Curating analytics: the product manager as a bottleneck

### Task

Delivery again, but now scale matters.

The flagship product's manager combines several roles:

- team lead of the analyst team,
- curator,
- event organizer.

Sign-off on all analytics tasks was concentrated on that one person.

A queue built up, solutions arrived raw or with a large number of open questions.

There was no single analytics template.

And analytics deadlines started affecting release deadlines.

### How the analyst intervened

We took two steps.

Step 1 — **a task brief template**.

Together with the product manager, we built a template that became the reference point for all analysts.

It included:

- task context
  - (where it came from,
  - which problems exist,
  - what we know)
- and the workflow
  - (what to investigate,
  - which competitors to analyze,
  - which constraints to account for,
  - who to coordinate with,
  - how to format the result).

A third block — the shape of the result:

- exactly what must be described — the process,
- its business value,
- the roles and their actions.

The template made expectations transparent and removed "what did you mean by that" at sign-off.

Step 2 — **the analytics curator role**.

We brought in a senior specialist who helps the analyst with concrete business analysis:

- discusses checkpoints,
- answers questions,
- checks the logic of solutions,
- warns about typical mistakes,
- helps format the result.

A curator is support, not "a second analyst who does everything themselves."

The role is floating and can be shared across specialists.

A real example:

- an analyst was preparing subscriber setup based on a copy and stated that competitors had no corresponding functionality.
- The curator suggested double-checking — it turned out the functionality did exist, just implemented differently and under other names.

Without that double-check, the system analyst would have designed the solution from scratch and missed nuances long proven in the market.

Worse still — the team could have mistaken this feature for a competitive advantage, leaned on it in positioning and marketing, and only later realized it's a baseline expectation for customers.

### What it gave the business

- A template describing the shape of an analytics deliverable — the parties' expectations stopped diverging.
- The product manager receives higher-quality, better-thought-through solutions; the sign-off queue stopped being a bottleneck.
- Faster onboarding of junior staff — the curator passes on context instead of leaving a junior to drown.
- Analytics no longer drags on, and release deadlines stopped depending on one person.

### Who is responsible for what

Analyst — the same set as in case 1.

Curator — disputed questions the analyst cannot resolve, plus pointers on what to pay attention to and what caveats exist.

Product manager — the global result.

Key takeaway of the case: concentrating sign-off on one person is an architectural vulnerability of the process.

A template and a curator take the load off the product manager without losing quality.

## Case 3. Building a new product: why understanding value isn't enough

### Task

The largest and most painful case — building a new HR product from scratch (Discovery).

For the first time in a long while, the team was entering an entirely new domain.

The product manager knew little about the area, and this particular team had never built a product from scratch before.

### How the analyst intervened — and where they lost

First we made three mistakes in a row.

Mistake 1 — **we underestimated the complexity of the domain**.

We tried to skip full business analysis because the process seemed simple.

We asked the system analyst to configure the process without a detailed description.

In reality there were many hidden stages and nuances affecting the scenarios.

Mistake 2 — **we brought in a junior analyst**.

The plan was to give them all the context and train them at the same time.

In Discovery, the product manager doesn't have that capacity:

- huge volume of tasks,
- high uncertainty,
- too many mistakes,
- independence is required.

We had to admit that Discovery needs middle+ analysts.

Mistake 3 — **we didn't agree on checkpoints**.

When a middle analyst came on board, they "drowned" in the new domain and didn't come back with updates.

The product manager had no idea what state the task was in.

### How we rebuilt the process

We started meeting regularly and working on the analytics as a pair.

The product manager brought:

- domain context,
- market research findings,
- constraints and risks,
- competitors,
- positioning principles for the future product.

The analyst brought:

- process structure,
- role identification,
- formalization of stages,
- identification of problems and bottlenecks,
- requirement formation.

We structured the process's business analysis like this:

- broke it into stages →
- identified the roles →
- described each stage and how the roles participate.
- Then identified the problems we will close →
- defined what must be at the input and output of each stage →
- worked out notifications and who they are for.

### What it gave the business

- We quickly gathered a huge volume of analytics — the kind that previously sank in clarifying questions.
- The number of clarifying questions dropped — context stopped getting lost.
- The architect and system analysts saw the process structure right away — they didn't have to assemble requirements piece by piece.
- The middle analyst grew into a domain expert.

### Who is responsible for what

Analyst:

- deadlines,
- formatting,
- support,
- questions and escalation.

Product manager:

- the end result
- and disputed questions.

> Key takeaway of the case: in Discovery, the product manager understands the product's value, but without structured business analysis it doesn't turn into a requirement.

A junior can't handle this, and a middle analyst without checkpoints loses their way.

## Collaboration patterns that work

The three cases add up to several patterns worth recording as working rules.

- **Sign-off before handoff.**

The analyst shows the solution to the product manager before it goes into systems analysis or development.

This isn't approving every single column — it's a check that the solution doesn't contradict the product as a whole.

The cost of such a check is an hour of the product manager's time; the cost of a fix in testing is days for the team.

- **The template as an expectations contract.**

A task brief template makes explicit what would otherwise surface at sign-off:

- what context is needed,
- what to investigate,
- what the finished result should look like.

Without a template, each analyst does "whatever they understood," and the product manager keeps redirecting.

With a template, the parties' expectations converge before the work begins.

- **The curator as an intermediate escalation layer.**

Not every analyst question should reach the product manager.

The curator is a senior specialist who closes the middle layer of questions:

- typical mistakes,
- solution logic,
- formatting.

Only disputed decisions that genuinely affect the product reach the product manager.

This takes the load off the product manager and speeds up analytics.

- **Regular checkpoints in Discovery.**

In a new domain, an analyst can't work autonomously for weeks — they lose context.

Regular paired sessions with the product manager (market context + process structure) are the only way to hold the direction.

Without them, the analyst either drowns or heads off in the wrong direction.

- **Responsibility assigned by role, not by task.**

Across all three cases, responsibility is fixed as follows: -

- the analyst owns the task (deadlines, formatting, support),
- the product manager owns the product (global result, disputed decisions).
- The curator owns support for the analyst.

This removes the blurring of "who is responsible for what" that was the root cause of the chaos.

## Where analysts usually lose

Let's break down the typical failures visible across all three cases.

- **The analyst dives into a solution without checking its value.**

In case 1, the analyst decides "the columns are important — I'll keep them all," ignoring UX and marketing.

That isn't the analyst's mistake — it's the absence of a checkpoint with the product manager.

Without sign-off, the analyst optimizes locally rather than within the product.

- **A junior in Discovery isn't a saving, it's lost time.**

Cases 2 and 3 show the same thing: under uncertainty, a junior needs constant context that the product manager doesn't have time to provide.

In the end, both the junior and the product suffer.

Middle+ in Discovery isn't a luxury, it's a constraint of the domain.

- **The analyst goes silent in a new domain.**

In case 3, the middle analyst "drowned" and stopped reporting back.

That isn't a communication problem — it's a problem of missing checkpoints.

Without explicit checkpoints, an analyst in a new domain will stay silent until it's too late.

- **Sign-off concentrated on one person.**

In case 2, the product manager became a bottleneck because all sign-off went through them.

That's a process architecture problem, not a product manager problem.

A template and a curator solve it structurally.

## How to set up a working relationship with the product manager

The three cases yield a practical recipe — what to fix with the product manager on day one of a task.

- **Agree on the shape of the result before you start.**

What exactly the analyst must deliver:

- the process by roles,
- a diagram of stages,
- a description of problems and bottlenecks,
- requirements.

Without this, "finished analytics" means different documents to the analyst and the product manager.

- **Agree on the checkpoints.**

One sign-off at the end isn't enough.

In Delivery — sign-off before handoff to systems analysis.

In Discovery — regular paired sessions.

Checkpoints aren't micromanagement; they're insurance against heading in the wrong direction.

- **Fix which questions the analyst decides alone and which get escalated.**

Not every column choice is a product manager's decision.

Routine decisions the analyst makes themselves; disputed ones are escalated to the curator or product manager.

The boundary must be explicit, otherwise the analyst is either paralyzed or takes over other people's decisions.

- **Define a curator for each task.**

It doesn't have to be the product manager.

A senior analyst who knows the domain is a sufficient curator for most tasks.

The product manager joins only for disputed decisions.

- **Use a task brief template.**

Context, workflow, shape of the result — three blocks that make expectations transparent.

The template isn't bureaucracy; it's a contract that removes "I thought you meant something else."

## Conclusions

- **Analytics sign-off** is a mandatory stage.

The analyst shows the solution to the product manager before handoff to systems analysis.

An hour of the product manager's time at sign-off is negligible compared to the cost of a fix in testing.

- **A task brief template** is an expectations contract.

- Without a template, each analyst does "whatever they understood";
- with a template, the parties' expectations converge before the work begins.

Context, workflow, shape of the result — three mandatory blocks.

- **A curator** takes the load off the product manager without losing quality.

The role is floating and shared among senior specialists.

Only disputed decisions that genuinely affect the product reach the product manager.

- Discovery needs **middle+**, not junior.

High uncertainty and a large volume of tasks require independence.

A junior in these conditions means lost time for both the analyst and the product.

- **Checkpoints** in a new domain aren't optional, they're necessary.

Regular paired sessions with the product manager are the only way to hold direction and keep the analyst from "drowning" in the domain.

- **Responsibility** is fixed by role, not by task.

The analyst owns the task, the product manager owns the product, the curator owns support.

Blurred responsibility is the cause of chaos in collaboration.
