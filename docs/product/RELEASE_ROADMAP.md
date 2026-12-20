# NukMiris — Release Roadmap

**Planning version:** 1.5 (2026-11-28)
**Status:** OWNER-APPROVED RELEASE ALLOCATION; **NOT IMPLEMENTATION AUTHORIZATION**
**Master register:** [NUKMIRIS_FEATURE_REGISTER.md](NUKMIRIS_FEATURE_REGISTER.md) v1.15
**Source decisions:** Owner release allocations (2026-11-16) and explicit parity-audit disposition (2026-11-28): G1/G2 authorized as bounded R0 corrections, legacy unattended local backup cadence/retention deliberately deferred to NM-070 R3. This v1.5 update does not authorize R3 deployment or R0 release closure.

## Release governance

- **Release IDs:** R0 → R1 → R2 → R3 → R4 → R5. Finish and receive explicit owner acceptance of a release before starting implementation of the next. Requirements analysis/design preparation may be done in advance, but coding/provisioning/live-provider use requires separate authorization.
- **Feature status is independent of assigned release.** Existing `DONE (reported)` refers to legacy history; rebuilt vNext parity must be re-verified.
- **No target dates or duration estimates** without an evidence-based size and delivery estimate. Current Codex/Claude work, existing draft PRs and guarded integrations must be assessed at each gate.
- **No automatic merge, GCP provisioning, real WhatsApp sending, live Google Calendar access, account creation, or payments** from this document.
- **Pilot is not paid public launch.** Real business paid self-service onboarding and subscription billing are R5 requirements.

## R0 — Complete and accept vNext core booking and legacy reminder parity

