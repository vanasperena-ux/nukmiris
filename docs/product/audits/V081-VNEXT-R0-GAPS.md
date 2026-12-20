# R0 parity gaps and proposed correction order

**Audit only · 2026-11-28 · no implementation authorized.** Compare pins, matrix, exact source links and evidence kinds: [REPORT](V081-VNEXT-R0-PARITY-REPORT.md) / [EVIDENCE](V081-VNEXT-R0-EVIDENCE.md). G/O labels below are audit finding labels, not new NM IDs. Effort ranges are engineering estimates including focused tests, not delivery commitments.

## Must address before recommending R0 closure

### G1 — Restore the accepted bounded Spanish intent and clarification contract

**Status: MISSING natural-intent/clarifier layer; PARTIAL intent parity overall. Priority: first.** Existing commands work. Accepted legacy phrases and context rules have no vNext equivalent. Related NM-009/031/032 and the explicit v1.14 parity-audit requirement; do not invent a new NM number without owner approval.

- **Legacy proof:** tag commit `95decc8`, `backend/lib/intent-recognition.js:11–77`, `lib/intent-menu.js:6–23`, `whatsapp-webhook.js:1005–1022,1173–1194`; `test/intent-recognition.test.cjs`, `test/management-webhook.test.cjs` named natural/negation/context/clarification tests, `test/recovery-webhook.test.cjs` clarification restart cases.
- **Current proof:** `6a25e29`, `vnext/src/application/interactive-booking.ts:113–157` and `domain/classification.ts:14–24`. Routing lists exact commands; otherwise idle input returns the ordinary main menu. No natural BOOK/RESCHEDULE/CANCEL decision, owned-appointment context request or dedicated intent clarification is implemented. The generic main menu is not proof of those semantics.
- **Source-confirmed examples:** idle `Me puedes agendar?` and `Quiero sacar turno` do not open availability; `Necesito cambiar mi cita` does not open the source picker; `Cancélame la cita por favor` does not open cancellation. `Quiero cancelar mi cita y hacer otra` does not ask what to do first. `No podré asistir` does not check owned future appointments and offer change/cancel. These are routing omissions, not proven booking-integrity violations. Exact vNext end-to-end reproductions were not executed during this audit.

**Smallest proposed correction:** port the deterministic accepted phrase/negation contract as a pure local module, then connect it only at the approved idle/menu/completed-result/clarification boundary. Reuse durable displayed action IDs, revisions, 15-minute expiry and sealed state. Keep the authoritative application routing decision; do not add a competing SQL Unicode/phrase recognizer. A clarification selects a workflow, never an appointment or external effect. Reuse the exact scoped future-appointment lookup for attendance context; lookup failure must not be interpreted as no appointment.

**Acceptance contract for later authorization:**

1. Run the complete accepted legacy intent corpus against the port: BOOK phrases (`hacer/sacar/pedir/programar/apartar cita`, `quiero/necesito una cita`, `disponibilidad`, `tienen espacio`, turnos/horas); RESCHEDULE (`reprogramar`, `cambiar/mover/posponer/adelantar/modificar/pasar` the appointment/time/date); CANCEL (`cancelar/cancélame`, `anular/eliminar/quitar`, `dar de baja`). Include accents, case, punctuation, whitespace, word boundaries and no substring matches.
2. Denials/information requests (`No quiero cancelar mi cita`, `No quiero agendar`, cancellation-policy questions) allocate no booking/customer mutation. Explicit contrast (`no cancelar, sino reagendar`) follows the positive action. Combined explicit actions publish only the relevant persisted clarification choices.
3. Nonattendance phrases with zero/one/multiple owned upcoming appointments, another customer's/tenant's appointments, past/cancelled/protected records and lookup failure. Never infer cancellation or select the mentioned Thursday automatically.
4. Human mode owns input until menu. Menu and approved exact commands retain priority. NAME_REQUIRED, active date/time/source selection and pending/UNKNOWN operations retain their accepted handling. Do not reintroduce the legacy permissive name test that conflicts with subsequently accepted conversational-name validation.
5. Clarifier restart, expiry, supersession, duplicate/replayed/forged/cross-customer/cross-tenant actions and both priority race orders; selecting an intent performs no provider call. Existing Unicode support-queue cases (`menu ½`, `Menu¹`) remain green.
6. Run appropriate core/fault/concurrency regression plus a fresh-profile Windows walkthrough at the new exact source. No old profile upgrade or real provider test.

