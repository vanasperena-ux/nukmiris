# PR 3 · Focused correction and retest

**Historical evidence on 7cec6d8.** See the [subsequent test-only correction](SMOKE.md).

**Integrated gate blocked by an independent smoke-test timeout.** All 12 parity invocations passed. See the investigation below.

**[7cec6d897852987f5ff0000f8453d3d244820309](https://github.com/vanasperena-ux/nukmiris/commit/7cec6d897852987f5ff0000f8453d3d244820309) · Independent review pending.** [Claude’s source assessment](https://github.com/vanasperena-ux/nukmiris/pull/39#issuecomment-8288806408) gave the presentation GO and portable gate CONDITIONAL GO on f87c9dd. [Instructions](https://github.com/vanasperena-ux/nukmiris/pull/39#issuecomment-8288830851) · [Exact delta](https://github.com/vanasperena-ux/nukmiris/compare/f87c9dd20a7e1b82b0e9ed1e4ca999b1be2059c1...7cec6d897852987f5ff0000f8453d3d244820309).

[Corrected results](corrected.log) · [Legacy backend](corrected-legacy.log) · [Reproduction](RETEST.md) · [Windows 11 and Edge](WINDOWS.md) · [Historical failures and acceptance matrix](README.md)

## R0 test-only correction

The accepted R0 browser test changed. Owner acknowledgement remains requested before final acceptance. The [two waits](https://github.com/vanasperena-ux/nukmiris/blob/7cec6d897852987f5ff0000f8453d3d244820309/vnext/local/r0-parity-browser.mjs#L139-L180) replace immediate status assertions at former lines 125 and 160. Both require “Conectado” at the start of the status. The existing 200 × 50 ms poll budget is unchanged. The test retains the tenant and persona checks, retry identity, customer name, calendar and subsequent rapid-switch and recovery assertions.

HTTP 202 can precede worker completion. An enabled composer alone cannot prove all inputs reached DONE. This source-based explanation fits the old failures. It was not independently reproduced as a worker trace. On a timeout the test has already failed. A read-only diagnostic then allows up to one second for a scoped snapshot and reports input IDs and states without message payloads or tokens. It cannot convert failure to success. Neither the customer UI nor the booking worker changed.

## Presentation

- **N-1.** Mi negocio clears the message and its class at submission. Both invalid interval order and an empty schedule set the error class. Chromium verified both errors and a clean “Guardando…” on retry before checking rename success.
- **N-2.** A white inset distinguishes keyboard focus on dark active navigation and selected employee views. The outer outline remains visible against light surroundings. The static dark header has no focusable control. Its descendant focus rule uses white. [Chromium capture](focus.png) shows Shift+Tab from Agenda to active Inicio at 390 CSS pixels. Native contrast mode, zoom and installed Edge remain manual checks.

## Parity sequence

| Parity run | Node duration (ms) | Result |
|---|---:|---|
| 1 | 34787.376432 | Pass |
| 2 | 35949.089624 | Pass |
| 3 | 33950.98269 | Pass |
| 4 | 35939.847839 | Pass |
| 5 | 37291.408194 | Pass |
| 6 | 35376.604823 | Pass |
| 7 | 34013.371168 | Pass |
| 8 | 35721.649186 | Pass |
| 9 | 34664.292995 | Pass |
| 10 | 35179.769721 | Pass |
| CPU load | 38625.977154 | Pass |
| Integrated | 33127.779715 | Pass |

Each row measures the full test process including fixture setup and cleanup. The first ten ran consecutively. Run 11 added a CPU-only process pinned to logical CPU 0, with no extra listener, database or fixture. The last row belongs to the subsequent integrated run. No parity retry or timeout occurred.

## Integrated verification

| Integrated gate | Top passes | Parents within top | Nested passes | Pass | Fail | Skip |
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
| browser-smoke | 0 | 0 | 0 | 0 | 1 | 0 |
| final-browser | 1 | 0 | 0 | 1 | 0 | 0 |
| capacity-browser | 1 | 0 | 0 | 1 | 0 | 0 |
| custody | 2 | 0 | 0 | 2 | 0 | 0 |
| **vnext** | 74 | 4 | 27 | 101 | 1 | 3 |
| Legacy backend separately | 526 | 0 | 563 | 1089 | 0 | 0 |

The first eleven parity tests are excluded from these totals. Parent tests count once. Node excludes 27 legacy suite wrappers from passes. No cancellations or TODOs. The three skips are native Windows W9, W1 and DEF-α-01. Linux results do not close those checks. A development owner-browser check before publication also passed and is excluded.

Scope, typecheck, build and 19/19 integrity checks passed. All prior SQL files, roles and manifest match f87c9dd. The two tagged R0 upgrades compared 15 tables across coherent backup, migrations 014–018 and restart. Attendance persisted and UNKNOWN remained held without retry. Chromium exercised the owner surface at 360, 390 and 1280 CSS pixels.

## Open regression gate · L2 browser smoke

**The integrated suite stopped on a different timeout.** The original [browser-smoke.mjs line 24](https://github.com/vanasperena-ux/nukmiris/blob/7cec6d897852987f5ff0000f8453d3d244820309/vnext/local/browser-smoke.mjs#L20-L26) typed the first listed date and expected exactly three enabled buttons. It timed out showing “Conectado · solo datos sintéticos”. This file matches the accepted R0 tag. Later smoke assertions were not reached on the original run. The teardown removed the original fixture. After investigation, the remaining independent suites ran separately. No product or smoke-test edits, timeout changes or waivers.

A separate diagnostic fixture reproduced the timeout with the original selection, wait and assertion. A read-only scoped snapshot taken at failure showed synthetic-a / customer-synthetic-a, **seven DONE inputs, zero pending effects**, and revision 7 OFFER. The enabled DOM and server choices matched exactly, “vie 1 ene 15:30” and “Elegir otra fecha”. See smoke-probe.log in the [extracts](corrected.log) for IDs and states. This describes the reproduction only. No child startup failure occurred.

The fixture clock was 13:41 in Mexico City. The test books the earliest start, then requests another appointment for that same customer. The [profile](https://github.com/vanasperena-ux/nukmiris/blob/7cec6d897852987f5ff0000f8453d3d244820309/vnext/local/interactive-profile.mjs#L18-L20) uses a 30-minute grid, 60-minute service and 15-minute buffer with 17:00 close. At 14:00 the first reservation blocks that customer through 15:15 across both employees. Only 15:30 still fits. The [offer logic](https://github.com/vanasperena-ux/nukmiris/blob/7cec6d897852987f5ff0000f8453d3d244820309/vnext/src/application/availability-oracle.ts#L23-L27) shows up to two times and a navigation action. Waiting longer cannot supply another slot.

The read-only oracle comparison recreated two choices at the diagnostic clock, three one hour earlier and three on the next open date at both times. [oracle.log](corrected.log#L761-L780) failed with ERR_MODULE_NOT_FOUND before running the comparison. [model.log](corrected.log#L781-L786) contains the successful standalone reproduction using dist/src. Both are diagnostic only. The model uses one all-resource busy interval representing the customer's protected range. It supplements the browser reproduction.

**Proposed narrow follow-up for review.** Type the second offered date in this fresh fixture so a full day is available, keeping exactly three enabled choices and all subsequent checks. Add a deterministic single-slot assertion for the late-day case. Keep overlap, buffer and closing-time enforcement unchanged. A separate in-memory diagnostic changed only the typed selection to the second offered date. It passed through all later assertions in 45,684.763 ms. This is evidence for the proposal only. No such change was committed. The original failure stands.

## Request for Claude

Please assess the narrow date-selection proposal separately from the parity correction and decide whether the smoke gate needs a test-only change before native verification. Verify both waits, unchanged acceptance conditions and failure-only diagnostics, inspect the N-1 and N-2 assertions and reconcile the streak and integrated counts. State what was independently run and whether the gate is ready for native verification. Record any finding with evidence and the smallest retest. Owner acknowledgement, native verification, separate transport review and permission for each phone, and final acceptance remain outstanding. No merges or live providers.
