#!/usr/bin/env python3
"""Provision the «08 · SQL-аналитика» dashboard from queries/*.sql.

Idempotent by insight name: an existing dashboard is reused, an unchanged tile
is skipped, a changed one is PATCHed. Dry run by default — writing the project
takes --apply. --verify re-runs the stored queries read-only.

    set -a && source monitoring/.env && set +a
    python3 sync.py              # dry run
    python3 sync.py --apply
    python3 sync.py --verify
"""

import argparse
import json
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

import run as sql_lib

DASHBOARD_NAME = "08 · SQL-аналитика"
DASHBOARD_DESCRIPTION = (
    "Контрольный SQL-слой портфолио: 14 запросов из monitoring/sql/queries/. "
    "Источник истины — файлы в репозитории; дашборд собран из них."
)


def http(method, path, body=None, attempts=3):
    """Call the PostHog API, retrying transport errors and 5xx — never 4xx."""
    # ponytail: retried POST may duplicate an insight | when: a duplicate appears by name
    data = json.dumps(body).encode() if body is not None else None
    headers = {"Authorization": f"Bearer {sql_lib.api_key()}",
               "Content-Type": "application/json"}
    url = sql_lib.base_url() + path
    last = None
    for attempt in range(attempts):
        try:
            request = urllib.request.Request(url, data=data, headers=headers, method=method)
            with urllib.request.urlopen(request, timeout=60) as response:
                raw = response.read().decode()
        except urllib.error.HTTPError as exc:
            detail = exc.read().decode(errors="replace")[:400]
            last = f"HTTP {exc.code}: {detail}"
            if exc.code < 500 and exc.code not in (408, 429):
                break
        except OSError as exc:  # URLError, ssl.SSLEOFError, socket timeouts
            last = str(exc)
        else:
            try:
                return json.loads(raw or "{}")
            except ValueError:
                raise SystemExit(f"sync failed: {method} {path}: non-JSON body: {raw[:200]}") from None
        if attempt < attempts - 1:
            print(f"retry {attempt + 1}/{attempts - 1}: {method} {path} ({last})",
                  file=sys.stderr)
            time.sleep(2)
    raise SystemExit(f"sync failed: {method} {path}: {last}")


def dashboard_by_name():
    found = http("GET", "/dashboards/?limit=100")
    for dashboard in found.get("results", []):
        if dashboard["name"] == DASHBOARD_NAME:
            return dashboard["id"]
    return None


def tiles_of(dashboard_id):
    detail = http("GET", f"/dashboards/{dashboard_id}/")
    out = {}
    for tile in detail.get("tiles", []):
        insight = tile.get("insight") or {}
        query = insight.get("query") or {}
        source = query.get("source") or query
        date_range = (source.get("filters") or {}).get("dateRange") or {}
        out[insight.get("name")] = {
            "id": insight.get("id"),
            "sql": (source.get("query") or "").strip(),
            "description": (insight.get("description") or "").strip(),
            "display": query.get("display") or "",
            "date_range": date_range.get("date_from") or "",
        }
    return out


def check_unique_titles(queries):
    """`title` keys the sync — a duplicate silently drops one tile."""
    by_title = {}
    for query in queries:
        by_title.setdefault(query["title"], []).append(query["file"])
    dupes = sorted((title, files) for title, files in by_title.items() if len(files) > 1)
    if dupes:
        lines = "\n".join(f"  «{title}»: {', '.join(files)}" for title, files in dupes)
        sys.exit("duplicate -- title: across queries/*.sql — title is the sync key, so\n"
                 "one of these tiles would silently win:\n" + lines)
    undeclared = sorted(q["file"] for q in queries if q["title"] == Path(q["file"]).stem)
    if undeclared:
        sys.exit("missing -- title: in " + ", ".join(undeclared) +
                 "\n(a file name would become the sync key and orphan a later tile)")


