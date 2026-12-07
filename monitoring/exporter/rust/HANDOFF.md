# HANDOFF — red-exporter → pure Rust

For the next session. Read `MAP.md` (plan), then this file, then `DECISIONS.md`. Root for every
`rust-anything` call: `monitoring/exporter` (ADR-007).

## Where the port stands

* **Parity: 46/46 app cases, fallback rate 0%.** The pure Rust binary answers every recorded
  request, effect and `.dump` byte-for-byte. The one exception is the startup line, which now says
  `(rust)` (ADR-003).
* **Units:** all four bridgeable units pass `gate` and `diff`:

  | Crate | Cases | Size |
  | --- | ---: | --- |
  | `rust/metrics-rs` | 230/230 | 2.7x |
  | `rust/config-rs` | 229/229 | 4.9x |
  | `rust/beacon-rs` | 34/34 | 1.1x |
  | `rust/posthog-pull-rs` | 35/35 | 0.9x |

* `rust/jsnum` — shared JavaScript number/JSON semantics (ADR-012), no bindings.
* Hand-written in `rust/app`: `store.rs` (the sink), `units/mod.rs` + `units/shared.rs` (router,
  CORS, `OPTIONS`, 404), `main.rs` (settings, port, poller). Reason: ADR-011.
* `Dockerfile.rust` builds and runs (29.2 MB image, 8.73 MB compressed) — ADR-014.

## The exact commands

The effects are captured with `sqlite3 -json`, so the replay needs a sqlite3 with `-json` (3.33 or
later — the recorded artifacts came out identical on 3.51.0 and 3.54.1, and ADR-015 is why `.dump`
is not used).

```sh
# replay the production-shaped build (ADR-013)
rust-anything app replay . --build 'sh -c "START_POLLER=1 POSTHOG_PULL_INTERVAL=3600 \
  BEACON_DB=$PWD/rust/.tmp/beacon.sqlite BEACON_PORT=$PORT exec ./rust/app/target/release/index"'

# one unit
rust-anything gate rust/metrics-rs && rust-anything diff rust/metrics-rs

# the lift's proof: rebuilds the binary, replays all 46 cases, fails on any mismatch
(cd rust/app && cargo test)
# …it rewrites rust/app-cases/replay-report.md with the debug binary's path, so regenerate
# the committed report with the ADR-013 command above before committing that file.

# the measured state of the port
rust-anything map . --write        # rust/PORT_MAP.md

# the original, for reference
bun test && bun run src/index.ts
```

Build the app with `cargo build --release --manifest-path rust/app/Cargo.toml`.

## What is left

1. **`app lift` — done by hand, don't chase the tool.** `app lift` replays `cargo run` with no
   environment, so all 46 cases differ (ADR-013). The lift itself needed nothing more: the fallback
   is gone (`original.rs` deleted), the crates keep their bindings (harmless, they compile natively).
   The missing proof is now `rust/app/tests/app_cases.rs`: `cargo test -p index` (or `cargo test` in
   `rust/app`) boots the binary behind the ADR-013 wrapper via `rust-anything app replay --json` and
   requires 46/46 with a fallback rate of 0%. It reads the tool's JSON rather than reimplementing the
   replay, so the sink, proxy, normalizer and `db_reset`/`db_dump` rules cannot drift from the tool.
   It needs `rust-anything` on `PATH` and fails (never skips) without it. `rust-anything gate`
   does not cover the front door at all (its `rust-anything.json` is `kind: http`, which `gate`
   rejects), so this test **is** the app's gate. Mutation-checked: one byte
   changed in a recorded header (`POST, OPTIONS` → `POST,OPTIONS`) turns it red with the per-case
   diff, and it is green again once reverted.
2. **CI wiring** — nothing runs `cargo test` for this crate yet (the site's workflows do not touch
   `monitoring/exporter`). A job needs `cargo install rust-anything` first, which is the slow part;
   decide whether that belongs in the shared workflow or a separate one.
3. **Cutover** — `rust/cutover.sh` walks it: build the image, replay, switch `docker-compose.yml`,
   verify the scrape, roll back. Nothing has been switched; `Dockerfile` and `docker-compose.yml`
   are untouched.
4. **README** — add the Rust path (build, image, the one-command replay) once the cutover is
   approved. The Bun section stays valid until then.

## Known behaviour differences (all accepted, none recorded as a mismatch)

* Startup line: `red-exporter (bun)` → `red-exporter (rust)` (ADR-003).
* A JSON body containing a **lone surrogate escape** (`"\ud800"`) is a 400 here and a 200 in the
  original: Rust strings cannot hold it and `serde_json` rejects the escape.
* An unparsable `BEACON_PORT` (e.g. `abc`) makes Bun fail to listen; the Rust binary falls back to
  `PORT`, then 9100.
* `getSettings()` **with no argument** answers `Bun is not defined` — the recorded behaviour outside
  Bun. The app always passes the real environment, so this path is unreachable in production.
* HTTP header **names** are lower-case and `date` is added by hyper; values and bodies match. The
  recorded cases compare values.
* `portfolio_posthog_pull_duration_seconds` is a wall-clock value and is wildcarded in the
  recorded metrics bodies.
