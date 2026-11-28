# Frozen G1/G2 candidate validation

Repository `vanasperena-ux/nukmiris`, branch `product/r0-g1-g2-intent-date-navigation`, detached source `58852041ed3b9b88350bd0a9cf126b03751244ab`. Source tree `8bf1bf01295474588c0eb849462daabd39a35f7c`. Parent `6a25e295a7b05860d0cb8207c0b4c57731af74e7` is the accepted local synthetic RM-1 executable. The working tree is clean. [G1/G2 requirements](https://github.com/vanasperena-ux/nukmiris/blob/67ad7b2108e0905f136a39bcd6ec1689457094c4/docs/product/audits/V081-VNEXT-R0-GAPS.md)

| Suite | Total | Pass | Fail | Skip |
| --- | ---: | ---: | ---: | ---: |
| Core | 991 | 990 | 1 | 0 |
| Portable TCP runtime | 56 | 54 | 0 | 2 |
| Focused R0 runtime (subset) | 3 | 3 | 0 | 0 |
| Focused R0 browser | 1 | 0 | 1 | 0 |
| Final, RC-1, Services, RM-1, L2 smoke and capacity browsers | 6 | 6 | 0 | 0 |

Installation passed with a workspace npm cache. Typecheck, scope and whitespace passed. The full core included fault and concurrency cases, 116 accepted intent-corpus cases, 68 rejected conversational-name examples, 21 accepted name cases and two additional valid names containing intent words. The portable runtime skipped native Windows ACL and native Windows fsync. It exercised Linux TCP/UTC with disposable PostgreSQL 17.11 fixtures and synthetic providers.

The failing G2 core case compares raw snapshot revision `'3'` with numeric `3`. The unchanged focused case repeated the mismatch. A separate diagnostic against the frozen code observed idle MENU, NAME_REQUIRED preserved, SERVICES preserved, quiet human mode with revisions `'2'` to `'3'`, one additional support-queue entry, no new chat reply, menu exit and zero operations. Normalize both revisions consistently in the test and assert the behavioral invariants.

The focused browser passed all pre-switch assertions and failed twice at line 38, where one calendar row was visible after the business heading changed to Bernard. Chat `change()` updates the heading before awaiting the new state; the previous calendar and chat are only replaced by the new render. The switch implementation is byte-identical to the accepted parent. With a controlled 700 ms delay before the new snapshot, Chromium observed the old calendar row and conversation under the new heading. Both cleared after render, and the authenticated new session returned zero calendar entries and inputs. Clear/hide the previous tenant view at switch start, keep the loading state until the current session's data is rendered, and retain the transient isolation assertion.

The candidate is blocked at the Draft PR and formal Claude handoff gate. Native Windows owner acceptance remains pending after the independent review step. G3 and R0 release closure are separate decisions. Raw logs are under `../logs/`. See `environment.json`, `source-integrity.json`, browser and core diagnostic logs, and `CODEX-ENVIRONMENT.md`.
