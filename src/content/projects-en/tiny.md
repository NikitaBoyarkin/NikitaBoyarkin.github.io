---
title: "tiny-projects — one question, one honest answer"
description: "Short money answers: the 450 000 ₽ Python gap rests on one company, the ruble really fell 37.9%, and Russia's prices rose 98.5% over a decade."
star:
  situation: "The portfolio has big cases, yet a short answer about money — how much, why, and whom to believe — lived in chats instead of a single checkable number"
  task: "I needed a layer of short answers to concrete money questions — a number, a source and a reproducible gate each — without diluting the flagship cases"
  action: "Built the tiny-projects repo: one folder per question, answer.py writes answer.json, the snapshot and SOURCE.md sit beside it, an offline gate checks README, answer.json and manifest.json, and the site hub is generated from the manifest"
  result: "Three money answers: the Python gap is 450 000 ₽ versus 139 838 ₽ without it, the real ruble rate fell 37.9%, and prices rose 98.5% in Russia versus 32.5% in the US"
track: analytics
dataset: real
hero: images/tiny.svg
ogImage: /images/og/tiny.png
proof:
  - value: "450 000 ₽"
    label: "median analyst salary range with Python versus 139 838 ₽ without it — the effect comes from one company"
    kind: measured
  - value: "37.9%"
    label: "real ruble weakening against the dollar over 2014–2024: World Bank exchange rate and CPI"
    kind: measured
  - value: "98.5%"
    label: "price growth in Russia over 2014–2024 versus 32.5% in the United States"
    kind: measured
tools:
  - Python
  - hh.ru
  - World Bank API
  - Astro
  - GitHub Actions
date: 2026-12-20
updated: 2026-12-19
github: https://github.com/NikitaBoyarkin/tiny-projects
bet: "A short answer becomes evidence only when the source, snapshot and gate sit next to the number: one question — one folder."
failureBar: "An answer is rejected if answer.py is not deterministic, the number in README disagrees with answer.json, or the hub drifts from manifest.json."
retro: "The pilot showed the real story is not 'Python is expensive' but 'one company holds the gap': an honest caveat beats a pretty number."
related:
  - /projects/vacancy-map/
  - /projects/site/
---

## Situation

The portfolio has big cases, yet a simple question about money — what a skill is worth, how much the ruble really fell, who pushed prices up faster — usually stays in a chat or a post and is almost never checked by one command.

## Task

I needed a layer of short answers to concrete money questions — a number, a source and a reproducible gate each — without diluting the flagship cases.

## Actions

### The answer contract

Each answer is a `tiny/NN-slug` folder in the `tiny-projects` repo: `README.md` with the question verbatim and the answer in one sentence, `answer.py` that deterministically writes `answer.json` offline, a committed snapshot under `data/` and `SOURCE.md` with the URL, capture date and hash. No network, no hand-edited result.

### The truth gate

`make check` in the repo runs every `answer.py`, checks that `answer.json` did not change, that the question, answer and number appear in `README.md` verbatim, that `SOURCE.md` cites a URL, and that `manifest.json` equals the freshly generated one. The portfolio's root `make check` calls this gate.

### The site hub

The page you are reading is generated from `manifest.json`: the list of questions and answers is rendered by a script between markers, so the hub cannot drift from the repo. A test holds the sync by rebuilding the block and comparing it with the file.

## Result

<!-- tiny-answers:start -->
- **How much higher is an analyst's salary range when Python is mentioned?** — 3.2 times higher: the median is 450 000 ₽ with Python versus 139 838 ₽ without it, but almost the whole gap comes from one company — without Alabuga it is 158 200 ₽ versus 139 838 ₽, just +13%. [`tiny/01-python-salary-gap`](https://github.com/NikitaBoyarkin/tiny-projects/tree/main/tiny/01-python-salary-gap) · 2026-12-18
- **How much has the ruble really weakened against the dollar over 2014–2024?** — Adjusted for both countries' inflation — by 37,9%, though nominally by 58,5%: 38,4 → 92,6 ₽ per dollar. [`tiny/02-real-ruble-rate`](https://github.com/NikitaBoyarkin/tiny-projects/tree/main/tiny/02-real-ruble-rate) · 2024-12-31
- **How much faster did prices rise in Russia than in the United States over 2014–2024?** — Prices rose 98,5% in Russia and 32,5% in the United States — 1.5 times faster. [`tiny/03-inflation-russia-vs-usa`](https://github.com/NikitaBoyarkin/tiny-projects/tree/main/tiny/03-inflation-russia-vs-usa) · 2024-12-31
<!-- tiny-answers:end -->

Three money answers and what they showed:

- **Python and salary.** The median is 450 000 ₽ with Python versus 139 838 ₽ without it — 3.2 times higher, but removing one company, Alabuga, leaves 158 200 ₽ versus 139 838 ₽, just +13%. The link rests on one employer.
- **The real ruble rate.** Nominally the ruble lost 58.5% against the dollar (38.4 → 92.6 ₽), but adjusted for both countries' inflation — 37.9%.
- **Prices in Russia and the US.** Over 2014–2024 prices rose 98.5% in Russia and 32.5% in the United States: 1.5 times faster.

## Limitations

- The vacancy snapshot is one date (2026-12-18), and skills were parsed for 219 vacancies out of 658.
- World Bank data are annual averages, the series ends in 2024, and the snapshot was taken in 2026.
- Three answers are a pilot on one theme (money), not a full map of questions.

## Documentation

- [tiny-projects](https://github.com/NikitaBoyarkin/tiny-projects) — the repo: `README.md`, `TEMPLATE/`, `scripts/check_tiny.py`, `scripts/build_manifest.py`, `manifest.json`.
- `src/data/tiny-manifest.json` — the manifest copy this hub is built from.
- `scripts/gen-tiny-hub.mjs` — the answers block generator.