**Estimate:** 2–4 engineering days, medium risk at state/ordering boundaries. Selective independent review is justified for routing/claim priority and ambiguous action consumption. No architecture rewrite is needed.

### G2 — Restore typed date-navigation controls within active browsing

**Status: MISSING. Priority: second, same bounded R0 correction PR if convenient.** Related NM-029/031/037 and accepted availability parity.

**Proof:** legacy `backend/lib/availability-menu.js:170–187` recognizes `otra fecha` and `elegir fecha` before parsing a date. Current `interactive-booking.ts:157` passes active browsing input directly to `parseAppointmentDate`; `domain/appointment-date.ts:45–107` recognizes neither shortcut. Date-list buttons in `application/availability-oracle.ts:57` still work. RM-1's reminder interpretation of `otra fecha` is outside active browsing and must not be conflated with this omission.

**Reproduction/negative-test plan:** on a fresh fixture with no outstanding attendance request, enter `cita`, open time/date suggestions, type `otra fecha`, then repeat with `elegir fecha`; legacy opens dates, current source returns unrecognized-date guidance. Repeat inside an exact RC-1 MOVE while checking the original appointment/event/employee/protections are unchanged. This source-derived counterexample still needs runtime execution; no owner-profile reproduction was attempted.

**Acceptance:** both shortcuts, supported case/spacing variants, booking and MOVE, empty dates and date-page navigation; no unsolicited flow from idle, no name capture, no support-mode escape, no reminder-response misrouting, no mutation before slot selection. Restart/replay keeps the displayed revision and rejects older selections. Keep the new 13 approved Spanish strings unchanged.

**Estimate:** 0.5–1 engineering day, low implementation risk, medium precedence/regression risk. Reuse the oracle's date-opening behavior; do not add a second availability engine.

### G3 — Explicitly resolve the missing automatic local-backup policy

**Status: PARTIAL, release-disposition gate. Priority: owner decision before code.** This does not negate accepted manual backup/restore. No NM ID is assigned; propose recording automatic local backup/retention under the R0 audit acceptance inventory for approval.

**Proof:** legacy `backend/lib/database-backups.js:62–83` creates/verifies an initial snapshot, checks the configured interval (24 hours by default), replaces corrupt latest copies and prunes only recognized tool-created backups after a verified replacement (default keep 7). `whatsapp-webhook.js:1486–1492,1528` wires this into startup/lifetime. `backend/test/backups.test.cjs` directly tests scheduling, corruption and retention.

Current `vnext/local/runtime.mjs:26` exposes manual backup, stopping the writer first. `local/coherent-backup.mjs:12–28` authenticates/checkpoints custody, dumps SQL, copies SQL/archive/witness/keys/config coherently and records hashes; `:30–38` restores separately and inertly. `local/cli.mjs:12–17`, `booking-worker.mjs` and the application worker have no automatic backup scheduler or retention caller. Existing tests prove explicit snapshots/restores, not unattended cadence.

**Impact:** while running between manual backups, the local app has no periodic recovery copy or bounded automatic retention. Same-device backups still cannot protect against device loss. This is a local recovery-parity difference, distinct from R3 cloud DR.

**Owner decision required:** either (a) authorize a bounded local automatic coherent-backup/retention correction, or (b) explicitly accept manual stopped-writer backups for R0 and move automation to a named later release. The audit recommends preserving automatic local parity; it does not grant or presume an exception.

**If (a) is approved, acceptance must prove:** safe quiescence across SQL/archive/ledger and in-flight/UNKNOWN work; no torn bundle or identity transfer; initial/due/restart behavior; failure/corruption and disk-full handling; prune only owned verified backups after a valid new one; preserve original data, private keys, pending replies, permissions/reminders/history; separate inert restore and no external activity; native Windows paths/ACLs. Do not add a SQL-only timer around a live archive writer and call it coherent.

