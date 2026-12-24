---
title: "A Streamlit dashboard in a weekend: a prototype without a BI system"
date: 2026-08-27
category: guide
image: /images/og/streamlit-dashboard-prototype.png
tags:
  - streamlit
  - dashboard
  - python
excerpt: "The client wants to see metrics the day after tomorrow, and there's no BI system — or it's too heavy. Streamlit fills exactly that gap: a dashboard prototype over a weekend that you can share as a live link."
related:
  - /projects/streamlit/
  - /posts/dashboards-that-dont-lie/
  - /posts/reproducible-data-pipelines/
  - /projects/sales-calls/
keywords:
  - streamlit dashboard
  - dashboard prototype
  - python dashboard
draft: false
---

## Short version

Every product analyst hits the same situation: a stakeholder asks to "see the metrics" by Wednesday, and there's either no full BI system, or it's configured for other reports, or it takes a week of approvals.

The usual options: throw together a notebook with charts (can't be shown remotely), export Excel (can't be filtered interactively), or wait for BI (too late). Streamlit covers the fourth option: a working interactive dashboard in a weekend, living at a link and requiring nothing but Python.

This is specifically about a prototype, not a BI replacement. Streamlit won't beat Tableau or Power BI in production reporting for hundreds of users.

But it wins where speed matters: show a client a funnel on synthetic data, test a segmentation hypothesis interactively, run a metrics review with the team.

Below — the patterns I use to keep a prototype from turning into technical debt, and the limits worth knowing before you start.

## When you need a prototype, not BI

A BI system is infrastructure: sources, aggregation layers, access rights, refresh schedules. It's good when metrics have settled and need to be delivered regularly to a large audience. A prototype solves a different task: find out which metrics are actually needed and align with the client before they go into a production pipeline.

Typical scenarios where a Streamlit prototype beats BI:

- **Pre-sales and demos.** The client wants to "touch" the dashboard before signing. A link to a live app is more convincing than Figma screenshots.
- **A segmentation hypothesis.** RFM segmentation or cohort analysis takes several iterations with filters. In BI, each iteration is a ticket to change a view; in Streamlit you edit code and reload the page.
- **Aligning on definitions.** "Is an active user ≥1 session or ≥1 event?" The argument is settled not in Jira, but with two buttons in the prototype's sidebar.
- **Internal metrics review.** The analyst team looks at the same funnel in one interface and argues about the numbers, not about whose Excel is open.

The main criterion: if the metric is still taking shape, a prototype fits. If the metric is already computed in a pipeline and needed daily by a hundred people, that's BI, and Streamlit is redundant.

## A minimal app in one evening

A minimal working Streamlit dashboard is one file, pandas, and plotly. No frameworks, no bundlers, no frontend. Here's the template I start from: data loading, sidebar filters, a KPI row, and one chart.

```python
# app.py — minimal dashboard prototype
import pandas as pd
import plotly.express as px
import streamlit as st

st.set_page_config(page_title="RFM prototype", layout="wide",
                   initial_sidebar_state="expanded")


@st.cache_data
def load_data():
    return pd.read_csv("data/rfm.csv")


df = load_data()

# Sidebar filters
st.sidebar.title("Filters")
segments = st.sidebar.multiselect(
    "Segments:", df["segment"].unique(), default=df["segment"].unique()
)
monetary_range = st.sidebar.slider(
    "Revenue:", int(df["monetary"].min()),
    int(df["monetary"].max()),
    (int(df["monetary"].min()), int(df["monetary"].max())),
)

df_filt = df[
    df["segment"].isin(segments)
    & df["monetary"].between(*monetary_range)
]

# KPIs and chart
st.title("RFM customer analysis")
k1, k2, k3 = st.columns(3)
k1.metric("Customers", f"{len(df_filt):,}")
k2.metric("Avg. revenue", f"{df_filt['monetary'].mean():,.0f} ₽")
k3.metric("Avg. frequency", f"{df_filt['frequency'].mean():.1f}")

seg_counts = df_filt["segment"].value_counts().reset_index()
seg_counts.columns = ["segment", "count"]
fig = px.bar(seg_counts, x="segment", y="count", color="segment")
st.plotly_chart(fig, use_container_width=True)
```

Launch is one command, and the browser opens on its own:

```bash
pip install streamlit pandas plotly
streamlit run app.py
```

