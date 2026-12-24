---
title: "GitHub Actions for analysts: automation without waiting in the dev queue"
date: 2026-08-27
category: guide
image: /images/og/github-actions-automation.png
tags:
  - python
  - automation
  - ci-cd
  - github-actions
excerpt: "A report at 7 a.m. with no laptop left on and no rented server. How an analyst automates pipelines and reports with GitHub Actions — cron, secrets, artifacts, push triggers."
related:
  - /posts/reproducible-data-pipelines/
  - /posts/telegram-reporting-bot/
  - /projects/sql/
keywords:
  - github actions analyst
  - analyst automation
  - ci/cd for reports
draft: false
---

## Short version

An analyst rarely owns infrastructure: no server, no kube cluster, no production access. What they do have is a repo with code and the habit of running scripts by hand whenever a number is needed. A manual run isn't a pipeline — it's a ritual: forget to run it and there's no report, laptop off and there's no data, developers busy and the CI queue hangs for a week.

GitHub Actions closes that gap with no budget and no dev queue. It's a free runner that executes your Python on a cron, puts the result into the repo, sends a report to Telegram, and logs a failure when something breaks.

For small analytical tasks — scraping, a daily digest, dataset regeneration, metric test runs — that's enough. In this post I break down how to set up such a workflow, from YAML to a working script, without spending a single minute on admin work.

## Why GitHub Actions

When "run a script on a schedule" first comes up, an analyst usually has three options:

- **Local cron.** Works, but the machine has to be on. A 7 a.m. report means the laptop never sleeps. It also breaks the "don't run it by hand" rule outright.
- **Your own server or cloud.** Costs money and needs setup. An analyst isn't an admin: provisioning a VPS, configuring supervisor, watching certificates — that's someone else's job. Google Cloud Scheduler solves the task but spreads the project across several services when all the files already live in git.
- **GitHub Actions.** The runner spins up on its own, the code is already in the repo, and the schedule is one cron line. Free for private repositories: 2,000 minutes per month and 500 MB for artifacts. For an analytics script that runs a couple of minutes a day, the limit is barely noticeable — my pet project spent 133 minutes over 20 days.

Triggers come in three kinds:

- **Schedule** — cron in UTC, e.g. `0 7 * * *` to run every day at 07:00.
- **Event** — `push`, `pull_request`, a release. Handy for running metric tests on every code change.
- **Manual** — `workflow_dispatch`, a button in the UI for one-off runs.

For an analyst these are three different scenarios: a daily digest on cron, regression tests on every PR, and a manual ad-hoc run without opening the laptop locally.

## Minimal project architecture

A repository for an automated analytics script looks like this:

```
analytics-bot
│
├── .github
│   └── workflows
│       └── run_daily.yml
│
├── .gitignore
├── requirements.txt
├── parser.py
├── cleanup.py
├── parsed_data.csv
└── README.md
```

Three file roles:

- `run_daily.yml` — workflow description: when to run, what to install, which scripts to call, where to commit the result.
- `parser.py` — the main script: collects data, computes metrics, sends the report to Telegram, updates `parsed_data.csv`.
- `cleanup.py` — a utility script: deletes rows older than three months so the CSV doesn't grow without bound.

One YAML — one scenario. When there are several tasks, create separate workflow files instead of piling everything into one job. That lets runs happen in parallel and keeps logic from mixing: daily parsing and weekly cleanup are different files.

## A working workflow: YAML from start to finish

A minimal `run_daily.yml` that fires on cron at 07:00 UTC, installs dependencies, runs the parser, commits the updated CSV, and cleans up old data:

```yaml
name: Daily analytics bot

on:
  schedule:
    - cron: '0 7 * * *'
  workflow_dispatch: {}

env:
  BOT_TOKEN: ${{ secrets.TELEGRAM_TOKEN }}
  CHANNEL_ID: ${{ secrets.TELEGRAM_CHANNEL }}

jobs:
  daily-run:
    runs-on: ubuntu-latest

    steps:
      - name: Checkout code
        uses: actions/checkout@v4

      - name: Set up Python
        uses: actions/setup-python@v5
        with:
          python-version: '3.11'

      - name: Install dependencies
        run: python -m pip install -r requirements.txt

      - name: Run parser
        run: python parser.py

      - name: Commit CSV if changed
        env:
          GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
        run: |
          git config user.name "github-actions[bot]"
          git config user.email "github-actions[bot]@users.noreply.github.com"
          git add parsed_data.csv
          git diff --cached --quiet || git commit -m "Update CSV with latest data"
          git push

      - name: Delete old data
        run: python cleanup.py
```

