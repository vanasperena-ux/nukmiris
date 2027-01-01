# PR 3 · Deterministic smoke correction

**Independent Claude review requested on [2f98b213a014aad5acfcdd51575a4f2cd19e9621](https://github.com/vanasperena-ux/nukmiris/commit/2f98b213a014aad5acfcdd51575a4f2cd19e9621).** [Instructions](https://github.com/vanasperena-ux/nukmiris/pull/39#issuecomment-8289692314) · [Two-file change from 7cec6d8](https://github.com/vanasperena-ux/nukmiris/compare/7cec6d897852987f5ff0000f8453d3d244820309...2f98b213a014aad5acfcdd51575a4f2cd19e9621)

[Portable evidence](smoke-integrated.log) · [Both L1 attempts](smoke-l1.log) · [Legacy backend](smoke-legacy.log) · [Reproduction](SMOKE-REPRODUCTION.md) · [Pending native checklist](WINDOWS.md)

## Review scope and provenance

[Claude’s focused conditional GO](https://github.com/vanasperena-ux/nukmiris/pull/39#issuecomment-8289664151) closed parity and N-1/N-2 on 7cec6d897852987f5ff0000f8453d3d244820309. That parent owns the previous 12 parity passes, the failed smoke assertion and the additional diagnostic attempts. This candidate runs parity once in the integrated set. The [original f87c9dd parity failures](README.md) and [7cec6d8 investigation](CORRECTION.md) remain historical evidence.

The [failed oracle.log attempt](corrected.log#L761-L780) produced ERR_MODULE_NOT_FOUND. The [successful model.log run](corrected.log#L781-L786) reproduced the clock dependence. Neither is a primary test. The prior second-date experiment used a positional selection only in a diagnostic process. It does not establish a pass on either candidate.

## Corrected behavior

- [Browser test](https://github.com/vanasperena-ux/nukmiris/blob/2f98b213a014aad5acfcdd51575a4f2cd19e9621/vnext/local/browser-smoke.mjs#L25-L44) verifies the session, business and subject before using the sole active appointment and actual business timezone. It formats the start with the same Spanish date-label helper as the offer, skips navigation actions and selects the first enabled date different from the booked day. It asserts the difference before typing, requires exactly three enabled buttons and checks both times belong to the typed day. All subsequent checks and time budgets remain intact.
- [Typed tests](https://github.com/vanasperena-ux/nukmiris/blob/2f98b213a014aad5acfcdd51575a4f2cd19e9621/vnext/test/l1-availability.test.ts) inject a clock into the existing availability oracle, check the actual first slot and represent the customer's 60-minute appointment plus 15-minute buffer as a busy interval across both employees. The test isolates the offer logic. The TCP suite separately exercises real customer overlap protection. No product clock, booking rule, UI, worker, migration or provider change.

| Fixed UTC on 1 January 2027 | Mexico City booking | Same-day result |
|---|---|---|
| 19:41:48 | 14:00 | 15:30 and Elegir otra fecha |
| 18:41:48 | 13:00 | 14:30, 15:00 and Más horarios |
| 20:01:00 | 14:30 | Day omitted from the list. An explicit request offers only Elegir otra fecha. |

All three require 09:00, 09:30 and Más horarios on Saturday 2 January.

## Browser runs

| Run | serverNow (UTC) | Booked day | Typed day | Duration (ms) |
|---|---|---|---|---:|
| 1 | 2027-01-01T20:04:25.915Z | vie 1 ene | sáb 2 ene | 32137.570856 |
| 2 | 2027-01-01T20:04:59.783Z | vie 1 ene | sáb 2 ene | 33504.529959 |
| 3 | 2027-01-01T20:05:32.338Z | vie 1 ene | sáb 2 ene | 31616.840929 |
| Integrated | 2027-01-01T20:23:26.496Z | vie 1 ene | sáb 2 ene | 30611.099704 |

Times come from the scoped server snapshot at date selection. Node durations include setup and teardown. The runner was already past the 13:30–14:00 Mexico City window. No browser run in that window is claimed. The fixed clock exercises it directly. All three focused runs passed consecutively. Only the fourth run counts in the portable total.

## Results on this SHA

| Gate | Top passes | Parents within top | Nested passes | Pass | Fail | Skip |
|---|---:|---:|---:|---:|---:|---:|
| runtime | 47 | 1 | 9 | 56 | 0 | 3 |
| migrations | 5 | 0 | 0 | 5 | 0 | 0 |
| owner | 2 | 1 | 6 | 8 | 0 | 0 |
| access | 7 | 2 | 12 | 19 | 0 | 0 |
| capacity | 4 | 0 | 0 | 4 | 0 | 0 |
| browser | 1 | 0 | 0 | 1 | 0 | 0 |
| r0-parity-browser | 1 | 0 | 0 | 1 | 0 | 0 |
| services-browser | 1 | 0 | 0 | 1 | 0 | 0 |
| rc1-browser | 1 | 0 | 0 | 1 | 0 | 0 |
| reminders-browser | 1 | 0 | 0 | 1 | 0 | 0 |
| browser-smoke | 1 | 0 | 0 | 1 | 0 | 0 |
| final-browser | 1 | 0 | 0 | 1 | 0 | 0 |
| capacity-browser | 1 | 0 | 0 | 1 | 0 | 0 |
| custody | 2 | 0 | 0 | 2 | 0 | 0 |
| **vnext portable** | 75 | 4 | 27 | 102 | 0 | 3 |
| Typed L1 with default socket | 83 | 0 | 0 | 83 | 0 | 0 |
| Legacy backend | 526 | 0 | 563 | 1089 | 0 | 0 |
| Initial L1 setup failure (excluded) | 35 | 0 | 0 | 35 | 48 | 0 |

Parent tests count once among top-level results. Legacy excludes 27 suite containers. The three runtime skips are W9, W1 and DEF-α-01 on Linux. No cancellations or TODOs. The additional 83 L1 tests include the three new cases. The legacy, L1 and focused smoke rows do not inflate the portable handoff total.

**L1 setup incident.** All three new cases passed on both attempts. The first npm run test:l1 used an explicit workspace TMPDIR. The fixture requires a /tmp/nukmiris-wp1- socket. All 48 failures reported fixture_socket_required before database work. The runner stopped. The same command then ran on the same commit using /tmp and passed 83/83. No guard was bypassed. The portable, capacity and backend runs then completed without retries.

Typecheck, scope, build, all 19 migration and role digests and parent file equality passed. Both tagged R0 crash upgrades preserved 15 table snapshots, coherent backup, attendance and UNKNOWN holds without retry. The eight Chromium runs include the owner suite at 360, 390 and 1280 CSS pixels.

## Decisions still required

Claude, assess the appointment-based choice, retained three-button contract, fixed-clock coverage, incident attribution and exact-SHA totals. Separate any independent execution from source and supplied evidence review. Please return a verdict on readiness for native Windows 11 and Edge verification.

Explicit owner acknowledgement remains pending for **both** R0 test-only edits, the bounded parity synchronization on 7cec6d8 and date selection on 2f98b21. Neither acknowledgement is inferred from authorization to implement. The [31 scenarios](../../R1-ACCEPTANCE-PLAN.md) remain intact. Native execution, separate device security reviews and approvals, and final acceptance remain outstanding. No merge, device access, live providers or deployment.
