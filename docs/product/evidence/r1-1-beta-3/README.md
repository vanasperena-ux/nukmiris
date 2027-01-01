# R1.1-β PR 3 · Integrated review gate

**Current review.** [Corrected candidate 7cec6d8, retest and review request](CORRECTION.md) · [Pending Windows and Edge checklist](WINDOWS.md). The matrix below retains the same 31 scenarios. AT-28 remains partial. The parity retest passed, but the separate browser-smoke timeout blocks native verification pending review.

## Original submission on f87c9dd

**Historical request.** Review [draft #39](https://github.com/vanasperena-ux/nukmiris/pull/39) at [f87c9dd20a7e1b82b0e9ed1e4ca999b1be2059c1](https://github.com/vanasperena-ux/nukmiris/commit/f87c9dd20a7e1b82b0e9ed1e4ca999b1be2059c1). Return GO, CONDITIONAL GO or NO GO for this presentation increment and readiness for native verification. Distinguish independent reproduction from source and supplied log review. Give severity, file and line, smallest fix and retest for any findings.

| Reference | Evidence |
|---|---|
| Reviewed parent | [9f90914d9c6166e8157c427a7e7f43ecf802d2cd](https://github.com/vanasperena-ux/nukmiris/commit/9f90914d9c6166e8157c427a7e7f43ecf802d2cd) on #38. [Claude GO](https://github.com/vanasperena-ux/nukmiris/pull/38#issuecomment-8287477405) closed β2-01 and β2-02. The [five correction tests](../r1-1-beta-2/corrections.log) belong to that parent. |
| Authorized scope | [Instruction](https://github.com/vanasperena-ux/nukmiris/pull/38#issuecomment-8287493853) · [Four-file delta](https://github.com/vanasperena-ux/nukmiris/compare/9f90914d9c6166e8157c427a7e7f43ecf802d2cd...f87c9dd20a7e1b82b0e9ed1e4ca999b1be2059c1) · [Planning and R1.2 follow-ups](../../R1-PLANNING-HANDOFF.md) |
| Gates | [Windows 11 and Edge walkthrough](WINDOWS.md) pending. [Phone transport](../../R1-1-MOBILE-TRANSPORT.md) requires independent security review and explicit authorization for each device. No final acceptance or merge. |

## Portable execution

**101 passed, 1 failed, 3 native-only skips** in vnext including the two tagged upgrades. Separately **1,089 passed** in the legacy backend. Zero cancellations or TODOs. The first browser parity invocation exited 1. The remaining suites ran separately after cleanup. This record uses the candidate above, with no credit from prior reviews or development trials.

[Command record and test names](results.log) · [Backend test names](legacy.log) · [Reproduction, preflight and integrity checks](REPRODUCTION.md)

| Run | Top level passed | Of which parents | Nested passed | Total passed | Failed | Skipped |
|---|---:|---:|---:|---:|---:|---:|
| runtime | 47 | 1 | 9 | 56 | 0 | 3 |
| migrations | 5 | 0 | 0 | 5 | 0 | 0 |
| owner | 2 | 1 | 6 | 8 | 0 | 0 |
| access | 7 | 2 | 12 | 19 | 0 | 0 |
| capacity | 4 | 0 | 0 | 4 | 0 | 0 |
| browser | 1 | 0 | 0 | 1 | 0 | 0 |
| r0-parity-browser | 0 | 0 | 0 | 0 | 1 | 0 |
| services-browser | 1 | 0 | 0 | 1 | 0 | 0 |
| rc1-browser | 1 | 0 | 0 | 1 | 0 | 0 |
| reminders-browser | 1 | 0 | 0 | 1 | 0 | 0 |
| browser-smoke | 1 | 0 | 0 | 1 | 0 | 0 |
| final-browser | 1 | 0 | 0 | 1 | 0 | 0 |
| capacity-browser | 1 | 0 | 0 | 1 | 0 | 0 |
| custody | 2 | 0 | 0 | 2 | 0 | 0 |
| **vnext including tagged upgrade** | 74 | 4 | 27 | 101 | 1 | 3 |
| First parity repeat (excluded) | 0 | 0 | 0 | 0 | 1 | 0 |
| Second parity repeat (excluded) | 1 | 0 | 0 | 1 | 0 | 0 |
| Separate legacy backend | 526 | 0 | 563 | 1089 | 0 | 0 |

### Open R0 browser observation

The first parity run reached [line 160](https://github.com/vanasperena-ux/nukmiris/blob/f87c9dd20a7e1b82b0e9ed1e4ca999b1be2059c1/vnext/local/r0-parity-browser.mjs#L141-L164) during a persona switch. It expected “Conectado” and read “Procesando tu mensaje…”. The test exited before subsequent assertions. **The first unmodified repeat failed identically. A second unmodified repeat after the parent comparison passed through the end.** [Separate diagnostics](diagnostics.log) also show one fresh parent pass and a passing instrumented candidate, after a failed observer launch. The observer only samples on failure and collected no state. Keep this gate open for independent disposition. No assertion, timeout, scheduling rule or customer behavior was changed.

The test and [customer UI](https://github.com/vanasperena-ux/nukmiris/blob/f87c9dd20a7e1b82b0e9ed1e4ca999b1be2059c1/vnext/local/web/app.js#L63-L77) match both the reviewed parent and the accepted R0 tag byte for byte. The test checks HTTP completion and enabled controls. [The fixture returns 202 before ticking the worker](https://github.com/vanasperena-ux/nukmiris/blob/f87c9dd20a7e1b82b0e9ed1e4ca999b1be2059c1/vnext/local/booking-worker.mjs#L70). The UI can enable those controls while a snapshot still has an input outside DONE. A timing race is plausible. This does not establish the cause or exclude a stuck input. Claude should check worker completion and view ownership separately before recommending any change to the test or product. No waiver requested.

Parents are included once in top-level passes. Nested passes are additional Node test results. The 27 legacy suite containers are excluded. Skips are listed separately. The runtime row covers the ten files in test:runtime. Capacity ran separately. The browser rows count test cases, not individual assertions or viewport sizes. The custody row starts from the accepted R0 tag and uses this candidate for upgrade and restart.

- Linux, Node 24, pinned PostgreSQL and headless Chromium. Scope, build, typecheck and the 19 migration and role digests passed. Setup and credential tests used disposable data.
- The crash and restart comparison checked 15 tables including attendance, consent and uncertain operations, a coherent backup and a 19-row ledger. Preserving UNKNOWN holds is required even after restart.
- The owner browser exercised 360, 390 and 1280 CSS pixels. See [Inicio](inicio.png), [Más](more.png) and [desktop](desktop.png). These are synthetic browser captures. Native Windows, Edge, installed mode and both physical phones remain unverified on this SHA.

## What changed and what to verify

All paths below are under vnext/local. Only the owner presentation and its browser test changed. No migration, application, domain, endpoint, credential, cookie, booking or provider change. All 19 existing manifest entries must match the reviewed parent.

| Allocation | Behavior and review |
|---|---|
| UX-010/011/021 | owner/index.html and owner/style.css reuse the N mark and favicon without a link. Check balanced header columns, wrapping and alignment. owner/app.js uses the en dash specified in the latest instruction. Verify **N – Iniciar sesión**, **N – Mi cuenta** when unbound, then the business name on entry, rename, switch and reload. Confirm no previous name after logout. |
| UX-012/015/016 | Visible Spanish labels are the accessible names. Outline icons are decorative, with focus indicators and current-page state. Verify keyboard traversal, zoom and narrow layouts. Inicio and Agenda stay separate. Más opens Configuración with Mi negocio, Servicios, Equipo, Accesos and Mi cuenta. Creation uses **+ Agregar**. |
| UX-001/002 | Explicit catalog actions use **Guardar**. Setup retains step-specific actions. Inspect progress, server success and error feedback for catalog, profile and consent. Confirm changing a field alone never saves, request IDs and retries remain intact and unsuccessful saves never announce success. |
| UX-006 | Owner logout is in Más → Mi cuenta. Employees and unbound users use same-named disclosures in their restricted screen. Both invoke the existing authenticated logout before clearing the document and replacing the location. Check revoked cookies, stale tabs, Back and role separation. |
| Browser | owner-browser.mjs checks title, centered layout, icon labeling, active destinations, explicit rename and persistence, save labels and feedback, setup resume, roles, invitation warning, both staff lists, link handling, sign-out and consent. Programmatic clicks and viewport metrics do not prove screen-reader, touch or installed-mode behavior. |

## R1 scenario coverage

The [31 approved scenarios](../../R1-ACCEPTANCE-PLAN.md) remain the acceptance contract. “Complete locally” applies to the exercised synthetic scenario only. No final R1 or β acceptance follows.

| R1-AT | Status | Current evidence and remaining boundary |
|---|---|---|
| 01 | Partial | Guided setup and resume, settings return and responsive layout. Installed mobile journey, import and merged destination remain. |
| 02 | Partial | Separate home summary, Agenda and assigned list. Selected-day reconciliation and full navigation remain R1.4. |
| 03 | Partial | Local credentials, synthetic Google, recovery, title and logout. Native Back, installed relaunch and global history checks pending. |
| 04 | Complete locally | Registration, scoped invitation and approval, denial, replay, reactivation and revocation. |
| 05 | Partial | Owner access and paged employee Próximas/Historial. Outcome writes deferred. |
| 06–08 | Partial | Preserved services, booked terms, split shifts and profile hours. New service refinements and scheduling enforcement remain. |
| 09–13 | Deferred | Conflict workflows, fixed-grid change, lead rules and assignment refinements remain allocated. |
| 14 | Partial | R0 capacity and stale-selection regression only. Repeat with the later assignment and grid rules. |
| 15–20 | Deferred | Later Agenda, manual appointment operations, outcome model and automation. |
| 21–22 | Partial | Existing attendance and UNKNOWN safety only. R1 suppression and override matrix remains. |
| 23–25 | Deferred | Customer directory and historical import remain separate. |
| 26–27 | Partial | Current local tenant, role, backup, migration and protected-state coverage. Future surfaces and native upgrade checks remain. |
| 28 | Partial | See the [parity retest](CORRECTION.md) for current results. Native Windows 11 and Edge still required. |
| 29 | Pending | Both actual phones, installed sessions and later end-to-end operations remain. |
| 30–31 | Partial | Existing consent and profile forms. Full provenance, shared scheduling enforcement and mobile verification remain. |

No autosave, external logo destination, new WhatsApp flow or scheduling policy was introduced. Keep β2-03 (new-card inheritance) and β2-04 (inactive-card envelope) in R1.2.