Key points:

- **Cron in UTC.** If you're in another time zone, account for the offset. `0 7 * * *` is 07:00 UTC, which is 10:00 in Moscow.
- **`workflow_dispatch`** adds a manual run button in the Actions UI. Useful for debugging and ad-hoc runs.
- **`GITHUB_TOKEN`** — a built-in token for committing and pushing to the same repository. No need to create it separately; GitHub issues it automatically.
- **`actions/setup-python@v5`** — a pinned Python version. Without this step the runner uses a system interpreter whose version you don't control.
- **`git diff --cached --quiet || git commit`** — commits only when there are changes. No empty commits, no cluttered history.

To trigger on a push to `main`, add a separate block:

```yaml
on:
  schedule:
    - cron: '0 7 * * *'
  push:
    branches:
      - main
  workflow_dispatch: {}
```

This lets you run regression tests on every code change, not just on a schedule. For an analyst editing a metric calculation, that's insurance: a broken invariant stops the build before merge.

## The analyst's script: parsing, computation, report

The Python part stays an ordinary script. GitHub Actions doesn't dictate code structure — it simply runs what you wrote. Secrets from YAML arrive as environment variables, read via `os.getenv`.

```python
import os
import requests
import pandas as pd

BOT_TOKEN = os.getenv("BOT_TOKEN")
CHANNEL_ID = os.getenv("CHANNEL_ID")

def collect_data() -> pd.DataFrame:
    # your parsing here: API, DB, scraping
    # return a DataFrame with daily metrics
    return pd.DataFrame({
        "date": ["2026-08-27"],
        "visits": [1240],
        "signups": [38],
        "conversion": [0.0306],
    })

def build_report(df: pd.DataFrame) -> str:
    row = df.iloc[-1]
    return (
        f"Digest for {row['date']}\n"
        f"Visits: {row['visits']}\n"
        f"Signups: {row['signups']}\n"
        f"Conversion: {row['conversion']:.1%}"
    )

def send_to_telegram(text: str) -> None:
    url = f"https://api.telegram.org/bot{BOT_TOKEN}/sendMessage"
    requests.post(url, data={
        "chat_id": CHANNEL_ID,
        "text": text,
        "parse_mode": "HTML",
    })

if __name__ == "__main__":
    df = collect_data()
    df.to_csv("parsed_data.csv", index=False, mode="a", header=False)
    send_to_telegram(build_report(df))
```

The script stays locally testable: environment variables come from `.env` and `python-dotenv` locally, and from secrets in CI. That means you can debug on your machine without burning runner minutes.

Dependencies are pinned in `requirements.txt`:

```bash
pip freeze > requirements.txt
```

The file goes into the repo, and the `python -m pip install -r requirements.txt` step installs exactly the versions that worked locally. Without this, one morning the runner will fall over because a library shipped a new major version.

## Secrets: tokens without leaks

A Telegram bot token, an API key, a DB password — none of that belongs in code. Secrets live in repository settings: **Settings → Secrets and variables → Actions → New repository secret**. Once created, the value isn't visible anywhere again — only the name.

In the workflow the secret is substituted as `${{ secrets.TELEGRAM_TOKEN }}`, and in Python it arrives via `os.getenv("BOT_TOKEN")`. The `.env` file must be in `.gitignore`:

```
.env
*.csv
*.log
```

CSV files should also be ignored if they're generated by the runner and committed automatically. That protects against accidentally committing a local file with sensitive data.

Important: secrets aren't passed to forked repositories and aren't visible in pull requests from forks. That's protection against leaks via PR, but it also means a workflow that depends on secrets can't be fully run from someone else's fork.

## Caching, artifacts, and triggers

When a script gets heavy — lots of dependencies or a model build — caching and artifacts come to the fore.

**Dependency cache.** `actions/setup-python@v5` caches pip by default. For finer control, use `actions/cache@v4`:

```yaml
- name: Cache pip
  uses: actions/cache@v4
  with:
    path: ~/.cache/pip
    key: ${{ runner.os }}-pip-${{ hashFiles('requirements.txt') }}
```

