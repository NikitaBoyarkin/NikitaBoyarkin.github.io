#!/usr/bin/env python3
"""Run the HogQL queries in queries/ against the PostHog Query API.

Stdlib only, read-only. The API key is read from POSTHOG_API_KEY and never
printed. A `phc_...` value is a project token, not an API key — the script
stops with an explanation instead of sending a doomed request.

    python3 run.py --list
    python3 run.py --run 20
    python3 run.py --run all --days 30 --json
"""

import argparse
import csv
import importlib.util
import json
import os
import re
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

HERE = Path(__file__).resolve().parent
QUERIES = HERE / "queries"
DASHBOARDS_PY = HERE.parent / "dashboards" / "create_dashboards.py"
DEFAULT_HOST = "https://us.posthog.com"
DEFAULT_PROJECT_ID = "451732"
META_KEYS = ("title", "description", "section", "display", "date_range")


def load_contact_events():
    """CONTACT_EVENTS lives in create_dashboards.py; import it, never copy it."""
    spec = importlib.util.spec_from_file_location("cd", DASHBOARDS_PY)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module.CONTACT_EVENTS


def parse(path):
    """Split a .sql file into its metadata header and the query body."""
    lines = path.read_text(encoding="utf-8").splitlines()
    meta, i = {}, 0
    while i < len(lines):
        line = lines[i]
        match = re.match(r"^--\s*([a-z_]+):\s*(.+?)\s*$", line)
        if match and match.group(1) in META_KEYS:
            meta[match.group(1)] = match.group(2)
        elif line.strip().startswith("--") or not line.strip():
            pass
        else:
            break
        i += 1
    query = {
        "id": path.stem.split("_")[0],
        "file": path.name,
        "sql": "\n".join(lines[i:]).strip(),
        "title": meta.get("title", path.stem),
        "description": meta.get("description", ""),
        "section": meta.get("section", "other"),
        "display": meta.get("display", "ActionsTable"),
        "date_range": meta.get("date_range", "-90d"),
    }
    return query


def all_queries():
    return [parse(p) for p in sorted(QUERIES.glob("*.sql"))]


def render(query, days, contact_events):
    """Bind the template for a one-off run: fixed window, no {filters}."""
    sql = query["sql"]
    sql = sql.replace(
        "{{contact_events}}", ", ".join(f"'{e}'" for e in contact_events)
    )
    sql = sql.replace("{filters}", "1 = 1")
    return re.sub(r"INTERVAL \d+ DAY", f"INTERVAL {int(days)} DAY", sql)


def base_url():
    host = os.environ.get("POSTHOG_HOST", DEFAULT_HOST).rstrip("/")
    host = host.replace(".i.posthog.com", ".posthog.com")
    host = host.replace("://i.posthog.com", "://posthog.com")
    project = os.environ.get("POSTHOG_PROJECT_ID", DEFAULT_PROJECT_ID)
    return f"{host}/api/projects/{project}"


def api_key_or_none() -> str | None:
    """The validated key, or None when POSTHOG_API_KEY is not set at all."""
    key = os.environ.get("POSTHOG_API_KEY", "").strip()
    if not key:
        return None
    if key.startswith("phc_"):
        sys.exit(
            "POSTHOG_API_KEY looks like a project token (phc_...), not an API key.\n"
            "Create a personal API key (phx_...) in PostHog → Settings → API keys,\n"
            "put it in monitoring/.env, then: set -a && source monitoring/.env && set +a"
        )
    return key


def api_key() -> str:
    """The key, or exit with load instructions — so `Bearer None` cannot happen."""
    key = api_key_or_none()
    if key is None:
        sys.exit("POSTHOG_API_KEY is not set. Load it first:\n"
                 "  set -a && source monitoring/.env && set +a")
    return key


def run_query(sql, attempts=4):
    """POST the HogQL to the Query API, retrying dropped connections."""
    payload = json.dumps({"query": {"kind": "HogQLQuery", "query": sql}}).encode()
    headers = {
        "Authorization": f"Bearer {api_key()}",
        "Content-Type": "application/json",
    }
    url = f"{base_url()}/query/"
    last = None
    for _ in range(attempts):
        try:
            request = urllib.request.Request(url, data=payload, headers=headers, method="POST")
            with urllib.request.urlopen(request, timeout=60) as response:
                return json.loads(response.read().decode())
        except urllib.error.HTTPError as exc:
            detail = exc.read().decode(errors="replace")[:400]
            last = f"HTTP {exc.code}: {detail}"
            if exc.code in (400, 401, 403):
                break
        except Exception as exc:  # noqa: BLE001 - retried, then reported
            last = str(exc)
        time.sleep(2)
    raise SystemExit(f"query failed: {last}")


def as_rows(result):
    columns = result.get("columns") or []
    rows = result.get("results") or []
    if columns and rows and isinstance(rows[0], list):
        return columns, rows
    return columns, rows


def print_table(columns, rows):
    if not rows:
        print("  (no rows)")
        return
    head = [str(c) for c in columns]
    body = [[("" if v is None else str(v)) for v in row] for row in rows]
    widths = [max(len(head[i]), *(len(r[i]) for r in body)) for i in range(len(head))]
    line = "  ".join(h.ljust(widths[i]) for i, h in enumerate(head))
    print("  " + line)
    print("  " + "  ".join("-" * w for w in widths))
    for row in body:
        print("  " + "  ".join(row[i].ljust(widths[i]) for i in range(len(head))))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--list", action="store_true", help="list the queries and exit")
    parser.add_argument("--run", default=None, help="query id (e.g. 20) or 'all'")
    parser.add_argument("--days", type=int, default=90, help="window for one-off runs")
    output = parser.add_mutually_exclusive_group()
    output.add_argument("--json", action="store_true", help="print raw JSON")
    output.add_argument("--csv", action="store_true", help="print CSV (header row + data)")
    args = parser.parse_args()

    queries = all_queries()
    if args.list or not args.run:
        if args.csv:
            writer = csv.writer(sys.stdout, lineterminator="\n")
            writer.writerow(["id", "section", "title"])
            writer.writerows([q["id"], q["section"], q["title"]] for q in queries)
            return
        for query in queries:
            print(f"{query['id']:>3}  {query['section']:<8}  {query['title']}")
        return

    selected = queries if args.run == "all" else [
        q for q in queries if q["id"] == args.run or q["file"] == args.run
    ]
    if not selected:
        sys.exit(f"no query matches {args.run!r}")

    contact_events = load_contact_events()
    out = {}
    multi = args.run == "all"
    writer = csv.writer(sys.stdout, lineterminator="\n") if args.csv else None
    for query in selected:
        sql = render(query, args.days, contact_events)
        result = run_query(sql)
        columns, rows = as_rows(result)
        out[query["id"]] = {"title": query["title"], "columns": columns, "rows": rows}
        if writer:
            # One document: with several queries `query_id` leads every row, so
            # the file parses as a single CSV instead of `#`-separated blocks.
            if multi:
                writer.writerow(["query_id", *columns])
                writer.writerows([query["id"], *row] for row in rows)
            else:
                writer.writerow(columns)
                writer.writerows(rows)
            continue
        if args.json:
            continue
        print(f"\n=== {query['id']} · {query['title']} ({len(rows)} rows) ===")
        print_table(columns, rows)

    if args.json:
        json.dump(out, sys.stdout, ensure_ascii=False, indent=2, default=str)
        print()


if __name__ == "__main__":
    main()