You can already show this to the client: filters work, the chart rebuilds, and `localhost:8501` can be screenshotted for a deck. Next come the details: app structure, caching, deployment.

## Multipage: navigation without pain

Once a prototype grows to hold funnel, retention, and revenue in one file, the code turns into an unreadable wall of text. Since version 1.30, Streamlit supports native multipage navigation via `st.navigation` — no routing, no Flask, no folder hacks. In the real [Product Analytics Dashboard](/projects/streamlit/) project I use exactly this pattern: one entry file and five page modules.

```python
# app.py — multipage dashboard entry point
import streamlit as st

st.set_page_config(
    page_title="Product Analytics", page_icon="📊",
    layout="wide", initial_sidebar_state="expanded",
)

overview = st.Page("pages/overview.py", title="Overview", icon="🏠")
funnel = st.Page("pages/funnel.py", title="Funnel", icon="🪣")
retention = st.Page("pages/retention.py", title="Retention", icon="🔁")
revenue = st.Page("pages/revenue.py", title="Revenue", icon="💰")

pg = st.navigation(
    [overview, funnel, retention, revenue],
    position="sidebar",
)
st.sidebar.divider()
st.sidebar.caption("SaaS dataset • 8 000 users • 2024–2025")
pg.run()
```

Each page is a separate `.py` file in the `pages/` folder, with its own title and widgets. Upsides: files stay short, each change reloads only the current page, and navigation lands in the sidebar automatically. For a prototype that means you can add sections as you align with the client without breaking the rest.

## @st.cache_data: compute once, display many times

The beginner's main trap: loading and recomputing data on every widget twitch. Move a filter — the whole pipeline restarts, and the page hangs for 10 seconds. `@st.cache_data` fixes this: a decorated function runs once per set of arguments, and the result is cached and reused.

```python
# data.py — generating and caching the dataset
import numpy as np
import pandas as pd
import streamlit as st


@st.cache_data(show_spinner="Preparing data…")
def get_data() -> dict[str, pd.DataFrame]:
    rng = np.random.default_rng(42)
    n = 8000
    users = pd.DataFrame({
        "user_id": [f"u{i:05d}" for i in range(n)],
        "signup_date": pd.date_range("2024-01-01", periods=n, freq="h"),
        "channel": rng.choice(
            ["organic", "paid_search", "social"], size=n, p=[0.5, 0.3, 0.2]
        ),
    })
    # ... events, subscriptions
    return {"users": users}  # etc.
```

Rules I keep in mind:

- **Cache loading and heavy aggregations.** `load_data()`, `cohort_retention_matrix()`, `funnel_counts()` — all under the decorator.
- **Don't cache filtering.** It's lightweight and depends on widget state — caching it is pointless.
- **Function arguments = cache key.** Change an argument — recompute. That's why heavy functions take simple parameters (period, segment) rather than an entire DataFrame.
- **`show_spinner` is about user experience.** The client sees "Preparing data…" instead of a silent freeze.

If the prototype's cache grows past a couple of thousand rows, consider switching to `@st.cache_resource` for objects that shouldn't be serialized (database connections, models).

## Filter widgets and rearranging, not recomputing

Widgets in Streamlit are both filters and a way to quickly align on definitions. A sidebar with `multiselect`, `slider`, and `date_input` turns a static report into an interactive tool where the stakeholder answers their own questions.

But there's a line not worth crossing: a dashboard shouldn't aggregate, it should rearrange. More on this principle in ["Dashboards that don't lie"](/posts/dashboards-that-dont-lie/).

Bad pattern: the dashboard recomputes retention from raw events on every click. Good pattern: the pipeline computed the aggregates once, the dashboard reads parquet and filters along axes. In a prototype this simplifies: heavy aggregation lives in a cached function, and widgets only slice an already-loaded DataFrame.

