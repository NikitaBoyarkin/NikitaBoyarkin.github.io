---
title: "portfolio-pulse — a zero-dollar data stack over my own repos"
description: "dlt → DuckDB → dbt → GitHub Actions → Streamlit: 55 public repositories, 54 active on a push within 90 days, five mart models, and a pipeline that refreshes daily with no paid account."
star:
  situation: "Whether a project is still alive is answered from memory: the last commit date, the star count and this week's activity live in three places and age at different speeds"
  task: "I needed a data stack that measures the health of my own repository portfolio and refreshes without a server, without a paid account and without secrets in the dashboard"
  action: "Ingestion through dlt and GitHub GraphQL, storage in one DuckDB file, dbt staging and marts, GitHub Actions orchestration with a daily run, a Streamlit dashboard and parquet as the published layer"
  result: "The 2026-11-18 snapshot holds 55 public repositories with 54 active on a push within 90 days; five mart models and 11 checks build from one command, and the data refreshes itself once a day"
track: engineering
dataset: real
hero: images/portfolio-pulse.svg
ogImage: /images/og/portfolio-pulse.png
proof:
  - value: "55 repositories"
    label: "in the 2026-11-18 snapshot: dim_repos and fct_portfolio_health over the account's public repositories"
    kind: measured
  - value: "54 of 55 active"
    label: "a push within the last 90 days — the status is computed in dbt, not in a script"
    kind: measured
  - value: "0 ₽"
    label: "the stack's cost: dlt, DuckDB, dbt Core, GitHub Actions and Streamlit with no paid account"
    kind: derived
impact:
  - "55 public repositories in the 2026-11-18 snapshot; 54 active (a push within 90 days), one moved to quiet"
  - "Layers: data 42 repositories, web 7, learning 6 — 'where the time goes' answers from a seed table, not a guess"
  - "Five mart models: dim_repos, fct_portfolio_health, fct_repo_snapshots, fct_activity_weekly, fct_layer_activity"
  - "53 weeks of contributions in a trailing 365-day window; stars are written as a snapshot, so history starts at the first run"
  - "11 checks: nine dbt tests on the models and two pytest on the seed that assigns repositories to layers"
  - "A daily run at 03:00 UTC commits ~100 KB of parquet back to main: one commit a day is the price of having no database"
tools:
  - Python
  - dlt
  - DuckDB
  - dbt Core
  - GitHub Actions
  - Streamlit
  - Parquet
date: 2026-11-18
updated: 2026-12-10
github: https://github.com/NikitaBoyarkin/portfolio-pulse
bet: "A data stack does not need a server or a bill: when the source is an API and the volume is tens of thousands of rows, a DuckDB file and dbt produce the same mart layer as a cloud warehouse for 0 ₽ and with no secrets in a public dashboard."
failureBar: "The stack is accepted only if one command reproduces the run, the dbt tests pass on fresh data, and the public dashboard contains no private repository at all."
retro: "The hypothesis held: a daily run, five mart models and parquet in git work with no server. The expensive part was not the build but the honesty of the scope — private repositories never reach the public layer, and that limit is recorded rather than papered over."
related:
  - /projects/oss-catalog/
  - /projects/airflow/
  - /projects/site/
---

## Situation

"Is this project still alive?" is a question asked about any repository, and it is answered from memory: the last commit date, the star count, whether anything happened this week. Three facts live in three places, age at different speeds, and a month later none of them is good enough to decide on.

Counting this by hand is pointless: the metrics are trivial one by one and never assemble without a layer that calls the API, stores the data, computes the marts and refreshes itself. And the whole point of the exercise is to build that layer without a server and without a bill — otherwise the cost of the question exceeds the value of the answer.

## Task

I needed a data stack that measures the health of my own repository portfolio and refreshes without a server, without a paid account and without secrets in the dashboard.

## Actions

### Ingestion

`dlt` pulls from GitHub GraphQL into a single DuckDB file. GraphQL is chosen not out of love for it but because two things the pipeline needs do not exist in REST: commit contributions per repository through `commitContributionsByRepository`, and the contribution calendar. Two windows are queried — 90 days and a year — and both activity metrics are computed from them.

The token has to be a user token rather than the Actions `GITHUB_TOKEN`: the bot sees a single repository and cannot read the contribution calendar. A fine-grained read-only token on public repositories lives in a dedicated Actions secret.

### Storage and transformation

Storage is `data/github.duckdb`, one file. Transformation is dbt through `dbt-duckdb`: the staging layer normalises the API responses, the marts compute the published tables. Five models: `dim_repos`, `fct_portfolio_health`, `fct_repo_snapshots`, `fct_activity_weekly`, `fct_layer_activity`.