**Estimate:** 0.5 day to settle the contract; approximately 3–6 engineering days for a bounded local implementation/tests if authorized, medium–high recovery risk. A manual-backup exception needs an explicit owner decision, not substitute code.

## Optional bounded R0 follow-up and technical risks

| Label / review note | Owner impact and safe current behavior | Focused acceptance / owner choice | Estimate / risk |
|---|---|---|---|
| O1 / RC-1 O1, pagination shift | Refresh can skip/repeat an unseen time when a prior slot disappears; offered slots are still valid observations | Hold A/B view, remove A elsewhere, request more; also insert earlier availability and test date-time pages. Preserve refresh, exact action bindings, final revalidation and no reroll. Approve only if desired | 0.5–1.5 days / low–medium |
| O2 / RC-1 O2, refreshed service detail | Navigation refresh omits per-slot serviceSnapshot; selected slot reattaches it and SQL guards enforce it | Compare initial/more/date/time snapshots and selection, including an intervening catalog edit; never update sealed history | 0.25–0.5 day / low |
| O3 / availability deadline contract | 1 s whole-search default/max 10 s differs from legacy 15 s per request; failures hold rather than produce fake emptiness | Measure default full-year/slow-read/partial-result behavior on disposable Windows fixture; explicitly choose bounded local budget. Preserve remote 15 s/no-retry contract for R3 adapter review | 0.5–1 day measurement / medium if policy changes |
| O4 / RM-1 N1, generic text after history | Exact buttons/quotes remain usable; unquoted `sí` is conservatively ambiguous after obsolete history | Compare legacy `textTarget:302–309` and current SQL013:209. Include a delayed old generic reply and older UNKNOWN request. Do not simply filter current rows and assume customer intent. Keep the boundary unless separately approved | 0.5–1 day triage; any relaxation separately estimated / safety-sensitive |
| O5 / RM-1 N3, lock order | Static output→appointment vs appointment→output inversion may abort one transaction. No inconsistent commit is demonstrated | Deterministic competing entry/finalization, both orders, deadlock and timeout, rollback + restart; prove same-ID safe progress/no retry authority. Not reproduced in this audit; no claim of resolution | 0.5–1.5 days targeted reproduction / medium |
| O6 / RM-1 N4, permission label | First grant uses CUSTOMER_REAUTHORIZATION label; permission evidence/revision/time still recorded | First-ever grant, withdrawal/regrant, duplicate/restart; preserve suppression CAS and distinguish labels only | 0.25–0.5 day / low |
| RM-1 N2, shared clock | Accepted disposable fixture advances both businesses; operator intentionally controls the whole profile | Document/test this explicit shared effect. No production/single-business clock claim; remove/replace before shared or live runtime | Test-only boundary, no R0 fix required |
| NM-024, CLI uncertain status | No vNext analogue of the legacy reconciliation command exists. HTTP /health is process reachability, not all bookings resolved. Held state is visible in snapshot/Needs Attention | Record the owner-approved local operational check: BEFORE_APPLY → restart → UNKNOWN stays held even while health is 200; never interpret CLI/process success as effect success. Decide whether this satisfies R0 or requires a scoped status command | Documentation/acceptance disposition first; new command not preauthorized |
| NM-025, diagnostics layout | Legacy scripts already reside in backend/scripts; vNext product uses documented local/cli.mjs, not legacy tooling | Propose marking path-specific cleanup inapplicable/satisfied by equivalent local layout, preserving independent source/evidence history; do not reorganize executable files for parity | Documentation only / low |

Keep other accepted SE-1/RC-1 nonblockers open at their documented boundaries. None authorizes multi-worker operation, accepting untrusted plans, changing owner authentication or broad infrastructure work.

## Deferred by the roadmap — not R0 correction scope

