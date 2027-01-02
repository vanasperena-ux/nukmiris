# NukMiris — Release Roadmap

**Planning version:** 1.11 (2026-12-20)
**Status:** OWNER-APPROVED RELEASE ALLOCATION; **NOT IMPLEMENTATION AUTHORIZATION**
**Master register:** [NUKMIRIS_FEATURE_REGISTER.md](NUKMIRIS_FEATURE_REGISTER.md) v1.22
**Source decisions:** Owner allocations 2026-11-16, parity audit 2026-11-28, R0 closure and eight R1 owner workshops plus final override hierarchy 2026-12-20. Requirements planning only; no R1 implementation, live providers or deployment authorized.

## Release governance

- **Release IDs:** R0 → R1 → R2 → R3 → R4 → R5. Finish and receive explicit owner acceptance of a release before starting implementation of the next. Requirements analysis/design preparation may be done in advance, but coding/provisioning/live-provider use requires separate authorization.
- **Feature status is independent of assigned release.** Existing `DONE (reported)` refers to legacy history; rebuilt vNext parity must be re-verified.
- **No target dates or duration estimates** without an evidence-based size and delivery estimate. Current Codex/Claude work, existing draft PRs and guarded integrations must be assessed at each gate.
- **No automatic merge, GCP provisioning, real WhatsApp sending, live Google Calendar access, account creation, or payments** from this document.
- **Pilot is not paid public launch.** Real business paid self-service onboarding and subscription billing are R5 requirements.

## R0 — Complete and accept vNext core booking and legacy reminder parity