Repository status is computed in the model rather than in a script: `active` is a push within 90 days, `quiet` within a year, `dormant` older, `archived` separate. That matters because the same "is it alive" question is asked in the dashboard, in the parquet and in a test, and three different answers would be worse than none.

The layer ("where the time goes") comes from a `repo_layers` seed table rather than from the names: a repository name does not say whether it holds data or a website, and an invented heuristic would have produced a confident and wrong split.

### Orchestration

GitHub Actions runs the pipeline daily at 03:00 UTC: ingest, `dbt seed`, `dbt build`, tests, and a commit of `data/marts/*.parquet` back to `main`. One commit a day is the price of having no database: the published layer lives in git, its history is git's history, and there is no separate warehouse.

Stars are written as a snapshot today, so history starts at the first run rather than rolling backwards: there is no backfill, and that is a limitation rather than a forgotten feature.

### BI

Streamlit reads the parquet and shows freshness, statuses, commits over 90 days and a year, weekly activity and the distribution across layers. The dashboard holds no keys and no secrets: it reads published files, which is what makes it safe to open publicly.

### Checks

Nine dbt tests on the models (key uniqueness, not-null, allowed status values) and two pytest on the layer seed. The tests run in the same job as the build, so a stale mart cannot reach `main` unnoticed.

## Result

**The 2026-11-18 snapshot.** 55 public repositories, 54 of them active on a push within 90 days, one moved to `quiet`.

**Layers.** Data — 42 repositories, web — 7, learning — 6. That is the answer to "where the time goes", and it comes from the seed table rather than from the names.

**Marts.** Five models: `dim_repos`, `fct_portfolio_health`, `fct_repo_snapshots`, `fct_activity_weekly`, `fct_layer_activity`. `fct_activity_weekly` holds 53 weeks of contributions in a 365-day window.

**Checks.** 11: nine dbt tests and two pytest. `make transform` builds the seed, the models and the tests in one command; `make serve` starts the dashboard.

**Cost.** 0 ₽: dlt, DuckDB, dbt Core, GitHub Actions and Streamlit, with no paid account, no server and no dedicated database. The published layer is about 100 KB of parquet a day, committed to `main`.

**Reproducibility.** `uv sync --all-groups` → `make ingest` (55 public repositories, a minute or two) → `make transform` → `make serve`. Everything runs locally except the GitHub API.

## What I learned

A data stack is less about tools than about where a question ends. While a metric lives in your head, "the project is alive" means anything; once it lives in a dbt model it has a definition, a test and one place to change it. The three tools here are replaceable — the definition of status is not.

The second lesson is about the boundary that makes a public dashboard possible. Publicity is achieved not by careful output but by private repositories never entering the data at all: ingest filters on `privacy: PUBLIC`, so they are absent from the parquet and there is nowhere for them to leak from. The contribution calendar still counts private activity as an unattributed daily total — exactly as GitHub itself shows it.

The third is about the price of free. Parquet in git means a commit a day and a growing history; that is a deliberate trade for having no warehouse, and when the history starts to hurt, moving to a release asset or MotherDuck is one model rather than a rewrite.

## Discussion points

- **Why DuckDB rather than a cloud warehouse.** The volume is tens of thousands of rows and the whole point is zero cost: a DuckDB file gives a SQL warehouse with no account, and the dbt models move to another adapter unchanged.
- **Why a seed rather than a name heuristic.** "Where the time goes" is the one metric the API cannot answer; an invented rule would have produced a confident and wrong split, while a 55-row table is checkable by eye.
- **Why parquet in git rather than a release asset from day one.** History in git is visible with no infrastructure and the volume is about 100 KB a day; the move to a release asset is deferred until the history noise starts to hurt.
- **Why issues and pull_requests are ingested but not modelled.** On a solo portfolio they are close to empty; they sit as raw tables and no published metric depends on them — recorded as debt rather than presented as a feature.

## Limitations

Public repositories only: the dashboard is public, so ingest filters on `privacy: PUBLIC` and a private repository never reaches the parquet.

A 365-day window: contributions and the issues/PR lookback stop at a year, and there is no longer history.

Stars are snapshots rather than reconstructed history: the first run is the beginning of the history.

There is no backfill for the same reason: `fct_activity_weekly` starts when the pipeline first ran.

Issues and pull_requests sit as raw tables without staging models: they are close to empty on this domain and no metric depends on them.

Data lives in git: a daily parquet commit is history noise in the repository, accepted deliberately.

## Documentation

- `README.md` — layers, metrics, how to run it and the known limits.
- `ingest/github_pipeline.py` — the dlt pipeline and the GraphQL queries.
- `transform/models/` — staging and the five mart models; `transform/models/marts/marts.yml` — the model tests.
- Run: `uv sync --all-groups` → `make ingest` → `make transform` → `make serve`; `make test` runs pytest and the dbt tests.
