# R0 browser harness correction evidence

Tested harness commit **`959374dad84cd6adb88c9d829df4dcf8d85fe894`** against accepted product baseline **`d25d970f4ce3b1c3a6abf7975d6c20793145a5c7`**. Changes are limited to seven browser test entrypoints, two related test fixtures and one shared browser test helper. Executable product code, SQL and workflow assertions are byte-identical to the accepted baseline. [Assertion comparison](logs/assertion-integrity.log)

## Correction

The previous fixture's cleanup removed its temporary root before Chromium and CDP shut down. Linux reproduced an `ENOTEMPTY` followed by exit 1 after the scenario printed PASS. The new fixture closes page CDP sockets, requests Chromium shutdown over its browser-level CDP connection, and confirms exit before removing the disposable profile. The bounded fallback addresses only the spawned browser PID tree on Windows or its own process group on Linux. If exit or socket closure cannot be confirmed, teardown fails and retains the profile for diagnosis while attempting fixture resource release. The success marker is printed after fixture removal. [Before evidence](https://github.com/vanasperena-ux/nukmiris/blob/bf623250cd7cf379e94f7ed78d33492754fad89f/docs/product/evidence/r0-final-readiness/final-browser.log)

## Fresh Linux verification

Node 24.22.3, npm 11.19.1, Docker 29.9.2, PostgreSQL 17.11 and Chromium 156.0.8078.79 on Linux x86-64. Dependency setup used `npm ci --ignore-scripts --cache /workspace/work/npm-cache`. Tests use isolated databases, profiles and synthetic providers. The eight paths that start a browser or try to start one, plus the explicit failed-assertion probe, have empty fixture-leftover and active profile-associated process listings. Chromium emitted usual executor D-Bus, OOM adjustment and background TLS diagnostics on stderr. Those did not change the TAP or exit results.

| Check | Pass | Fail | Skip | Exit | Output |
| --- | ---: | ---: | ---: | ---: | --- |
| build | — | — | — | 0 | [stdout](logs/build.stdout) · [stderr](logs/build.stderr) · [command](logs/build.command) |
| typecheck | — | — | — | 0 | [stdout](logs/typecheck.stdout) · [stderr](logs/typecheck.stderr) · [command](logs/typecheck.command) |
| scope | — | — | — | 0 | [stdout](logs/scope.stdout) · [stderr](logs/scope.stderr) · [command](logs/scope.command) |
| r0-parity | 1 | 0 | 0 | 0 | [stdout](logs/r0-parity.stdout) · [stderr](logs/r0-parity.stderr) · [command](logs/r0-parity.command) |
| final | 1 | 0 | 0 | 0 | [stdout](logs/final.stdout) · [stderr](logs/final.stderr) · [command](logs/final.command) |
| reminders | 1 | 0 | 0 | 0 | [stdout](logs/reminders.stdout) · [stderr](logs/reminders.stderr) · [command](logs/reminders.command) |
| browser-smoke | 1 | 0 | 0 | 0 | [stdout](logs/browser-smoke.stdout) · [stderr](logs/browser-smoke.stderr) · [command](logs/browser-smoke.command) |
| capacity | 1 | 0 | 0 | 0 | [stdout](logs/capacity.stdout) · [stderr](logs/capacity.stderr) · [command](logs/capacity.command) |
| rc1 | 1 | 0 | 0 | 0 | [stdout](logs/rc1.stdout) · [stderr](logs/rc1.stderr) · [command](logs/rc1.command) |
| services | 1 | 0 | 0 | 0 | [stdout](logs/services.stdout) · [stderr](logs/services.stderr) · [command](logs/services.command) |
| missing-browser | 0 | 1 | 0 | 1 | [stdout](logs/missing-browser.stdout) · [stderr](logs/missing-browser.stderr) · [command](logs/missing-browser.command) |
| runtime | 54 | 0 | 2 | 0 | [stdout](logs/runtime.stdout) · [stderr](logs/runtime.stderr) · [command](logs/runtime.command) |
| assertion-failure | 0 | 1 | 0 | 1 | [stdout](logs/assertion-failure.stdout) · [stderr](logs/assertion-failure.stderr) · [command](logs/assertion-failure.command) |

The missing browser is deliberately expected to fail with ENOENT. The assertion-failure probe uses a Chromium wrapper whose executable path contains spaces, opens CDP successfully and then intentionally fails an assertion. Both returned exit 1 without a scenario PASS marker and without browser/profile leftovers. Logs include both streams. The commands are in the table. Reproduce from `vnext/` after building, using a fresh disposable `TMPDIR` and the selected Chromium binary. For the intentional failure probe, the space-containing wrapper file must be executable.

The native Windows branch of termination and Edge argument handling still need execution. This package changes neither the prior owner Windows application evidence nor the release gate. [Native PowerShell instructions](WINDOWS.md) · [Machine results](results.json) · [SHA-256 manifest](evidence.sha256)
