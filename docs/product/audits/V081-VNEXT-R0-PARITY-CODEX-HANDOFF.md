# NukMiris — R0 v0.8.1 → vNext parity audit: Codex handoff

**Status:** OWNER-AUTHORIZED AUDIT ONLY — NO IMPLEMENTATION, MERGE, PROFILE UPGRADE OR PROVIDER ACTION
**Prepared:** 2026-11-28
**Repository:** `vanasperena-ux/nukmiris`
**Feature Register:** `docs/product/NUKMIRIS_FEATURE_REGISTER.md`, **v1.14**, canonical audit section “R0 v0.8.1 parity audit — gated follow-up”; register blob `16b83feb2121e7cd885fa10ae316d8b923df9f6f`.
**Release Roadmap:** `docs/product/RELEASE_ROADMAP.md`, **v1.4**; roadmap blob `f1fa12633412c5550b1ac44125b289d747b969d2`.

## Owner's authorization and accepted gate

The owner has completed and accepted the R0 local synthetic NM-068/NM-069 functionality:
- Owner Windows functional walkthrough: **25/25 PASS** (including C1–C9 and subcases, plus separately tested abandoned rescheduling).
- Owner Windows `npm.cmd run test:rm1:runtime`: **2 PASS / 0 FAIL / 0 SKIP**, Node v24.21.0, PostgreSQL 17.11, `rm1Unknown=HELD_NO_RETRY`.
- Claude independent RM-1 verdict **GO**, [PR #28 review](https://github.com/vanasperena-ux/nukmiris/pull/28#issuecomment-6965331484), independent SQL/schema and static checks, not independent Node suite. Claude's non-blockers N1–N4 remain open for triage.
- [Owner acceptance evidence](https://github.com/vanasperena-ux/nukmiris/pull/28#issuecomment-7226629344). PR #28 **Draft/unmerged**, R0 **open**.

**Audit compare source pins (do not silently substitute branch heads):**
- Historical accepted release: Git tag `v0.8.1`, accepted release guide `docs/releases/v0.8.1.md`; accepted legacy `backend/` and tests at the tag. Release metadata source `fe8e9adc7d0a72fd65a26f589508e6e72788ed52`, historical tag publication discussed in release guide. Verify the actual tag ref/tree before analysis.
- Current **accepted local synthetic executable**: `6a25e295a7b05860d0cb8207c0b4c57731af74e7` (RM-1, NM-068/069), source tree `b36328203fb462bc59e76a0c20bf1e984c286e84`. Supporting docs/evidence-only PR head `cc144b52347c1e2a5687e12d43c099e5296197d0`, [Draft PR #28](https://github.com/vanasperena-ux/nukmiris/pull/28).
- Accepted underlying RC-1 `47f485b691c62dc8968ad2aec7cf6f05aaf7df93`, [Draft PR #27](https://github.com/vanasperena-ux/nukmiris/pull/27). SE-1 and RC-1 have separate owner acceptance and independent reviews.

## Objective

Perform a **source- and test-backed feature parity audit**, not a rewrite. Compare observable owner/customer functionality, rules, invariants, safety and recoverability of accepted v0.8.1 with accepted local synthetic vNext RM-1. Identify *only genuine* gaps in the approved **R0** scope, potential R3 live-provider deferrals and deliberately changed product behavior.

No code changes or schema/migrations in this task. No instruction to Codex or Claude to implement a finding until the owner approves a scoped correction list. Do not merge accepted Draft PRs. Do not imply that Linux tests are Windows evidence or that a synthetic adapter proves a live Meta/Calendar behavior.

## Sources to inspect directly

1. `docs/product/NUKMIRIS_FEATURE_REGISTER.md` v1.14; `docs/product/RELEASE_ROADMAP.md` v1.4; respect R0 → R1 → R2 → R3 transitions.
2. Tag `v0.8.1`: `backend/BASELINE.md`, `backend/README.md`, `backend/INTENT_RECOGNITION.md`, `backend/DYNAMIC_AVAILABILITY.md`, `backend/BOOKING_UX.md`, `backend/UX_CHECKPOINT.md`, `backend/REMINDERS.md`, `backend/REMINDER_TEMPLATES.md`, `backend/KNOWN_LIMITATIONS.md`, `backend/META_COMPLIANCE_REPORT.md`, `docs/releases/v0.8.1.md`, relevant `backend/lib/`, webhook, tests and reliable-delivery/recovery/backup sources.
3. vNext `6a25e29`: `vnext/src`, `vnext/local`, PostgreSQL migrations and test suites, `docs/product/rm1/REQUIREMENTS.md`, `docs/product/rm1/CX-MATRIX.md`, `docs/product/rm1/IMPLEMENTATION-STATUS.md`, `vnext/evidence/rm1/README.md`, and accepted SE-1/RC-1 decision records.
4. Published owner acceptance and independent review comments for PR #25, #27, #28. Independent reviewer verdicts, developer test logs and owner manual results are **different evidence kinds**.

## Mandatory audit inventory

For each topic, list v0.8.1 exact behavior/constraints, vNext code/test proof and present outcome:

1. **Natural Spanish intent recognition:** all accepted booking/reschedule/cancel variants, accents/case/negation, ambiguous combined commands, context-sensitive “no podré asistir”, menu/human active-state precedence, persisted clarifying buttons and expiry. **Do not** expand to LLM or unconstrained natural language.
2. **Dynamic availability:** initial 30-calendar-day discovery, incremental 15-day extension, three earliest eligible dates, 365-day max horizon, 2+2 available-time progression, `Más opciones` / date-list and typed-date routes, localized business timezone including DST, 15-second query timeout and fail-closed search, selection revalidation, specific-date availability and rescheduling; reconcile deliberate vNext service/employee scheduling and buffer differences. Check existing NM-029/031/032/036/037 and Claude's previously noted `Más opciones` offset UX issue.
3. **Customer registration and identity reuse:** first-booking name capture, known customer booking without renaming, business-scoped identity/phone/name handling across booking, move/cancel, reminders and actual process restart; correct failure behavior and customer/business isolation.
4. **Conversation/UI parity:** the exact accepted menu and upcoming-appointments overview, human entry/silence and exit, immediate booking/management with exact selection, Spanish date labels and error copy, stale/expired options and safe recovery. Differentiate superseded legacy behavior from later owner-approved vNext rules (e.g., always choose exact appointment for management; same-customer overlap prevention).
5. **Durable messaging/security/recovery:** authenticated inbound business routing and identity source, deduplication/order, sealed outbound and accepted vs delivered vs UNKNOWN state, no false confirmation, no blind retry, durable replay/expiry, lost response, out-of-order actions, protected holds, cancellation/move proof and restart recovery. Compare semantics without requiring a legacy SQLite implementation in PostgreSQL. Identify any local-synthetic vs live-provider-only evidence gaps.
6. **Backups and isolated restore:** accepted backup/verified snapshot and separate restore destination, recovery of scheduling/reminder/permission/history/custody, no duplicate send and no change to real providers, destructive restore/upgrade limitations, native Windows executable evidence. Distinguish R0 local backup parity from R3 cloud operational DR.
7. **Reminders/attendance:** verify NM-069 covers all approved four intervals (168/24/conditional delivered-and-unanswered 22/2 h), message/button text, explicit permission, `da mi permiso`, nonresponse does not cancel, confirmed change invalidation, 15-minute expiry, receipt correlation and R0 synthetic status. Do **not** reopen NM-069 without a concrete discrepancy. Production Meta WABA/template/opt-in validation remains R3; first-contact consent wording remains undecided.
8. **Other accepted v0.8.1 behaviors:** inspect tag release and test inventory for uncatalogued features, including read-only availability mode, support-only modes, appointment event detail semantics and technical safety behavior; check existing feature IDs and intentional releases before alleging an omission.
9. **Current Claude nonblocking notes:** RM-1 N1 generic text confirmation ambiguity after superseded history; N2 shared synthetic clock; N3 possible cross-lock-order deadlock; N4 first `da mi permiso` event labeled reauthorization. Also RC-1 `Más opciones` pagination shift and missing service detail in refreshed lists. Classify each as current R0 blocker, possible bounded R0 cleanup, intentionally test-only or future release; do not silently fix.

## Method and evidence standard

- For each requirement, cite **exact repository path, function/line or test case** on **both** pinned source revisions. Distinguish code evidence, tests run by Codex, independent SQL/static review, and owner-observed Windows behavior. If tests are not run in this audit, say so.
- Classify `VERIFIED`, `PARTIAL`, `MISSING`, or `INTENTIONALLY DEFERRED`; for partial/missing give precise reproduction/negative-test plan, user impact and whether safety-critical.
- Separate **R0 local synthetic parity** from **R1/R2 future features** and **R3 real-provider integration**. A feature is not missing simply because vNext has a different internal architecture; equal or stronger behavior counts. Do not resurrect older UX superseded by later approved requirements.
- Do not repeat already accepted checks without a reason. Avoid inventing new NM IDs; if a genuine requirement is uncatalogued, propose an entry and acceptance criteria, with owner approval pending.
- Identify all conflicts between current register status (e.g., `OPEN`) and proven accepted executable behavior, but propose a documentation correction rather than silently editing the register.
- Do not edit requirements, roadmap, code, migrations, test profile, or source PR during this audit. Do not use real credentials or customer data; do not access Meta/Calendar/GCP.

## Deliverables — audit only

Publish a **documentation-only GitHub Draft PR or a review branch** with:
1. `docs/product/audits/V081-VNEXT-R0-PARITY-REPORT.md`: executive summary and traceability matrix (**legacy reference/behavior**, **vNext reference/behavior**, **evidence type**, **status**, **safety/user impact**, **R0 correction or later release**, **owner decision required**).
2. `docs/product/audits/V081-VNEXT-R0-GAPS.md`: ranked **must-fix before R0 closure**, **optional bounded follow-up**, **deferred by roadmap**, **already covered**, each with focused acceptance test and approximate effort/risk. Keep proposals narrow.
3. `docs/product/audits/V081-VNEXT-R0-EVIDENCE.md`: source SHAs, toolchain, any tests personally run (vs inherited), links to accepted evidence and outstanding uncertainty.
4. A **concise owner-facing summary** (not more than ~1 page) and a separate proposed implementation order **for later approval**.

Do not mark `R0 ACCEPTED`. Stop for owner review of the gap list. **No implementation is authorized by this handoff.**

## Stop conditions

If source pin mismatch, unrecoverable legacy reference, source integrity mismatch, or ambiguity that could affect a safety/release claim: document the uncertainty and stop that claim rather than filling it with assumptions.

Keep PR #27 and PR #28 **Draft/unmerged**; do not change previously accepted executable source or any protected local profile, including Ana's held case. No automatic merges, cloud, real Meta/Google API calls or live WhatsApp messaging.