**Release baseline.** The owner approved the local synthetic R0 scope and authorized closure after validation of the integrated source. The `r0-local-synthetic` tag identifies the released baseline on publication. NM-068 and NM-069 are implemented for that scope. G1/G2 and the N1 correction have owner acceptance, including the seven native Edge suites at the pinned harness candidate. NM-024 and NM-025 are verified locally. The one-second availability deadline and general TEMP residue are accepted limitations. G3 accepts manual coherent backup and inert restore, with unattended retention deferred as NM-070 in R3. N2/N3 retain their nonblocking dispositions. R1 begins only under separate authorization. [Readiness assessment](R0-FINAL-READINESS.md) · [Owner authorization](https://github.com/vanasperena-ux/nukmiris/issues/7#issuecomment-7891003631)

**Outcome:** Locally accepted (Windows, synthetic providers) booking, rescheduling/cancellation, correct customer-facing conversation flow, **four-stage local synthetic reminders with attendance response**, and bounded recovery and safety.

**Feature targets:** NM-006, NM-007, NM-010, NM-024, NM-025, NM-029, NM-031, NM-032, NM-033, NM-036, NM-037, NM-038, NM-040, NM-041, NM-042, NM-043, NM-045, **NM-068, NM-069**; plus parity verification of NM-001–005, NM-008, NM-009, NM-011, NM-013.

**Delivery dependencies:** Current bounded RC-1 local reschedule/cancel work (GitHub Issue #26) and Milestone A (Issue #7); do not misstate prior synthetic tests as real provider proof.

**Owner-requested Spanish copy corrections (NM-068):** Review and, upon separate implementation authorization, apply CX-001, CX-002, CX-004, CX-008, CX-012–015, CX-021, CX-022, CX-024, CX-039 and CX-040 from [CUSTOMER_FACING_TEXT_REVIEW.md](CUSTOMER_FACING_TEXT_REVIEW.md). Preserve approved scenario routing, human handoff and error safety. **Owner-confirmed wording:** CX-008 must use exactly `No encontré horarios disponibles por ahora. Puedes llamar al negocio para consultar más opciones.` even in the no-active-services code scenario; do not substitute a service-specific explanation. CX-021/CX-022/CX-024 editorial fixes are also approved; refer to copy review v1.3. The approved copy passed local synthetic acceptance as part of RM-1.

**R0 reminder parity (NM-069; owner-authorized synthetic implementation):** Restore the four accepted v0.8.1 reminders in local vNext: seven days (168 h) before (informational); 24 hours before (attendance confirmation `Sí, confirmo` / `Necesito reagendar`); 22 hours before (same actions **only after correlated proof that the 24-hour message was delivered/read and absent confirmation or change request**); two hours before (informational, even when attendance remains unconfirmed). Preserve original v0.8.1 timing eligibility, 15-minute late-send limit, consent/opt-out gates, per-appointment/version audit, durable restart/replay, cancel/reschedule invalidation and UNKNOWN custody. Nonresponse never cancels the booking. **Synthetic messaging and receipts only; no real WhatsApp or Google Calendar actions.** See [legacy reminders](../../backend/REMINDERS.md) and [template definitions](../../backend/REMINDER_TEMPLATES.md). This R0 parity is distinct from R3 activation/verification of actual Meta templates, WABA sender approval, real webhook delivery, production consent compliance, integrations and cloud.

**Acceptance gate:** Owner walks through known/new booking, 0/1/multiple appointments, immediate cancel/reschedule (only before appointment start), employee and customer overlap protection, menu/human support, replayed/stale actions, restart, service buffers, **four reminder stages, response/attendance status, 22-hour delivered-and-unanswered gating, opt-out, no-response preservation, reschedule/cancel suppression and reminder restart**, and no false confirmations. Native Windows test evidence and independent reviews as required.

**Post-NM-068/NM-069 legacy parity gate (owner-approved sequence):** After owner Windows testing and independent review of **both** NM-068 and NM-069, request a separate Codex assessment of the accepted **v0.8.1 vs current vNext** functionality before declaring R0 complete. Cover deterministic conversational Spanish intent handling, the full 30/15/3/365 dynamic search policy, first-time customer name capture/identity reuse, durable inbound/outbound and uncertainty/restart behavior, and local backups/isolated restore. Reconcile any other accepted legacy features against existing NM IDs and SE-1/RC-1 evidence. Codex must produce a source/test-backed `VERIFIED / PARTIAL / MISSING / INTENTIONALLY DEFERRED` matrix and proposed targeted corrections. **Do not start this audit before NM-068/NM-069 acceptance; do not automatically implement gaps**. Owner reviews scope and authorizes any bounded R0 fix PR separately, followed by Claude review and native Windows acceptance. R0 closure and transition to R1 require explicit owner approval. Reference: [Feature Register v1.14](NUKMIRIS_FEATURE_REGISTER.md), section “R0 v0.8.1 parity audit — gated follow-up”.

**R0 parity audit disposition (owner approved, 2026-11-28):** [Draft PR #29](https://github.com/vanasperena-ux/nukmiris/pull/29) identifies G1 missing accepted deterministic Spanish intent/clarification behavior and G2 missing typed `otra fecha` / `elegir fecha` navigation in active booking/MOVE. **Owner authorizes a separate, tightly scoped G1+G2 code correction now** based on RM-1 executable `6a25e295a7b05860d0cb8207c0b4c57731af74e7`, followed by Codex test evidence, Claude independent review and fresh native Windows acceptance. Do not bundle optional audit notes O1–O6 without explicit approval. **G3 disposition:** R0 deliberately accepts manual coherent backups and inert restore, without legacy automatic 24-hour local backup/keep-seven behavior. Unattended local backup scheduling is **not an R0 closure gate**; automated verified backups, safe retention, off-host storage and disaster-recovery policy move to **NM-070 in R3**, subject to separate production design/authorization. This is an explicit parity exception, not proof of automated local backup. Before R0 closure, separately reconcile NM-024/NM-025 and local availability timeout, and record owner release acceptance. No automatic merges or production actions.

## R1 — Services and installable mobile-first owner PWA

**Outcome:** Owners can perform daily operations primarily on smartphones. Responsive web app also usable on desktop; supported phones can install it as a Progressive Web App. Offline and push features are not automatically part of R1.

**Feature targets:** NM-016, NM-022, NM-028, NM-035 (owner appointment detail), NM-047, NM-055, NM-056, NM-057 (synthetic import), NM-058, NM-059, NM-060, NM-061, NM-067.

**Capabilities:**
- Services: name, fixed price and fixed duration; buffers, employee qualifications and business hours.
- Owner sign-in and role-scoped access (Owner/Manager/Receptionist/Employee as applicable).
- Mobile employee setup, working hours, absences/days off, and business-wide closures.
- Manual appointment and customer creation/search; manual no-contact block applies to all employees.
- Customer continuity: previous employee for same service; prioritize their next available appointment; random qualified, available assignment if no same-service history.
- **NM-067: “Intervalos de inicio de citas.”** Owner selects `Horarios fijos` (fixed grid, e.g., top of hour) or `Horarios flexibles` (earliest valid start after previous appointment + buffer, e.g., 11:45). Fixed-grid choices (15/30/60 minutes, etc.) to settle during detailed design. All modes respect business/employee availability, buffers, minimum lead time, booking conflicts and time zones.
- **Structured 365-day Calendar contacts (NM-057):** *synthetic/mock data only during R1*, with owner import preview. For calendar entries with a name but no WhatsApp phone number, ask owner to complete the number before importing a contact. For ambiguous names/numbers, request review, never guess. Customer confirms existing imported name once on first WhatsApp interaction; customer-provided fuller/corrected name replaces primary displayed name, retaining original owner-supplied value in history. Do not rewrite Calendar source events or send messages from import.
- Business-wide owner controls to configure automation; cancellations/rescheduling allowed for customers only if appointment start time is strictly future.

**Acceptance gate:** Complete mobile-first owner walkthrough using an installed PWA and browser; enter services, staff, hours and leave, find/create a customer, manually book or block time, configure start rules, inspect appointment details and preview synthetic Calendar customer import without technical staff intervention. Preserve existing appointments and protected/UNKNOWN actions.

## R2 — Customer preferences and automatic waiting list

**Outcome:** Customer management and consent/preferences are usable, and waiting list runs fully automatically in synthetic tests.

**Feature targets:** NM-014, NM-046, NM-054, NM-062.

**Capabilities:** Owner-configurable welcome, customer history/preferences, independent toggles for automated bookings, conversational bot and reminders, and non-blocking human handoff. No banned-customer/block-list feature (NM-012 superseded). On a cancellation/opening, notify **all eligible interested waitlist customers** and book exactly the first valid confirmed response; later replies cannot double-book. Ensure offer expiry and idempotence, tenant scoping, consent eligibility and fair customer messaging.

**Acceptance gate:** Owner can manage individual automation, waiting-list entry/cancel and a multi-customer race; one and only one confirmed new appointment wins, with non-winning customer feedback. R2 uses synthetic messaging and must not send live WhatsApp notifications.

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
- R0 must not be marked complete solely from previous legacy `DONE (reported)` entries or old draft PR tests. NM-068/NM-069 are accepted locally; complete owner-authorized G1/G2 parity fixes, independent technical/Windows acceptance and remaining R0 technical dispositions before explicit R0 sign-off. G3 automatic local backup parity is consciously waived for R0 and tracked as NM-070 R3.
- Owner decisions recorded in Feature Register v1.7 remain binding, including no customer overlaps, owner lead time, reschedule/cancel eligibility cutoff at scheduled start, and employee continuity.
- Preserve stable NM IDs and log future changes to release targets with rationale; update source register and roadmap together.
- Every release transition requires owner confirmation; no implementation begins from this planning document alone.