def render(query, contact_events):
    """Stored form: keep {filters}, bind only the contact-event list."""
    sql = query["sql"].replace(
        "{{contact_events}}", ", ".join(f"'{e}'" for e in contact_events)
    )
    return {"name": query["title"], "description": query["description"],
            "query": {"kind": "DataVisualizationNode", "display": query["display"],
                      "source": {"kind": "HogQLQuery", "query": sql,
                                 "filters": {"dateRange": {"date_from": query["date_range"]}}}}}


def tile_state(payload):
    """Everything render() owns — compared whole, so display/date drift lands.

    Mirrors `tiles_of()` field for field: add a field in both or `apply()`
    raises KeyError mid-batch.
    """
    source = payload["query"]["source"]
    return {
        "sql": source["query"].strip(),
        "description": (payload["description"] or "").strip(),
        "display": payload["query"]["display"],
        "date_range": source["filters"]["dateRange"]["date_from"],
    }


def apply(queries, contact_events):
    dashboard_id = dashboard_by_name()
    if dashboard_id:
        print(f"dashboard exists: {dashboard_id}")
    else:
        print(f"would create dashboard «{DASHBOARD_NAME}»")
        dashboard_id = http("POST", "/dashboards/", {"name": DASHBOARD_NAME,
                                                     "description": DASHBOARD_DESCRIPTION})["id"]
        print(f"dashboard created: {dashboard_id}")
    existing = tiles_of(dashboard_id)
    created = patched = skipped = 0
    for query in queries:
        payload = render(query, contact_events)
        current = existing.get(payload["name"])
        wanted = tile_state(payload)
        if current and all(current[key] == value for key, value in wanted.items()):
            skipped += 1
            continue
        if current:
            http("PATCH", f"/insights/{current['id']}/",
                 {"query": payload["query"], "description": payload["description"]})
            insight_id = current["id"]
            patched += 1
            print(f"patched  {payload['name']}")
        else:
            insight_id = http("POST", "/insights/", payload)["id"]
            created += 1
            # Only a new insight needs attaching; an existing one came from this
            # dashboard's tiles, and `dashboards` replaces the whole list.
            http("PATCH", f"/insights/{insight_id}/", {"dashboards": [dashboard_id]})
    print(f"created={created} patched={patched} skipped={skipped}")


def verify(queries, contact_events):
    dashboard_id = dashboard_by_name()
    if not dashboard_id:
        sys.exit(f"dashboard «{DASHBOARD_NAME}» not found")
    tiles = tiles_of(dashboard_id)
    bad = 0
    for query in queries:
        tile = tiles.get(query["title"])
        if not tile:
            print(f"MISSING  {query['title']}")
            bad += 1
            continue
        sql = sql_lib.render({"sql": tile["sql"]}, 90, contact_events)
        rows = sql_lib.as_rows(sql_lib.run_query(sql))[1]
        print(f"{'EMPTY' if not rows else 'ok':<7}{len(rows):>4} rows  {query['title']}")
        bad += 0 if rows else 1
    sys.exit(1 if bad else 0)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--apply", action="store_true", help="write to PostHog")
    parser.add_argument("--verify", action="store_true", help="read-only row-count check")
    args = parser.parse_args()
    queries = sql_lib.all_queries()
    check_unique_titles(queries)
    contact_events = sql_lib.load_contact_events()
    # A dry run touches no API, so a missing key is fine — but a *supplied* key
    # is validated here, so a phc_/phx_ mix-up still fails fast.
    sql_lib.api_key_or_none()
    if args.verify:
        return verify(queries, contact_events)
    if not args.apply:
        for query in queries:
            print(f"would sync  {query['id']:>3}  {query['display']:<20}{query['title']}")
        print(f"dashboard: «{DASHBOARD_NAME}» (dry run — pass --apply to write)")
        return
    apply(queries, contact_events)


if __name__ == "__main__":
    main()