**Release baseline.** The owner approved the local synthetic R0 scope and authorized closure after validation of the integrated source. The accepted `r0-local-synthetic` tag identifies commit `6fa6d16562f194bfbe67ab7399bb4e51a29934d3`. NM-068 and NM-069 are implemented for that scope. G1/G2 and the N1 correction have owner acceptance, including the seven native Edge suites at the pinned harness candidate. NM-024 and NM-025 are verified locally. The one-second availability deadline and general TEMP residue are accepted limitations. G3 accepts manual coherent backup and inert restore, with unattended retention deferred as NM-070 in R3. N2/N3 retain their nonblocking dispositions. R1 begins only under separate authorization. [Readiness assessment](R0-FINAL-READINESS.md) · [Owner authorization](https://github.com/vanasperena-ux/nukmiris/issues/7#issuecomment-7891003631)

**Outcome:** Locally accepted (Windows, synthetic providers) booking, rescheduling/cancellation, correct customer-facing conversation flow, **four-stage local synthetic reminders with attendance response**, and bounded recovery and safety.

**Feature targets:** NM-006, NM-007, NM-010, NM-024, NM-025, NM-029, NM-031, NM-032, NM-033, NM-036, NM-037, NM-038, NM-040, NM-041, NM-042, NM-043, NM-045, **NM-068, NM-069**; plus parity verification of NM-001–005, NM-008, NM-009, NM-011, NM-013.

**Delivery dependencies:** Current bounded RC-1 local reschedule/cancel work (GitHub Issue #26) and Milestone A (Issue #7); do not misstate prior synthetic tests as real provider proof.

**Owner-requested Spanish copy corrections (NM-068):** Review and, upon separate implementation authorization, apply CX-001, CX-002, CX-004, CX-008, CX-012–015, CX-021, CX-022, CX-024, CX-039 and CX-040 from [CUSTOMER_FACING_TEXT_REVIEW.md](CUSTOMER_FACING_TEXT_REVIEW.md). Preserve approved scenario routing, human handoff and error safety. **Owner-confirmed wording:** CX-008 must use exactly `No encontré horarios disponibles por ahora. Puedes llamar al negocio para consultar más opciones.` even in the no-active-services code scenario; do not substitute a service-specific explanation. CX-021/CX-022/CX-024 editorial fixes are also approved; refer to copy review v1.3. The approved copy passed local synthetic acceptance as part of RM-1.

**R0 reminder parity (NM-069; owner-authorized synthetic implementation):** Restore the four accepted v0.8.1 reminders in local vNext: seven days (168 h) before (informational); 24 hours before (attendance confirmation `Sí, confirmo` / `Necesito reagendar`); 22 hours before (same actions **only after correlated proof that the 24-hour message was delivered/read and absent confirmation or change request**); two hours before (informational, even when attendance remains unconfirmed). Preserve original v0.8.1 timing eligibility, 15-minute late-send limit, consent/opt-out gates, per-appointment/version audit, durable restart/replay, cancel/reschedule invalidation and UNKNOWN custody. Nonresponse never cancels the booking. **Synthetic messaging and receipts only; no real WhatsApp or Google Calendar actions.** See [legacy reminders](../../backend/REMINDERS.md) and [template definitions](../../backend/REMINDER_TEMPLATES.md). This R0 parity is distinct from R3 activation/verification of actual Meta templates, WABA sender approval, real webhook delivery, production consent compliance, integrations and cloud.

**Acceptance gate:** Owner walks through known/new booking, 0/1/multiple appointments, immediate cancel/reschedule (only before appointment start), employee and customer overlap protection, menu/human support, replayed/stale actions, restart, service buffers, **four reminder stages, response/attendance status, 22-hour delivered-and-unanswered gating, opt-out, no-response preservation, reschedule/cancel suppression and reminder restart**, and no false confirmations. Native Windows test evidence and independent reviews as required.

**Post-NM-068/NM-069 legacy parity gate (owner-approved sequence):** After owner Windows testing and independent review of **both** NM-068 and NM-069, request a separate Codex assessment of the accepted **v0.8.1 vs current vNext** functionality before declaring R0 complete. Cover deterministic conversational Spanish intent handling, the full 30/15/3/365 dynamic search policy, first-time customer name capture/identity reuse, durable inbound/outbound and uncertainty/restart behavior, and local backups/isolated restore. Reconcile any other accepted legacy features against existing NM IDs and SE-1/RC-1 evidence. Codex must produce a source/test-backed `VERIFIED / PARTIAL / MISSING / INTENTIONALLY DEFERRED` matrix and proposed targeted corrections. **Do not start this audit before NM-068/NM-069 acceptance; do not automatically implement gaps**. Owner reviews scope and authorizes any bounded R0 fix PR separately, followed by Claude review and native Windows acceptance. R0 closure and transition to R1 require explicit owner approval. Reference: [Feature Register v1.14](NUKMIRIS_FEATURE_REGISTER.md), section “R0 v0.8.1 parity audit — gated follow-up”.

**R0 parity audit disposition (owner approved, 2026-11-28):** [Draft PR #29](https://github.com/vanasperena-ux/nukmiris/pull/29) identifies G1 missing accepted deterministic Spanish intent/clarification behavior and G2 missing typed `otra fecha` / `elegir fecha` navigation in active booking/MOVE. **Owner authorizes a separate, tightly scoped G1+G2 code correction now** based on RM-1 executable `6a25e295a7b05860d0cb8207c0b4c57731af74e7`, followed by Codex test evidence, Claude independent review and fresh native Windows acceptance. Do not bundle optional audit notes O1–O6 without explicit approval. **G3 disposition:** R0 deliberately accepts manual coherent backups and inert restore, without legacy automatic 24-hour local backup/keep-seven behavior. Unattended local backup scheduling is **not an R0 closure gate**; automated verified backups, safe retention, off-host storage and disaster-recovery policy move to **NM-070 in R3**, subject to separate production design/authorization. This is an explicit parity exception, not proof of automated local backup. Before R0 closure, separately reconcile NM-024/NM-025 and local availability timeout, and record owner release acceptance. No automatic merges or production actions.

## R1 — Services and installable mobile-first owner PWA

**Outcome:** Owner configures and runs daily operations on smartphones and optimized desktop, installable PWA; Spanish-first translation-ready. One business per owner, existing account setup, no offline/push or paid registration.

**Approved targets (15 distinct IDs):** NM-016, NM-022, NM-028, NM-035 (owner UI), NM-047, NM-055, NM-056, NM-057 (synthetic), NM-058, NM-059, NM-060, NM-061, NM-067, NM-046 (four customer controls), NM-062 (basic profile/history and controls). All original 13 retained. [Owner-confirmed requirements](R1-FUNCTIONAL-REQUIREMENTS.md), [acceptance plan](R1-ACCEPTANCE-PLAN.md), [planning handoff](R1-PLANNING-HANDOFF.md); not implementation authorization.

**Capabilities:**
- Resumable guided setup with optional import, Agenda with integrated daily operational overview and owner-managed Business Profile / Mi negocio (commercial name, optional category/logo/address/Google Maps link/public phone/email/website, separate WhatsApp integration number, opening hours, timezone and currency). R1 records/edits; expanded customer-facing location/contact/welcome NM-014 in R2; live providers R3. Active Owner/Employee roles only; Manager/Receptionist reserved; independent employee records/accounts, fixed permissions, email/password + Google sign-in, secure join link/code with owner approval; simulated external identity testing, live OAuth verification gated separately.
- Standard service name/fixed price (including zero)/duration, optional categories/description, currency MXN default configurable, owner price visibility toggle, persistent sort and preview, 2/3 direct buttons or first two + Más servicios for larger catalogs, new business buffer zero with service override, editable solo assignments may be empty; one service per appointment, skip picker when one bookable, preserve booked terms.
- Employee qualifications, colors, business hours inherited until customized, multiple weekly periods, date overrides, manual holidays/closures, business hours outer limit; independent automated eligibility; absences/deactivations block new and flag existing appointments.
- NM-067 fixed 15/30/60-minute local grid (default 30); flexible mode explicitly withdrawn. Business lead for online new/move destination (none by default, 30 min, 1/2/24 h or custom hours/days). Owner manual create/move may bypass grid and lead only. Reject unresolved DST ambiguity. Latest past noncancelled same-service employee excluding known no-shows; alternate request/fallback, random qualified available assignment without history; customer retains employee when rescheduling.
- Daily chronological default on mobile, weekly/monthly calendar, detailed appointments and attendance; manual regular/name-only appointments, anonymous one/all-staff time blocks; explicit audited price/duration override and employee reassignment with availability check, owner/assigned employee completed/no-show and attention review.
- Four business defaults and customer inherit/on/off overrides (explicit wins); no emergency pause. Quick all changes defaults only, warn overrides may remain ON. All four effective functions OFF suppress appointment notices. Otherwise auto-confirm eligible manual creations, owner chooses notice for manual moves/cancellations independently of corresponding self-service switches. Gate reminders separately. Preserve opt-out, validated prior attendance and essential safety in quiet mode, protected work, consent and audit. No scheduled changes or block-list; general conversational preferences R2.
- Basic customer management, owner/authorized admin notes, duplicate/phone correction review, basic chronological past/upcoming history; explicit reminder consent section with eligible synthetic post-booking Yes/No question and automatic WhatsApp or owner manual recording of consent actually provided, evidence/date/method, withdrawal and audit history independent of automation; synthetic structured 365-day Calendar import at setup and later, preview/select/repeat dedupe, missing phone completion and conflict review, confirm imported name/retain original; no event resurrection/rewrite, unsolicited messages or consent inference. Live authorized activation R3.

**Proposed sequence following owner decisions 1–22** ([technical review and first increment](R1-PLANNING-HANDOFF.md))

The [α owner feedback amendment](R1-ALPHA-OWNER-FEEDBACK.md) records a Windows installation defect with workaround, partial owner observations, updated navigation and consent/picker refinements. Proposed allocation: catalog ordering/preview and consent data foundations R1.2, customer picker/prompt R1.3, full integrated date-specific operational views R1.4; simple presentation polish can move earlier only on explicit authorization. Review effort before authorizing any expanded increment. Full R1 allocations unchanged; live compliance R3.

1. **R1.1** — NM-058/059 foundation. Step 0 resolves B1–B4. Authorized α isolates the owner app and reuses R0 screens. Separately gated β adds employee access, synthetic Google/recovery, Mi negocio and resumable setup. Require iPhone Safari and Android Chrome installation and one integrated Windows 11 Edge gate. No complete dashboard or import claim.
2. **R1.2** — Identity/contact, reminder permission history and outcomes before continuity. Catalog, qualifications, hours enforcement, exceptions, blocks, intentional window-to-clock grid change and lead before new scheduling flows.
3. **R1.3** — Effective automation and RM1 protections before manual notices. Integrate continuity and customer booking, frozen inactive-service moves and safe alternatives.
4. **R1.4** — Manual appointment commands, continuity then random manual assignment, explicit changes, conflicts flagged without cancellation, integrated agenda with date-specific reconciled operational metrics and day/week/month views. Outcomes after end, audited owner corrections. No response only at start with delivered unanswered request.
5. **R1.5** — Structured local 365-day import wired to setup/settings and complete AT-01–31 evidence. Each increment requires separately authorized implementation.

**Acceptance gate:** Mobile-installed PWA and browser/desktop owner walkthrough, employee access/tenant tests, synthetic end-to-end booking/calendar/automation/import, R0 regression/migration/restart and UNKNOWN protection. Codex plan, Claude independent review, separate owner implementation authorization and explicit eventual acceptance. No live provider/cloud activation.

## R2 — Remaining customer preferences and automatic waiting list

**Outcome:** Remaining preferences and automatic waiting list usable in synthetic tests; four appointment automation controls and basic profile/history already allocated to R1.

**Feature targets:** NM-014, NM-054, remaining NM-046 (general conversational bot preferences) and remaining NM-062 (richer preferences beyond R1 basic profile). No customer block-list (NM-012 superseded).

**Capabilities:** Configurable welcome, richer customer preferences and non-blocking human handoff beyond R1 appointment controls. Notify all eligible interested waitlist customers when a slot opens; first valid confirmed response wins exactly one appointment; expiry, idempotence, tenant isolation, consent eligibility and fair feedback.

**Acceptance gate:** Remaining preference behavior plus waitlist entry/cancel and multi-customer race; one winner, feedback to others. Preserve R1 automation hierarchy; synthetic only.

## R3 — Live integrations, cloud and controlled pilot

**Outcome:** Real WhatsApp and Google Calendar supported safely in a limited pilot, on approved managed hosting; public informational pilot website available.

**Feature targets (production integration/compliance; not R0 synthetic reminder parity NM-069):** NM-015, NM-017–021, NM-023, NM-026, NM-027, NM-030, NM-034, NM-039, NM-035 (live event mapping), NM-057 (live authorized Calendar contact import), NM-063, **NM-070 (automatic backups, retention and recovery)**.

**Dependencies / gates:**
- Explicit GCP spend/region authorization, approved architecture/security/recovery, safe migration and deployment gates; no production cutover from this plan.
- Meta WhatsApp credentials/template readiness per sending business, opt-in consent, safe outbound ordering and reminder delivery evidence. Calendar availability/create/move/delete with idempotence and uncertain outcomes, plus protective reconciliations.
- Business WhatsApp Business app + Cloud API **coexistence feasibility is unresolved**; verify eligibility, routing and ability for owner/staff to reply through WhatsApp Business app before treating that as delivered. Provide an owner-approved fallback if infeasible.
- Owner authorized real Google Calendar history scan; structured 365-day contacts, owner phone completion for missing numbers, preview, customer confirmation and audit. No unsolicited import broadcast.
- Cloud monitoring and safe manual incident recovery, rollback and no unsafe duplicate provider actions.
- Public pilot website: product information, mobile contact/pilot interest and appropriate legal/privacy material.

**Acceptance gate:** Authorized live end-to-end pilot including booking, cancellation/reschedule, assigned employees, Calendar synchronization, consented reminders, handling protected uncertain results and human exceptions; restore/rollback drills and observed support. Explicit owner pilot acceptance.

## R4 — Customer growth and advanced imports

**Outcome:** Owners understand customer value, recover inactive relationships and communicate with eligible customers.

**Feature targets:** NM-048, NM-049, NM-050, NM-051.

**Capabilities:** Owner phone-contact imports (subject to platform permission), CSV/Excel import, normalized-number dedupe and confirmed names; owner announcements for operational closures and opt-in promotional messages; customer metrics, estimated booked value (not paid revenue), loyalty and missed-visit analysis.

**Acceptance gate:** Preview/deduplicate imports, reconcile names safely, show accurate KPIs, send only policy/consent-eligible broadcasts with controls and audit.

## R5 — Paid commercial readiness

**Outcome:** Self-service business registration, pricing and billing for businesses paying NukMiris before first paid public launch.

**Feature targets:** NM-064, NM-065, NM-066.

**Capabilities:** Guided business signup, business subscription pricing, free trial/allowance, overages/cap/grace controls, billing and receipts, commercial customer support. Price points, billing provider, terms and billing policies require separate approval.

**Acceptance gate:** A business owner can register, connect authorized services, choose a plan, see usage/billing, and pay NukMiris for subscription. Does **not** include customer-to-salon checkout.

## No active release / disposition

- **NM-012:** SUPERSEDED; owner rejected blocking customer numbers. Use automation settings NM-046 instead.
- **NM-044:** FUTURE; natural-language human escalation, not currently prioritized.
- **NM-052:** FUTURE; human-reviewed photo/custom quote process. No AI quotation required.
- **NM-053:** DEFERRED; customers paying salons in NukMiris is out of scope for now.

## Cross-release controls

- R0 includes the **owner-authorized synthetic rebuild** of legacy reminders and attendance (NM-069); the R3 live-provider/compliance features remain gated. R1 and R2 may have synthetic prototype adapters even though R3 enables real provider accounts; production integration must not be implied by prototype acceptance.
- R0 is accepted for local synthetic scope at the tagged baseline; preserve source, evidence, limitations and regression protections. G3 automatic local backup parity consciously waived for R0, tracked as NM-070 R3. Historical R0 instructions remain evidence, not unfinished authorization.
- Owner decisions recorded in Feature Register v1.7 remain binding where unchanged by v1.20, including no customer overlaps, owner lead time, reschedule/cancel eligibility cutoff at scheduled start, and employee continuity.
- Preserve stable NM IDs and log future changes to release targets with rationale; update source register and roadmap together.
- Every release transition requires owner confirmation; no implementation begins from this planning document alone.
