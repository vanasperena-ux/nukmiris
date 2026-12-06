# G1/G2 remediation evidence

Exact executable **`8ac4b88c2c93e50b69a5972536f8b0609f77e234`** (tree `5fbff27f37e9c09ae51f845899dc5a85e9464771`). The repository was clean before and after the acceptance commands. This evidence commit contains documentation and validation logs. The candidate is ready for independent Claude review and remains pending owner Windows acceptance.

[Before-remediation report, original failure logs and diagnostics](https://github.com/vanasperena-ux/nukmiris/tree/4e10448655cd55339edcd97c60a9680febb7b7ca/vnext/evidence/r0-g1-g2-frozen) · [Focused Claude handoff](CLAUDE-HANDOFF.md) · [Pending Windows checks](WINDOWS.md)

## Before and after

- **G2 revision test.** The original Node test and isolated rerun failed with `'3' !== 3`. The frozen diagnostic observed the correct revision increment and zero operations. The new assertion uses BigInt for both values and checks exactly +1. It also checks identical replies, one additional support entry, continued human ownership, idle/name/service guards and zero operations. [Focused passing core stdout](logs/focused-core.log)
- **Tenant switch.** The old focused Chromium suite failed twice because one previous-tenant row remained after the heading changed. A controlled delay exposed both the old chat and old calendar before the new snapshot rendered. The frozen diagnostic confirmed the new tenant’s authenticated snapshot itself was empty. The remediation clears tenant content immediately, blocks actions while loading or disconnected, and binds rendered state and asynchronous handlers to the current session instance. The original isolation assertion remains. Explicit response holds exercise both directions, persona changes, rapid switching, stale successes/errors, initial session and snapshot failures, recovery, zero transition requests, and the original request ID/payload/scope on retry. [Focused passing browser stdout](logs/focused-browser-final.log)

## Browser harness follow-up

Earlier remediation commit `2c17177217cd286a052e8f0c0626afa6e2120513` passed the focused G2 and tenant-switch cases. Two older Chromium scripts still needed fixture adjustments. The [date diagnostic](preflight/final-browser-diagnostic.log) recorded one time slot plus the date control on the partially booked current day. Final Corrections now uses a later date while retaining its three-choice and copy assertions. Both older scripts wait for the message control to become usable after clearing the previous persona. The [initial run logs](preflight/) are retained with their original candidate pin and exit statuses.

## Acceptance commands and counts

Executed from `vnext/` with a workspace npm cache. Commands were `npm ci --ignore-scripts`, `npm run typecheck`, `npm run check:scope`, `npm test`, `npm run test:runtime`, `npm run test:r0:runtime` and `npm run` for each browser suite below with `-- /usr/bin/chromium`. Browser scripts were `test:r0:browser`, `test:final-browser`, `test:rc1:browser`, `test:services:browser`, `test:rm1:browser`, `test:browser` and `test:capacity:browser`. Whitespace verification used `git diff 58852041ed3b9b88350bd0a9cf126b03751244ab HEAD --check`. Install, typecheck, scope and whitespace are command gates without test counts.

| Check | Total | Passed | Failed | Skipped | Log |
| --- | ---: | ---: | ---: | ---: | --- |
| install | — | — | — | — | [stdout](logs/install.log) |
| typecheck | — | — | — | — | [stdout](logs/typecheck.log) |
| scope | — | — | — | — | [stdout](logs/scope.log) |
| core | 991 | 991 | 0 | 0 | [stdout](logs/core.log) |
| runtime | 56 | 54 | 0 | 2 | [stdout](logs/runtime.log) |
| r0-runtime | 3 | 3 | 0 | 0 | [stdout](logs/r0-runtime.log) |
| r0-browser | 1 | 1 | 0 | 0 | [stdout](logs/r0-browser.log) |
| final-browser | 1 | 1 | 0 | 0 | [stdout](logs/final-browser.log) |
| rc1-browser | 1 | 1 | 0 | 0 | [stdout](logs/rc1-browser.log) |
| services-browser | 1 | 1 | 0 | 0 | [stdout](logs/services-browser.log) |
| rm1-browser | 1 | 1 | 0 | 0 | [stdout](logs/rm1-browser.log) |
| l2-browser | 1 | 1 | 0 | 0 | [stdout](logs/l2-browser.log) |
| capacity-browser | 1 | 1 | 0 | 0 | [stdout](logs/capacity-browser.log) |
| whitespace | — | — | — | — | [stdout](logs/whitespace.log) |

Focused runtime overlaps full portable runtime. Node v24.22.3, npm 11.19.1, Docker 29.9.2 / 29.9.2, PostgreSQL 17.11 (Debian 17.11-1.pgdg12+2), UTC and Chromium 156.0.8078.79 built on Debian GNU/Linux 13 (trixie). PostgreSQL came from the repository-pinned image. The core includes full fault/concurrency and accepted name-validation cases. TCP coverage uses disposable profiles and synthetic providers. The only skips are the native Windows ACL and read-only fsync checks. Both require owner Windows execution before acceptance.

[Machine results](results.json) · [Environment](environment.json) · [Source integrity](source-integrity.json) · [SHA-256 manifest](evidence.sha256)
