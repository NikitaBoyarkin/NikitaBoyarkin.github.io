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
import urllib.request

import run as sql_lib

DASHBOARD_NAME = "08 · SQL-аналитика"
DASHBOARD_DESCRIPTION = (
    "Контрольный SQL-слой портфолио: 14 запросов из monitoring/sql/queries/. "
    "Источник истины — файлы в репозитории; дашборд собран из них."
)


def http(method, path, body=None):
    data = json.dumps(body).encode() if body is not None else None
    headers = {"Authorization": f"Bearer {sql_lib.api_key()}",
               "Content-Type": "application/json"}
    request = urllib.request.Request(
        sql_lib.base_url() + path, data=data, headers=headers, method=method
    )
    with urllib.request.urlopen(request, timeout=60) as response:
        return json.loads(response.read().decode() or "{}")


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
        out[insight.get("name")] = {
            "id": insight.get("id"),
            "sql": (source.get("query") or "").strip(),
            "description": (insight.get("description") or "").strip(),
        }
    return out


def render(query, contact_events):
    """Stored form: keep {filters}, bind only the contact-event list."""
    sql = query["sql"].replace(
        "{{contact_events}}", ", ".join(f"'{e}'" for e in contact_events)
    )
    return {"name": query["title"], "description": query["description"],
            "query": {"kind": "DataVisualizationNode", "display": query["display"],
                      "source": {"kind": "HogQLQuery", "query": sql,
                                 "filters": {"dateRange": {"date_from": query["date_range"]}}}}}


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
        sql_now = payload["query"]["source"]["query"].strip()
        description_now = (payload["description"] or "").strip()
        if current and (current["sql"], current["description"]) == (sql_now, description_now):
            skipped += 1
            continue
        if current:
            http("PATCH", f"/insights/{current['id']}/",
                 {"query": payload["query"], "description": payload["description"]})
            insight_id = current["id"]
            patched += 1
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
    contact_events = sql_lib.load_contact_events()
    # A dry run touches no API, so a missing key is fine — but a *supplied* key
    # is validated here, so a phc_/phx_ mix-up still fails fast.
    sql_lib.api_key(required=False)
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