```python
# pages/funnel.py — funnel page with filters
import pandas as pd
import plotly.express as px
import streamlit as st
from data import get_data

d = get_data()
users, events = d["users"], d["events"]

st.sidebar.title("Slices")
channel = st.sidebar.multiselect(
    "Channel:", users["channel"].unique(), default=users["channel"].unique()
)

uids = users[users["channel"].isin(channel)]["user_id"]
ev = events[events["user_id"].isin(uids)]

steps = ["app_open", "signup", "activate", "start_trial", "subscribe"]
counts = {s: int(ev.loc[ev["event_name"] == s, "user_id"].nunique())
          for s in steps}

st.title("Activation funnel")
c1, c2, c3 = st.columns(3)
c1.metric("Signups", f"{counts['signup']:,}")
c2.metric("Activations", f"{counts['activate']:,}")
c3.metric("Payments", f"{counts['subscribe']:,}")

fig = px.bar(
    x=list(counts.keys()), y=list(counts.values()),
    labels={"x": "Step", "y": "Users"},
)
st.plotly_chart(fig, use_container_width=True)
```

Here `get_data()` from `data.py` is cached, filtering by channel is a light operation on an already-loaded DataFrame, and the funnel aggregation is a simple `groupby`. The dashboard isn't recalculating metrics from scratch — it's rearranging ready data across slices. That keeps the prototype fast and honest: the same numbers on every page.

## Deploy in 5 minutes

A prototype that lives only on `localhost` is half the job. Streamlit Community Cloud makes deployment free and quick: a GitHub repo → `share.streamlit.io` → select `app.py` → a live URL in a minute.

The deployment checklist I use:

- `requirements.txt` with pinned versions: `streamlit==1.45.*`, `pandas==2.*`, `plotly==5.*`. Without pins, Streamlit occasionally breaks the API between minor versions.
- `app.py` at the root, or the path specified explicitly in the deploy UI.
- Data either in the repo (for synthetic data) or connected via `st.secrets` (for real sources). No hardcoded tokens in code.
- `.streamlit/config.toml` for theme and title if you want branding.

An alternative for private prototypes — Docker on an internal server, or Render. Streamlit Community Cloud is public, so real client data must not go there; it works for internal demos. For sensitive data, run a container inside the corporate network instead.

## Where Streamlit breaks

A prototype is good as long as it stays a prototype. Here are the boundaries where Streamlit turns from an accelerator into a brake:

- **Performance on large data.** Everything put into `@st.cache_data` lives in process memory. A dataset of hundreds of megabytes is already a problem; gigabytes definitely are. Fix: aggregate at the SQL/parquet layer before Streamlit, don't pull raw events in.
- **Complex UI.** Custom components, drag-and-drop, elaborate tables with conditional formatting — all of it goes through third-party libraries (`streamlit-aggrid`) or `st.components.v1.html` with hand-written JS. If UI starts dominating the data, it's no longer a prototype.
- **Multi-user access and permissions.** Streamlit has no built-in auth or role model. Fine for an internal prototype; not fine for a 50-user dashboard with differentiated access.
- **Real-time updates.** Auto-refresh exists (`st_autorefresh`), but it isn't streaming. If you need data seconds fresh, look at specialized tools.
- **Versioning and rollbacks.** No built-in dashboard change history. Every deploy is a git commit, but rollbacks are manual.

The main signal that it's time to replace the prototype: it has become a daily report for the team. As soon as people open the dashboard out of habit rather than to test a hypothesis, that's the signal to move aggregates into the pipeline and the UI into BI.

## Takeaways

Streamlit is a tool for a narrow but frequent scenario: show the client or team interactive metrics over a weekend while the BI system isn't set up or isn't appropriate. It doesn't replace the pipeline and it doesn't replace BI — it fills the gap between "a notebook nobody will open" and "a BI dashboard that gets approved in a month."

Patterns that keep a prototype healthy:

- **Multipage via `st.navigation`** — short files, independent pages.
- **`@st.cache_data` on loading and heavy aggregations** — no recomputation on every click.
- **Rearranging, not aggregating** — the dashboard filters ready data instead of recalculating metrics. More in ["Dashboards that don't lie"](/posts/dashboards-that-dont-lie/).
- **Deploy via Streamlit Community Cloud** for public prototypes, Docker for internal ones.
- **An honest boundary with BI** — a prototype becomes a problem when it turns into a daily report.

A working multipage dashboard with an AARRR funnel, cohorts, and MRR — in the [Product Analytics Dashboard](/projects/streamlit/). And the reproducible data pipeline under the prototype's hood is a separate topic in ["Reproducible data pipelines"](/posts/reproducible-data-pipelines/).

If the metric is still taking shape and the client wants to "touch" it — Streamlit. If the metric has settled and people read it daily — BI. The difference isn't the tools, it's the metric's stage of maturity.
