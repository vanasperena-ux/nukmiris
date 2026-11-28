# NukMiris — R0 G1/G2 parity corrections: Codex implementation handoff

**Owner-authorized: 2026-11-28. STATUS: implementation authorized for G1 and G2 only.**
**Repository:** `vanasperena-ux/nukmiris`
**Accepted executable base:** `6a25e295a7b05860d0cb8207c0b4c57731af74e7` — RM-1 (NM-068/NM-069), tree `b36328203fb462bc59e76a0c20bf1e984c286e84`.
**RM-1 publication supplement:** `cc144b52347c1e2a5687e12d43c099e5296197d0`, [Draft PR #28](https://github.com/vanasperena-ux/nukmiris/pull/28) — docs/evidence only. PRs #25, #27, #28 stay Draft/unmerged; do not silently rebase onto `main` as though it contained RM-1.
**Audit:** [Draft PR #29](https://github.com/vanasperena-ux/nukmiris/pull/29), docs-only commit `67ad7b2108e0905f136a39bcd6ec1689457094c4`: `docs/product/audits/V081-VNEXT-R0-PARITY-REPORT.md`, `V081-VNEXT-R0-GAPS.md`, `V081-VNEXT-R0-EVIDENCE.md`.
**Governing requirements:** `docs/product/NUKMIRIS_FEATURE_REGISTER.md` **v1.15**, `docs/product/RELEASE_ROADMAP.md` **v1.5**. Explicit owner decision: G1/G2 build now; G3 unattended local backup scheduling is an **accepted R0 parity exception**, tracked as NM-070 for **future R3**, not to implement here.

## Objective and strict scope

Restore two source-confirmed missing customer-facing behaviors from the **accepted v0.8.1 tag** in the currently accepted local synthetic vNext. Create a **new scoped Draft PR** stacked on the accepted RM-1 executable. Run targeted and full appropriate automated checks, publish raw evidence, arrange independent Claude review and deliver a fresh-profile Windows functional walkthrough. Stop for owner approval — no automatic merging, deployment, provider activation or R0 closure.

Do not change application behavior outside the G1/G2 surfaces. Avoid rebuilding SE-1/RC-1/RM-1 architecture. This authorization expressly **excludes** G3 backup automation and optional O1–O6 findings, including pagination, generic attendance relaxation, clock scope, lock-order changes and unrelated copy cleanup. If a genuine blocker would require altering one of those, stop and report the proposed precise change for owner approval.

## G1 — Accepted bounded Spanish natural intent and clarification

Legacy source of truth: tag `v0.8.1`, `backend/lib/intent-recognition.js`, `backend/lib/intent-menu.js`, `backend/INTENT_RECOGNITION.md`, `backend/whatsapp-webhook.js` and legacy intent/management/recovery tests. The audit gives pinned line links and exact examples.

Implement:
1. Port/adapt **deterministic, bounded, rule-based** recognition of legacy BOOK/MOVE/CANCEL phrases into a pure, testable module compatible with vNext. Include accents, case, punctuation, space/whole-word matching, common verbs for cita/turno/hora, explicit contrast and conservative negation; no AI/LLM/external parser.
2. Recognize natural requests **only** at permitted idle/menu/completed-result/clarification boundaries. Priorities: HUMAN captures ordinary text until `menu`; established menu/hola/exact commands and active NAME_REQUIRED, date/slot/source picker, reminder-response and pending/UNKNOWN recovery retain their approved meaning. Do not hijack a customer name or an ongoing booking. Preserve business/customer isolation.
3. For ambiguous combined requests, publish only *relevant* clarification actions (e.g. `Quiero cancelar mi cita y hacer otra` prompts which to do first). Clarification must use **vNext's durable, business/customer-bound, opaque displayed action IDs, revision/expiry and replay protections**. A clarifier chooses a workflow, never a specific appointment, customer or mutation. No extra booking confirmation.
4. For context-sensitive nonattendance (`No podré asistir`, `Ya no puedo ir`, `No puedo mañana`), look up the sender's **business-scoped owned upcoming** appointments and ask to reschedule/cancel when appropriate. If none, do not assume cancellation. If lookup fails/UNKNOWN/protected, fail closed with safe assistance; no false “you have none.” Never infer or select the Thursday/time embedded in prose.
5. Existing exact RC-1 management rule **always requires explicit appointment selection**, even if only one upcoming; a replacement slot directly commits the move, selecting cancellation target directly cancels; original employee and frozen service, no customer overlap and custody protection stay unchanged. Retain accepted NM-068 Spanish copy for existing scenarios. New clarification messages should reuse accepted legacy text where applicable; identify any genuinely new customer-facing wording and ask owner before release if not covered.
6. Do not silently implement unknown-text escalation NM-044, broad welcome/onboarding NM-014, preferred employee NM-049 or arbitrary intents.

Required G1 acceptance cases:
- Full accepted v0.8.1 phrase corpus: BOOK `Hola, quiero una cita`, `Me puedes agendar?`, `Quiero sacar turno`, etc.; MOVE `Necesito cambiar mi cita`; CANCEL `Cancélame la cita por favor`.
- Ambiguous `Quiero cancelar mi cita y hacer otra`, relevant options only; no implicit calendar write.
- Negated `No quiero cancelar mi cita`, information query about cancellations, `no cancelar, sino reagendar`; no substring false positives; accented Unicode/case/spacing variations.
- `No podré asistir` and `No puedo mañana, mejor el jueves` with zero, one, multiple, protected, foreign-tenant, cancelled and past appointments; on failing lookup, never infer absence or mutate.
- Human mode/menu exit, exact command priority, name capture including names containing command words, service/date/slot selection, original reminder buttons/attendance, expired/old forged clarification IDs, duplicate/restart/race and UNKNOWN custody.
- Preserve original-employee move, no extra confirmation and newly accepted same-customer overlap rules.

## G2 — Typed active-flow date navigation

Legacy source: tag `v0.8.1` `backend/lib/availability-menu.js`, recognized `otra fecha` and `elegir fecha` before parsing a date. Current source `vnext/src/application/interactive-booking.ts` routes text directly to date parser while date picker exists in `availability-oracle.ts`.

Implement:
1. In active booking and active exact-target reschedule *date/time browsing only*, typing `otra fecha` or `elegir fecha` (supported case/spacing variations) must open the existing date selection via its **current secured action/binding**.
2. Reuse current availability/oracle, pagination, time-zone, service and employee qualification and slot validation. Do not build a second availability engine or supply stale choices.
3. No action from idle, human-support, NAME_REQUIRED, attendance, pending/UNKNOWN or other unrelated states. No mutation until explicit allowed slot selection. Preserve original appointment on abandoned move, exact customer scope, action expiry, restart and replay behavior.
4. Preserve all 13 exact NM-068 strings, button/list limits and date parser bounds.

Required G2 cases: typed shortcuts during booking and MOVE, 0/1/many available dates, `Más opciones`/date pages, case/whitespace, typed real date, invalid/past/horizon, old/replayed action, human/idle/name/reminder precedence and no calendar mutation before slot commit.

## Safeguards, evidence and acceptance

- Source pin and provenance: do not pretend `main` includes accepted RM-1 or that legacy v0.8.1 provider execution is proof of new real-provider readiness. Preserve existing PostgreSQL authorization, sealed input/output, custody, customer/service/employee scoped protections, appointment/move/cancel IDs, known UNKNOWN, timeout and reminders; no protected profile migration.
- Keep legacy copy that is superseded by NM-068/RC-1 **superseded**; do not reintroduce old confirmations, one-appointment shortcut or unsupported syntax.
- Run relevant core/fault/concurrency suites, all impacted existing SE-1/RC-1/RM-1 regressions, Windows-specific runtime where feasible in Codex environment, typecheck/scope/source checks and browser checks. Distinguish tests personally run vs inherited. Report full counts, failures/skips and source SHA/tree; retain raw logs and negative tests.
- Deliver fresh isolated native Windows checkout and browser walkthrough; profile basename must begin `nukmiris-vnext-` and never touch the owner's existing RM-1/RC-1 or protected Ana profile.
- Independent Claude handoff should focus on recognizer boundary/precedence, owned-appointment context, durable clarification authorization/replay and active-flow date navigation; no full architectural re-review without concrete regression.
- Preserve PRs #25/#27/#28 Draft/unmerged. New work in a **separate Draft PR**, not direct edits to old accepted implementation. Do not provision Google Cloud, send live Meta WhatsApp, call real Google Calendar, change customer data, run migration on existing owner profile, or alter backup scheduling/retention.
- Publish an owner-facing summary and a traceability table for G1 and G2; include explicit deferred NM-070 and open notes. **Stop after review handoff and owner test instructions.** No R0 release closure or R1 implementation without explicit approval.

## After G1/G2 owner and Claude acceptance

Return to the R0 release gate and separately reconcile NM-024/NM-025 status, local search timeout disposition, remaining R0 evidence and explicit owner R0 sign-off. The G3 manual-backup exception is already approved; NM-070 belongs to R3 and is not an R0 blocker.