| Release | Items and evidence boundary | Later acceptance requirement |
|---|---|---|
| R1 | NM-016/022/028/035(owner)/047/055/056/057(synthetic)/058–061/067: full owner PWA, roles, business controls/read-only-support configuration, lead/start-time settings, closures/absences, manual customer/booking/import, returning-employee continuity. Services/weekly hours/details already have accepted subsets | Owner-approved complete mobile/PWA walkthrough; keep existing qualification/history/one-service safeguards. Do not implement continuity here |
| R2 | NM-014/046/054/062: configurable welcome/preferences, independent customer automation/reminders, waitlist | Defined controls, consent and transactional single-winner synthetic race |
| R3 | NM-015/017–021/023/026/027/030/034/039; live NM-035/057; real signed Meta routing/status/templates/opt-in, Calendar create/move/delete/attendance and manual-edit reconciliation; human WhatsApp app coexistence; cloud/monitoring/DR/custody/OPS01 | Separate authorization, exact real-account and identity tests, approved architecture/provider and spending gates. Synthetic adapters and atomic fake message batches are not proof |
| R4/R5 / no active release | Advanced imports, customer insights/announcements; self-registration/subscriptions/billing. NM-012 superseded; NM-044 unknown-text escalation, NM-052 custom quotes, NM-053 customer payments deferred | Separate product decisions/release authorization; no new R0 gap or marketing work |

Live event name/phone descriptions, ETags, manual Google edits and legacy scoped OAuth setup are source-backed legacy features, but their absence from the synthetic composition belongs to the explicitly gated real-provider phase. Full global availability/support deployment switches are not implemented in vNext; their R1 automation/R3 integration mapping is stated for owner confirmation rather than silently reported as delivered.

## Already covered — retain acceptance, do not rebuild

- NM-068: all 13 exact strings, including owner CX-008 override, with correct triggers and Unicode. NM-069: all four intervals, delivered/unanswered follow-up, explicit permission/withdrawal/reauthorization, 15-minute cutoff, no cancellation for nonresponse, exact scoped attendance/change buttons, proven-change invalidation, durable replay and UNKNOWN hold. Owner 25/25 functional + 2/2 Windows runtime and Claude GO are distinct evidence, cited in EVIDENCE.
- Main menu/all upcoming appointments, quiet human mode/menu exit and no human-entry summary; short dates/full Spanish date input and WhatsApp shape/length validation. Full accepted intent recognition is the exception identified in G1, not a reason to discard these working flows.
- One service, service duration/buffers, qualified random new allocation, immutable catalog/appointment history, original employee on reschedule, inactive-service move, cancellation, no customer overlaps, refresh/recheck/SQL race rejection.
- Transactionally consumed opaque actions, tenant/customer binding, never-entered automatic recovery, preserved entered/UNKNOWN work, exact fake-ledger reconciliation, coherent manual backup/new inert destination, protected Ana case and real-provider restrictions.

## Separate proposed implementation order — approval pending

1. **R0-P1, proposed:** authorize G1 + G2 only against accepted executable `6a25e295a7b05860d0cb8207c0b4c57731af74e7`, new scoped Draft PR; ~2.5–5 engineering days including focused regressions. No infrastructure branch base. Review sealed routing/priority and clarification correctness selectively; run relevant core/fault/concurrency, then owner fresh-profile Windows tests. Decide separately whether to include low-risk O1/O2/O6; default exclude.
2. **R0-P2, proposed:** make G3's backup decision, then separately authorize its narrowly defined local correction if chosen. Preserve snapshot coherence/private custody and no activation on restore. Review this recovery change independently if implemented.
3. **Release evidence/status reconciliation:** approve dated register/roadmap updates linking accepted source/test kinds, retaining broader R1/R3 open scope and historical records. Resolve NM-024/NM-025 dispositions and O3's local-versus-remote deadline contract explicitly; no blanket VERIFIED conversion.
4. **Owner R0 decision:** review targeted technical evidence and native Windows acceptance; formally accept R0 or state the remaining conditions. Only then separately authorize R1. No merge/provider/cloud action is implied.

**Approval required now is scope selection for later work, not R0 acceptance.** This audit stops at publication. It implements none of the proposals and does not modify requirements, executable code, profiles or accepted PRs.
