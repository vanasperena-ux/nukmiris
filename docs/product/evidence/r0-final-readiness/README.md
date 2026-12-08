# R0 closure probes and reproduction

Pinned source `d25d970f4ce3b1c3a6abf7975d6c20793145a5c7`. Executor Linux x86-64, Node 24.22.3, npm 11.19.1, Docker 29.9.2, pinned PostgreSQL 17.11, Chromium 156.0.8078.79. Only disposable synthetic databases, providers and browser profiles were used. The published probes live in this documentation directory and were run from the tested checkout's `vnext/` folder. No accepted source or fixture was edited.

```sh
git checkout --detach d25d970f4ce3b1c3a6abf7975d6c20793145a5c7
cd vnext
export npm_config_cache="$(mktemp -d /tmp/nukmiris-npm.XXXXXXXX)"
npm ci --ignore-scripts
npm run build
npm run test:r0:runtime
# Set PROBES to the absolute path of this evidence directory in a separate checkout.
node "$PROBES/availability.mjs"
node --test --test-concurrency=1 "$PROBES/operational.mjs"
node "$PROBES/windows-hook-model.mjs" # deliberately exits 1
node local/r0-parity-browser.mjs /usr/bin/chromium
node local/final-browser.mjs /usr/bin/chromium
node local/reminders-browser.mjs /usr/bin/chromium
```

Use a bounded diagnostic timeout on fresh runs if the direct browser suite fails to terminate. Preserve full logs and identify only the fixture-owned Chrome child before cleaning it up. The original attempted exits are recorded below and in the raw status files.

To isolate the browser profile outside the temporary app fixture root without modifying the suite:

```sh
export R0_DIAGNOSTIC_BROWSER_ROOT="$(mktemp -d /tmp/nukmiris-closure-browser.XXXXXXXX)"
chmod +x "$PROBES/chromium-separate-profile.sh"
timeout 90s node local/final-browser.mjs "$PROBES/chromium-separate-profile.sh"
timeout 90s node local/reminders-browser.mjs "$PROBES/chromium-separate-profile.sh"
```

The wrapper changes only the Chromium user-data directory. Successful TAP plus exit zero is required. After the corresponding browser has exited, its separate disposable profile can be removed. This is a Linux control experiment. Windows Edge proof requires a native rerun.

| Session | Outcome |
| --- | --- |
| Dependency install and build | Exit 0 for both. [Install](install.log) · [Build](build.log) |
| Existing R0 runtime | 3 passed / 0 failed / 0 skipped, exit 0. [Log](runtime.log) |
| NM-024 and availability real TCP probes | 2 passed / 0 failed / 0 skipped, exit 0. HTTP 200 while one outcome remained UNKNOWN and protected, zero calendar entries and no confirmation. A held source read reached `AVAILABILITY_HELD` in 1,147 ms with zero operations/replies. After unlocking, the original input ID completed with an offer and zero calendar entries. [Log](operational.log) |
| In-memory availability probes | Exit 0. Normal, sparse, full-year empty and deadline runs. [Measurements](availability.log) |
| Direct Chromium R0, Final, RM-1 | R0 and RM-1 each 1 passed / 0 failed / 0 skipped and exit 0. Final printed scenario PASS, then cleanup failed with `ENOTEMPTY` and process lingered. After terminating only the new fixture-owned browser, Node gave 0 passed / 1 failed / 0 skipped, exit 1. [R0](r0-parity-browser.log) · [Final](final-browser.log) · [RM-1](reminders-browser.log) · [Exits](browser.status) |
| Separate-profile Linux workaround | Final and RM-1 each 1 passed / 0 failed / 0 skipped, exit 0 under the external wrapper. [Final](final-separated.log) · [RM-1](reminders-separated.log) · [Exits](separated.status) |
| Hook-order model | Intentional synthetic cleanup failure. Scenario PASS marker, 0 passed / 1 failed / 0 skipped, exit 1. [Log](windows-hook-model.log) |
| Published prior evidence recheck | 16 RC-1, 26 RM-1 and 16 N1 manifest payloads matched at published refs. Head deltas were documentation/evidence only. [Integrity](integrity.log) |

Logs combine stdout and stderr. The Windows owner record has no independently accessible raw stdout/stderr attachments. The report preserves the distinction between owner-recorded results and new Linux logs.
