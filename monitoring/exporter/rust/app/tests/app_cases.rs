//! The lift's proof: replay every recorded app case against the Rust binary.
//!
//! `app lift` cannot finish this port on its own — it replays `cargo run` with the environment
//! unset, so all 46 cases differ (ADR-013). The fallback shim is already gone (`original.rs`), so
//! what was missing is a proof that runs from inside the crate: start the binary behind the same
//! `sh -c` wrapper the original used, replay every recorded case, and require 46/46.
//!
//! The replay itself is not reimplemented here on purpose. `rust-anything app replay` owns the
//! parts that decide whether a case matches — the outbound HTTP sink, `POSTHOG_HOST`/proxy
//! injection, the `epoch` normalizer, `db_reset`/`db_dump` around every case, the `[..]` wildcards.
//! A second harness with its own reading of those rules would pass or fail for reasons of its own,
//! which is exactly the false green this test exists to prevent.
//!
//! Requires `rust-anything` on `PATH` (`cargo install rust-anything`). A missing tool fails the
//! test rather than skipping it: a skipped proof is not a proof.

use std::path::{Path, PathBuf};
use std::process::Command;

/// The suite's size, pinned: a case that disappears must fail the build, not shrink the bar.
const CASES: usize = 46;

fn repo_root() -> PathBuf {
    // rust/app -> rust -> monitoring/exporter
    Path::new(env!("CARGO_MANIFEST_DIR"))
        .ancestors()
        .nth(2)
        .expect("CARGO_MANIFEST_DIR always has two ancestors")
        .to_path_buf()
}

/// One failed case from `app replay --json`, rendered so a red test shows the diff itself.
fn failure_text(case: &serde_json::Value) -> String {
    let name = case["case"].as_str().unwrap_or("<unnamed>");
    case["problems"]
        .as_array()
        .map(|problems| {
            problems
                .iter()
                .map(|problem| {
                    let field = problem["field"].as_str().unwrap_or("?");
                    format!(
                        "{name}: {field}\n{}",
                        problem["detail"].as_str().unwrap_or("").trim_end()
                    )
                })
                .collect::<Vec<_>>()
                .join("\n")
        })
        .unwrap_or_else(|| format!("{name}: the case failed without a reported field"))
}

#[test]
fn every_recorded_app_case_matches_the_rust_binary() {
    let root = repo_root();
    let cases = root.join("rust/app-cases");
    assert!(
        cases.join("http").is_dir(),
        "recorded cases not found at {}",
        cases.display()
    );

    // ADR-013: the binary answers the cases only when it starts with the original's environment.
    // The wrapper is quoted for a path that contains spaces, and `PORT` is the tool's free port.
    let bin = env!("CARGO_BIN_EXE_index");
    std::fs::create_dir_all(root.join("rust/.tmp")).expect("create rust/.tmp");
    let build = format!(
        "sh -c 'START_POLLER=1 POSTHOG_PULL_INTERVAL=3600 \
         BEACON_DB=$PWD/rust/.tmp/beacon.sqlite BEACON_PORT=$PORT exec \"{bin}\"'"
    );

    let output = Command::new("rust-anything")
        .args(["app", "replay", ".", "--json", "--build", &build])
        .current_dir(&root)
        .output()
        .unwrap_or_else(|err| {
            panic!(
                "could not run `rust-anything app replay` ({err}). \
                 Install it with `cargo install rust-anything`; this test proves the lift and \
                 will not pass without it."
            )
        });

    let stdout = String::from_utf8_lossy(&output.stdout);
    let report: serde_json::Value = serde_json::from_str(&stdout).unwrap_or_else(|err| {
        panic!(
            "`app replay` did not answer JSON ({err}).\nstdout:\n{stdout}\nstderr:\n{}",
            String::from_utf8_lossy(&output.stderr)
        )
    });

    let total = report["total"].as_u64().unwrap_or(0);
    let passed = report["passed"].as_u64().unwrap_or(0);
    let fallback = report["fallback"]["cases"].as_u64().unwrap_or(u64::MAX);
    let failures = report["failures"]
        .as_array()
        .map(|list| {
            list.iter()
                .map(failure_text)
                .collect::<Vec<_>>()
                .join("\n---\n")
        })
        .unwrap_or_default();

    assert_eq!(
        total, CASES as u64,
        "the recorded suite changed size ({total} cases, {CASES} pinned): \
         re-record before trusting the port"
    );
    assert!(
        failures.is_empty(),
        "{} case(s) diverged from the recording:\n{failures}\nreport: {}",
        report["failures"].as_array().map_or(0, Vec::len),
        cases.join("replay-report.md").display()
    );
    assert_eq!(passed, total, "passed {passed}/{total}");
    assert_eq!(
        fallback, 0,
        "the original answered {fallback} case(s): the lift is incomplete"
    );
}
