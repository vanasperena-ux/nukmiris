# R0 parity audit — evidence and reproduction record

**Audit date:** 2026-11-28 (America/Regina). **Mode:** source/test-backed read-only audit; publication adds only three Markdown documents. This is not another implementation or release acceptance.

## Immutable source and authority inventory

| Role | Exact reference | Integrity / interpretation |
|---|---|---|
| Owner audit handoff and current requirements | `54032f0fbba53ef8354b38c3e87dbe1f2c429a2a`; tree `0feb1e0a55e8eb4f558d491d4d393cfe539b85bf` | Handoff blob `d17e4bd951a8ec9c244d73930ecc8db35a8f1999`; full document read. Main pointed to this commit at inspection; do not replace compare pins with moving heads |
| Feature Register | v1.14, same commit; `docs/product/NUKMIRIS_FEATURE_REGISTER.md` | Blob `16b83feb2121e7cd885fa10ae316d8b923df9f6f`, matching the handoff. Full register, historical rows and owner decisions read |
| Release Roadmap | v1.4, same commit; `docs/product/RELEASE_ROADMAP.md` | Blob `f1fa12633412c5550b1ac44125b289d747b969d2`, matching the handoff. R0→R1→R2→R3 sequencing and all later-release allocations read |
| Legacy annotated tag | `refs/tags/v0.8.1` → tag object `04a2a16bd92c3c08d4d6debeb916c8cc08b310c2` | Tag targets commit `95decc812c228f25171ecfe647200447c83e2e45`; tag is unsigned, not a cryptographic owner signature |
| Legacy actual comparison commit | **`95decc812c228f25171ecfe647200447c83e2e45`** | Tree **`18451796a0d857ae116c6bf3e050e48902595b78`**. Parent `fe8e9adc7d0a72fd65a26f589508e6e72788ed52` is release metadata; do not use that parent as though it were the tag |
| Accepted RM-1 executable | **`6a25e295a7b05860d0cb8207c0b4c57731af74e7`** | Tree **`b36328203fb462bc59e76a0c20bf1e984c286e84`**; Git commit/tree read and matched handoff |
| RM-1 publication supplement | `cc144b52347c1e2a5687e12d43c099e5296197d0` | Docs/evidence-only successor. `docs/product/rm1/{REQUIREMENTS,CX-MATRIX,IMPLEMENTATION-STATUS}.md` and `vnext/evidence/rm1/README.md` are read here, because they do not exist at the executable pin. Historical pending statuses are superseded by later acceptance comments |
| RC-1 accepted ancestor | `47f485b691c62dc8968ad2aec7cf6f05aaf7df93`; evidence head `a33329e437a2fe5734b1da4afc6a447227777f31` | Exact overlap correction/owner acceptance/Claude review read separately from original `77ea22b…` evidence |
| SE-1 + N1 | Original `540fc4af57a29eba380c0f53df0bf3ad12093ad7`; corrected `95b122771b0958c0bc9bda07db1dab14f35aeb67` | Original functional acceptance is not relabeled as a corrected-source UI run; separate N1 Windows 2/2 and independent SQL review exist |

Direct source links:

- [Audit handoff](https://github.com/vanasperena-ux/nukmiris/blob/54032f0fbba53ef8354b38c3e87dbe1f2c429a2a/docs/product/audits/V081-VNEXT-R0-PARITY-CODEX-HANDOFF.md) · [Register v1.14](https://github.com/vanasperena-ux/nukmiris/blob/54032f0fbba53ef8354b38c3e87dbe1f2c429a2a/docs/product/NUKMIRIS_FEATURE_REGISTER.md) · [Roadmap v1.4](https://github.com/vanasperena-ux/nukmiris/blob/54032f0fbba53ef8354b38c3e87dbe1f2c429a2a/docs/product/RELEASE_ROADMAP.md).
- [Tag ref API](https://api.github.com/repos/vanasperena-ux/nukmiris/git/ref/tags/v0.8.1) · [annotated tag object](https://api.github.com/repos/vanasperena-ux/nukmiris/git/tags/04a2a16bd92c3c08d4d6debeb916c8cc08b310c2) · [legacy commit](https://github.com/vanasperena-ux/nukmiris/commit/95decc812c228f25171ecfe647200447c83e2e45) · [RM-1 commit](https://github.com/vanasperena-ux/nukmiris/commit/6a25e295a7b05860d0cb8207c0b4c57731af74e7).
- [RM-1 requirements](https://github.com/vanasperena-ux/nukmiris/blob/cc144b52347c1e2a5687e12d43c099e5296197d0/docs/product/rm1/REQUIREMENTS.md) · [CX matrix](https://github.com/vanasperena-ux/nukmiris/blob/cc144b52347c1e2a5687e12d43c099e5296197d0/docs/product/rm1/CX-MATRIX.md) · [implementation addendum](https://github.com/vanasperena-ux/nukmiris/blob/cc144b52347c1e2a5687e12d43c099e5296197d0/docs/product/rm1/IMPLEMENTATION-STATUS.md) · [original evidence README](https://github.com/vanasperena-ux/nukmiris/blob/cc144b52347c1e2a5687e12d43c099e5296197d0/vnext/evidence/rm1/README.md).

## Source inspection performed for this audit

Read the complete handoff, register and roadmap first. Read the required tagged legacy guides directly: `backend/BASELINE.md`, `README.md`, `INTENT_RECOGNITION.md`, `DYNAMIC_AVAILABILITY.md`, `BOOKING_UX.md`, `UX_CHECKPOINT.md`, `REMINDERS.md`, `REMINDER_TEMPLATES.md`, `KNOWN_LIMITATIONS.md`, `META_COMPLIANCE_REPORT.md` and `docs/releases/v0.8.1.md`. Historical guide passages are not treated as current approvals when superseded.

Inspected tagged legacy `lib/intent-recognition.js`, `intent-menu.js`, `availability-search.js`, `availability-menu.js`, `google-calendar.js`, `booking.js`, `appointment-management.js`, `appointment-messages.js`, `reliable-delivery.js`, `database-backups.js`, `reminder-schedule.js`, `appointment-reminders.js`, `reminder-menu.js`, `reminder-permissions.js`, `meta-signature.js`, `business-config.js`, webhook routing/startup and reconciliation scripts. Examined the matching intent, dynamic, booking/management HTTP, support, reliable-delivery, backup, reminder-compliance and real-subprocess recovery test sources.

Inspected accepted vNext source directly, including `application/interactive-booking.ts`, `availability-oracle.ts`, `appointment-management.ts`, `booking-composition.ts`, `local-reminders.ts`, `recover-expired.ts`, `admit-input.ts`, `prepare-operation.ts`, `dispatch-once.ts`; domain classification/name/date/summary/availability/WhatsApp presentation; PostgreSQL roles/unit-of-work and migrations 001/002/004–010/012/013; archive implementation; local worker, CLI, runtime, profile and coherent-backup sources. Tested behavior is traced to relevant L0b/L1/L2/SE-1/RC-1/RM-1 tests, including the legacy date-corpus adapter and actual TCP runtime test source.

Read accepted SE-1/N1/RC-1 decision/walkthrough records (`docs/greenfield/31`, `32`, `34`, `35`) and all published comments on PRs #25, #27 and #28, including the original reviews and follow-up closures. The [REPORT](V081-VNEXT-R0-PARITY-REPORT.md) supplies exact pinned path/function/line/test links on both sides; this inventory does not claim every repository file was read or re-executed.

## Checks personally performed now

| Check | Method | Result / limitation |
|---|---|---|
| Ref/source pin validation | Official GitHub read tools: tag ref → annotated tag → commit/tree; Git commits/trees for RM-1 and requirements | All requested identities matched; no silent branch-head substitution |
| Legacy executable preservation | Compare complete non-truncated recursive tree entries for all non-Markdown `backend/` blobs, in both directions | **78/78 identical** between tag, release-metadata parent and accepted RM-1; no added/removed non-Markdown backend path. This is Git blob identity, not rerunning legacy tests |
| RM-1 source manifest | Compare every `files[].path/gitBlob/bytes` in published `source-integrity.json` with exact accepted commit's Git tree | **146/146 matched**, zero missing paths/blob/size mismatches. **SHA-256 byte hashes were not independently recomputed in this audit**; Claude's prior 146/146 recomputation remains distinct evidence |
| Bounded legacy recognizer probes | Evaluate the exact fetched dependency-free `backend/lib/intent-recognition.js` in the tools' JavaScript V8 runtime, using its exported `recognizeIntent`, ten messages × three context values | **30 direct evaluations** produced the expected routing/context results below. No Node test framework, SQL, webhook or vNext process was run by this probe; not a new application acceptance suite |
| Audit publication | Compare resulting Git tree against pinned documentation base, read each document back and compare exact content/blob identity | Required before publication is reported complete; final commit/readback outcome is recorded in the Draft PR conversation |

Recognizer probe observations (source-derived vNext comparison is separate):

| Message | Executed legacy result | Current vNext source path from idle |
|---|---|---|
| `Hola, quiero una cita`; `Me puedes agendar?`; `Quiero sacar turno` | BOOK, with or without appointment context | Ordinary main-menu fallback; not equal to an exact command |
| `Necesito cambiar mi cita` | RESCHEDULE | Main-menu fallback |
| `Cancélame la cita por favor` | CANCEL | Main-menu fallback |
| `Quiero cancelar mi cita y hacer otra` | AMBIGUOUS, CANCEL + BOOK | Main menu, no relevant-first-action clarification |
| `No quiero cancelar mi cita`; `Necesito información sobre cancelaciones` | UNKNOWN, no action | No operation inferred; main-menu fallback |
| `No podré asistir` | Without supplied context: requires appointment context; false: UNKNOWN; true: RESCHEDULE/CANCEL clarification | No owned-appointment-context recognition branch |
| `No puedo mañana, mejor el jueves` | Requires context; false: UNKNOWN; true: RESCHEDULE, no automatic date selection | No corresponding recognition branch |

**Application suites personally run in this audit: none.** No Node/PostgreSQL/Docker/browser toolchain was measured or used for new application runs. The selected managed execution environment was observed still starting while the source audit proceeded through connected GitHub tools; it was not restarted or reconfigured. No native Windows execution or owner-laptop access occurred. The handoff allows source/test-backed analysis with explicit attribution and asks not to repeat accepted checks without a reason. New runtime reproductions listed in GAPS are pending acceptance tests for an owner-authorized corrective increment, not claimed passes.

## Inherited execution and acceptance evidence — do not add counts together

| Evidence kind | Exact source / result | Primary record and limitation |
|---|---|---|
| Legacy developer Linux run | Release-metadata `fe8e9ad…`, **1,089 PASS**, 27 suites, 0 fail/cancel/skip; Linux x64, Node24.19.0; executable/test blobs match resolved tag | [Tagged release guide](https://github.com/vanasperena-ux/nukmiris/blob/95decc812c228f25171ecfe647200447c83e2e45/docs/releases/v0.8.1.md). Owner separately reported PC tests/ordinary checklist pass; no exact PC commit/log supplied then |
| RM-1 developer Linux run | `6a25e29…`: **813 core PASS** (includes 15 NM-068 +49 NM-069 and fault/concurrency files), **51 runtime PASS +2 native-Windows-only SKIP**; three actual browser checks PASS; typecheck/scope/whitespace PASS | [README/log links](https://github.com/vanasperena-ux/nukmiris/blob/cc144b52347c1e2a5687e12d43c099e5296197d0/vnext/evidence/rm1/README.md). Node24.19.0/npm11.9.0, PostgreSQL17.11, Docker28.4.0, Chromium154.0.8037.57. These are inherited, not this audit's executions; subsets overlap |
| RM-1 owner native Windows | **25/25 functional scenarios PASS**, additional abandoned-rescheduling PASS; **2/2 `test:rm1:runtime` PASS, 0 fail/skip**, Node24.21.0/PostgreSQL17.11, `rm1Unknown=HELD_NO_RETRY` | [Owner acceptance comment](https://github.com/vanasperena-ux/nukmiris/pull/28#issuecomment-7226629344), binds exact `6a25e295…`; fresh isolated synthetic profiles. Does not say all 813 tests ran on Windows |
| RM-1 Claude independent | **GO**, no blocking defects; 146/146 source hashes; focused migration/SQL/roles/copy/receipt/eligibility checks in two PostgreSQL16 scratch clusters and static review | [Full review](https://github.com/vanasperena-ux/nukmiris/pull/28#issuecomment-6965331484). **No independent Node suite run**. N1–N4 are explicitly retained and triaged in REPORT; not silently fixed |
| SE-1 original owner and Claude | Owner functional walkthrough PASS at `540fc4a…`; Claude GO with direct PostgreSQL16 role/serialization checks and static review | [Owner](https://github.com/vanasperena-ux/nukmiris/pull/25#issuecomment-6906738033), [review](https://github.com/vanasperena-ux/nukmiris/pull/25#issuecomment-6906440798). Node and owner executions distinct |
| SE-1 N1 correction closure | `95b1227…`; owner disposable Windows **2/2 runtime PASS**, Claude GO fresh/upgraded PostgreSQL16 SQL invariants | [Closure](https://github.com/vanasperena-ux/nukmiris/pull/25#issuecomment-6922286710), [review](https://github.com/vanasperena-ux/nukmiris/pull/25#issuecomment-6920796218). Not an upgrade of protected owner profile |
| RC-1 overlap correction closure | `47f485b…`; owner **5/5 functional PASS**, preceding original RC-1 flows accepted; developer Linux749 core/49 runtime plus2 native skips; Claude corrected-source GO/static comparison | [Closure](https://github.com/vanasperena-ux/nukmiris/pull/27#issuecomment-6932283285), [owner](https://github.com/vanasperena-ux/nukmiris/pull/27#issuecomment-6932123479), [review](https://github.com/vanasperena-ux/nukmiris/pull/27#issuecomment-6932195388). Native Windows automated stdout was not supplied; optional owner UNKNOWN case not explicitly PASS. Do not invent a 3/3 Windows run |

## Reproduction guidance for a later approved correction

These are read-only source verification instructions, not an instruction to update any existing profile. A reviewer can fetch immutable revisions into an isolated clone and inspect them without running the application:

```sh
git fetch origin tag v0.8.1
git fetch origin 54032f0fbba53ef8354b38c3e87dbe1f2c429a2a
git fetch origin 6a25e295a7b05860d0cb8207c0b4c57731af74e7
git fetch origin cc144b52347c1e2a5687e12d43c099e5296197d0
git rev-parse v0.8.1
git rev-parse 'v0.8.1^{commit}'
git rev-parse 'v0.8.1^{tree}'
git show 95decc812c228f25171ecfe647200447c83e2e45:backend/lib/intent-recognition.js
git show 6a25e295a7b05860d0cb8207c0b4c57731af74e7:vnext/src/application/interactive-booking.ts
git show 95decc812c228f25171ecfe647200447c83e2e45:backend/lib/database-backups.js
git show 6a25e295a7b05860d0cb8207c0b4c57731af74e7:vnext/local/coherent-backup.mjs
```

Expected tag object/peeled commit/tree are in the pin table. Never retag/reset an existing checkout to manufacture agreement. A mismatch stops that source claim.

Runtime reproduction plans for G1/G2/G3 and O1–O6 are in GAPS; **they have not been implemented as new repository tests**. Existing accepted test commands/logs remain linked above. Any later run needs a new disposable fixture, Node24 and PostgreSQL17.11, native Windows evidence attributed separately, and no provider credentials. A live-provider comparison, deployment experiment or protected-profile upgrade is not authorized.

## Outstanding uncertainty and scope exclusions

- G1/G2 omissions are source-confirmed; their precise vNext process-level counterexample outputs still need execution. No failing suite was hidden or rewritten: no new application suite was run.
- The 30/15/3/365 search is supported by source and inherited tests; the same 15-second-per-query latency behavior is not implemented. Default full-year latency on the owner's laptop has not been measured in this audit.
- RM-1 N3 lock inversion is a static risk, not a reproduced deadlock here. N1's historical-ambiguity guard also exists deliberately in legacy; no proof justifies dropping delayed-message safeguards.
- Manual coherent restore tests show SQL/archive/ledger/permission/reminder/history preservation and inertness; they do not show automatic backup cadence, production independent custody, external provider rollback, device-loss recovery or cloud DR.
- Current local subjects and shared fixture owner/clock are not production identity, per-business onboarding, legal consent collection or multi-worker authorization. No real Meta/WABA/template/receipt/Google Calendar behavior was exercised. Real-name confirmation, provider custody, archive history-extension/repair, physical cutoff and OPS01 restrictions remain open.
- Register status proposals are **not edits**: multiple R0 OPEN/NOT IMPLEMENTED lines conflict with later accepted bounded evidence; broader R1/R3 rows remain legitimately incomplete. Preserve original evidence/hashes/logs and use a dated addendum if the owner approves corrections.

## Publication and stop boundary

Documentation base: `54032f0fbba53ef8354b38c3e87dbe1f2c429a2a`. Publication must add only:

- `docs/product/audits/V081-VNEXT-R0-PARITY-REPORT.md`
- `docs/product/audits/V081-VNEXT-R0-GAPS.md`
- `docs/product/audits/V081-VNEXT-R0-EVIDENCE.md`

Verify the final commit has only that parent/base and these three added Markdown paths, then read back exact document content and check the PR remains Draft. The source pins above remain the implementation references; the audit publication SHA is documentation, not a newly tested executable. It is recorded in the PR handoff after publication verification.

PRs #27/#28 remain Draft/unmerged. No source, schema, test harness, requirements/roadmap, owner profile, Ana hold, credential, provider or cloud resource was changed. Stop for owner review and separate authorization of any correction. **R0 is not declared accepted.**
