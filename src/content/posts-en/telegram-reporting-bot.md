---
title: "Automating weekly reports with a Telegram bot"
date: 2025-05-08
category: decision-log
image: /images/og/telegram-reporting-bot.png
tags:
  - automation
  - telegram
  - reporting
  - python
  - article
excerpt: "Weekly reports look like a small task, but eat up hours. How to move the routine out of slides into a Telegram bot on a schedule, what came of it, and the lessons left after a year and a half of running it."
updated: 2026-08-25
related:
  - /projects/bot/
  - /posts/rfm-segmentation-practical/
  - /posts/cohort-retention-guide/
  - /posts/bayesian-ab-testing/
keywords:
  - telegram bot reporting
  - report automation Python
  - scheduled report telegram bot
draft: false
---

Weekly reporting is one of those tasks that look small but eat up hours. Every Monday someone pulls numbers from SQL, copies screenshots, writes a summary, and posts it to a channel. We decided to automate it with a Telegram bot. This is a decision log: what worked, what didn't.

## Short version

A decision log on how weekly reports went from a manual routine to a Telegram bot that collects metrics and sends them on a schedule. It covers the minimal pipeline (SQL → schedule → telebot → channel), formatting a message to fit Telegram's limits, and the lessons from operating it.

The reader gets a working bot skeleton and a sense of when automating a report like this pays off — and when it doesn't.

## The problem with manual reports

Manual reporting has hidden costs:

- Depends on one person — they go on vacation, there's no report.
- Arrives irregularly — sometimes at 9:00, sometimes after lunch.
- Format drifts over time — a table, then text, then a screenshot.
- People copy numbers instead of interpreting them.

The real cost isn't hours, it's attention: the analyst spends focus on mechanics instead of making sense of the metrics.

## What the bot does

Every Monday at 9:00 the bot:

1. Connects to the data warehouse and runs pre-agreed SQL queries.
2. Computes week-over-week and year-over-year changes.
3. Assembles a compact message with 5–7 key metrics.
4. Posts it to the team channel.
5. Logs the run — a failure is visible immediately, not a week later.

The `/report` command lets anyone request a fresh version manually. It's insurance against "publish it right now."

<iframe src="/demos/telegram/index.html" title="Pipeline diagram: data warehouse → SQL → formatting → Telegram API → channel" height="280" loading="lazy" style="width:100%;border:0;border-radius:10px"></iframe>

## Why Telegram

The team already lived in Telegram. Putting the report there removed friction: no new tool, no login, no email filters. The report sits where people check messages anyway. A separate BI dashboard for a weekly snapshot is overkill — nobody will open it on Monday morning.

## In practice

In the pet project `telegram_bot` (private repo — access on request) I built the minimal pipeline: SQL query → `schedule` → `telebot` → channel. No frameworks or orchestrators — one page of code. This isn't a production system, it's a proof of concept: is Telegram enough as a channel for operational snapshots? It is.

### What changed

| | Before the bot | After |
|---|---|---|
| **Monday time** | ~40 min to collect + send | ~3 min for a quick scan |
| **Consistency** | Whenever the author got to it | Always 09:00 |
| **Format** | Drifted week to week | Stable template |
| **Access** | Author only | Whole team (`/report`) |
| **Failures** | Noticed a week later | Immediately in the log |

The bot skeleton:

```python
import telebot
import schedule
import time
from db import run_report_queries

bot = telebot.TeleBot(TOKEN)
CHANNEL = "@team_metrics"

def send_weekly():
    # SQL → dict of metrics with WoW and YoY
    metrics = run_report_queries()
    text = format_report(metrics)
    try:
        bot.send_message(CHANNEL, text, parse_mode="HTML")
        log_run(status="ok")
    except Exception as e:
        # Fallback: silence is worse than an error
        bot.send_message(CHANNEL, f"⚠️ Report failed: {e}")
        log_run(status="error", err=str(e))

# Monday 09:00
schedule.every().monday.at("09:00").do(send_weekly)

@bot.message_handler(commands=["report"])
def manual(message):
    send_weekly()

while True:
    schedule.run_pending()
    time.sleep(1)
```

Message formatting is a separate matter of care. Telegram supports HTML tags, but not all of them: `<b>`, `<i>`, `<code>` work, while colors and tables don't. The resulting template:

```python
def format_report(metrics: dict) -> str:
    lines = [
        "<b>📊 Weekly report</b>",
        f"Period: {metrics['period']}",
        "",
    ]
    for m in metrics["items"]:
        # ▲ green / ▼ red — WoW
        arrow = "🟢" if m["wow"] > 0 else "🔴"
        lines.append(
            f"{m['name']}: <b>{m['value']}</b>  "
            f"{arrow} {m['wow']:+.1%} WoW  "
            f"{m['yoy']:+.1%} YoY"
        )
    lines.append("")
    lines.append("ℹ️ /report — fresh snapshot")
    return "\n".join(lines)
```

▲▼ badges and emoji indicators work in Telegram without breaking formatting. No color needed — there isn't any anyway.

What I learned:

- **Reliability beats formatting.** A broken bot destroys trust faster than an ugly report.
- **A fallback is mandatory.** If the database is down, the bot should say so explicitly rather than go silent — silence gets discovered a week later as "where's the report?"
- **Keep it scannable.** One message with 5–7 metrics beats a long document. ▲▼ badges for WoW, no color needed — Telegram strips it anyway.
- **Log every run.** A `report_runs(status, ts, err)` table is the first step to monitoring without a monitoring system.
- **Keep SQL separate from the bot.** Queries live in a repo and get reviewed as code. The bot only calls and formats them.

## Conclusions

The bot has been running since mid-2024. In that time:

- **Not a single missed Monday.** The only failure was when the database host went down; the bot honestly wrote `⚠️ Report failed`, and the team learned about the problem before the admin noticed it.
- **The team stopped waiting for the report.** It's simply there in the channel at 09:01. New members join the channel and see the history — onboarding is zero.
- **Requests for new metrics appeared.** Once the report stopped being a problem, people started thinking about *what* they want to see, not *how* to get it.

The biggest surprise: the bot changed not the process, but the rhythm. Monday morning stopped being "who made the report?" and became "what's going on with the metrics?"

When not to use it:

- The audience needs deep context, interactive cuts, or formal sign-off — a bot isn't enough. It's for operational snapshots, not board meetings.
- Metrics change every week — the bot will go stale faster than it pays off.
- The team isn't on Telegram — the channel won't stick, and the friction won't go away.