The cache is keyed by a hash of `requirements.txt`. Change the dependency list and the cache invalidates; otherwise it's reused. For a project with pandas, scikit-learn, and statsmodels, that cuts install time from minutes to seconds.

**Artifacts.** A run's output — a CSV, a PNG chart, an HTML report — can be uploaded as an artifact:

```yaml
- name: Upload report
  uses: actions/upload-artifact@v4
  with:
    name: daily-report
    path: report.html
    retention-days: 14
```

The artifact lives for 14 days and is available through the Actions UI. Handy for debugging: a run fails, you open the tab, download the report, and see exactly what the script generated before it crashed. The free tier gives 500 MB for artifacts — plenty for HTML and CSV.

**Push and PR triggers.** For metric regression tests — a separate workflow:

```yaml
name: Metrics regression tests

on:
  pull_request:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-python@v5
        with:
          python-version: '3.11'
      - run: python -m pip install -r requirements.txt
      - run: python -m pytest tests/test_metrics.py -v
```

This workflow doesn't depend on secrets and runs fine from a fork. A change to conversion calculation that breaks the invariant "sum of segments = total" will stop the PR before merge. More on regression tests for invariants in the post on [reproducible data pipelines](/posts/reproducible-data-pipelines/).

## Limits and where the free tier ends

GitHub Free for private repositories: 2,000 minutes per month and 500 MB for artifacts. For analytics scripts that's a lot. My daily parsing example spent 133 minutes over 20 days — the monthly limit is nowhere close.

Where the limit really starts to bite:

- **Heavy runs.** If a script runs an ML model for an hour every day, 2,000 minutes run out in a month. That's a signal the task has outgrown the free tier and it's time to consider a separate runner or a server.
- **macOS runners.** They burn minutes at 10× the billing rate of Linux. Unless you specifically need macOS, take `ubuntu-latest`.
- **Public repositories.** No limits, but data and secrets are visible. Analytics pipelines are usually kept private.
- **Single workflow duration.** One job cannot run longer than 6 hours. For an analyst that's almost never an issue, but worth knowing.

Run logs and errors live under **Actions → Jobs**. Each step has its own log, and Python `print` output shows up there — that's the main debugging channel. If the script fails, you open the failed step, read the traceback, fix the code, push, and the runner spins up again.

## In practice

The minimal setup for an analyst: `parser.py` + `run_daily.yml` + secrets in the repository + `.gitignore`. That's enough for a daily digest to arrive in Telegram with no laptop left on and no developers involved. When HTML report generation and channel delivery get added to the parsing, that's another step in the same workflow, not a new service.

In the [Telegram reporting bot](/posts/telegram-reporting-bot/) this pattern runs in production: the script collects metrics, formats a message, and sends it to the chat. In the [SQL Analytics Case Study](/projects/sql/) the same approach is used for regression tests on SQL invariants — a run on every PR, with no manual trigger.

## Tips

- Start with a single cron step. Run a workflow with one `echo` and one `python --version` to confirm the runner comes up. Then add your own script.
- Work out the script locally. The minute allowance isn't infinite, and debugging through Actions is slow: every run takes a minute or two just to spin up the runner.
- Keep tokens in Secrets only. A commit with a leaked token means revoking the key and issuing a new one, not "just an inconvenience."
- Log key values with `print`. In Actions that's the only way to see what's happening inside the script. `print(f"rows={len(df)}")` before sending is insurance against an empty report.
- Split jobs. If a project has several tasks — parsing, reporting, cleanup — move them into separate workflows. That allows parallel execution and isolates failures.
- Watch consumption. **Settings → Billing** shows how many minutes were spent in the month. macOS runners consume 10× as many minutes as Linux.

## Takeaways

For an analyst, GitHub Actions isn't about CI/CD in the classical sense — it's about automation without a budget. Cron replaces an always-on laptop, secrets replace a `.env` on a server, artifacts replace network shares, and push triggers replace eyeballing code. The free tier covers almost any small analytical scenario, and when it stops covering it, that's a sign the task has outgrown a pet project.

Three things to do first: stand up a minimal workflow with one cron run, move all tokens into secrets, and add `print` calls at the key steps of the script. After that, as needed: caching for heavy dependencies, artifacts for reports, regression tests on every PR. No dev queue and no laptop left on.
