# NukMiris R1.1 implementation proposal and independent review handoff

**Planning conclusion · 2026-12-20 · v1.3**  
Ready for independent Claude review. Implementation, merge, deployment and external access still require separate authorization. No implementation evidence is claimed here.

[Requirements](R1-FUNCTIONAL-REQUIREMENTS.md) · [Register](NUKMIRIS_FEATURE_REGISTER.md) · [Roadmap](RELEASE_ROADMAP.md) · [Acceptance](R1-ACCEPTANCE-PLAN.md)

## Decision record

All 15 allocations and all 31 scenarios remain. The owner's clarifications A and B supersede the preliminary minute list and the proposed same-function gate on manual notices. Technical proposals below go to independent review. Reopen product decisions only if a genuine conflict or material limitation emerges.

| Owner decision | Binding result or review condition | Spec / AT |
|---|---|---|
| 1 | Inicio, Agenda, Clientes, Más | §2 / 01–02 |
| 2 | Save and resume guided setup, optional historical import | §§2,9 / 01,24,31 |
| 3 | Modern mobile PWA. Confirm actual owner device/browser before native acceptance | §2 / 01,29 |
| 4 / A | Zero default, 30 min, 1/2/24 h and custom hours/days. Customer create and move destination | §6 / 10–11,14 |
| 5 | Manual owner create and move may bypass grid and lead only | §§6–7 / 11,17 |
| 6 | New buffer zero, preserve configured values and existing terms | §4 / 06–07 |
| 7 | Free services valid. Preserve current limits below | §4 / 06 |
| 8 | Inherit business hours until customized | §5 / 08 |
| 9 | Editable assignment suggestion including explicitly empty solo assignment | §§4–5 / 06,08 |
| 10 | Move inactive service on original terms with original eligible staff, else handoff. No new sale | §§4,6 / 07,13 |
| 11 | Owner choice or continuity then random among manually eligible available staff | §§6–7 / 12,16 |
| 12 | After scheduled end owner/assigned employee can mark Completed or No-show. Only owner corrects, with audit | §7 / 05,18 |
| 13 | At start, delivered unanswered confirmation only. Never auto-cancel | §7 / 18 |
| 14 / B | Automatic eligible manual creation confirmation, no corresponding automation gate. All effective OFF suppresses notices | §§7–8 / 17,19–22 |
| 15 | Owner explicitly chooses whether to notify on move and cancellation | §7 / 17,22 |
| 16 | Warn on blocks, retain and flag existing bookings, prevent new conflicts | §§5,7 / 09,14,16 |
| 17 | Three self-service defaults ON, preserve R0 reminders, overrides inherit | §8 / 19,27 |
| 18 | Join 24 h, recovery 15 min acceptable subject to security rationale and independent review | §3 / 03–04 |
| 19 | Structured tenant-local 365-day import, explicit conflict review and no implied consent | §9 / 24–25,30 |
| 20 | Narrow attendance, opt-out and essential safety handling while ordinary support stays quiet | §8 / 20–21,30 |
| 21 | Preserve R0 display initially, separate price and employee-name controls | §§4,6 / 06,13 |
| 22 | Reject invalid or ambiguous times until resolved or distinguished | §6 / 10 |

## Baseline and scope

Base executable is [r0-local-synthetic](https://github.com/vanasperena-ux/nukmiris/tree/6fa6d16562f194bfbe67ab7399bb4e51a29934d3). Start from authorized main after checking its delta against this SHA. PR #34 integrated the product stack. Do not reapply historical branches. [Linux evidence](https://github.com/vanasperena-ux/nukmiris/tree/b42ba643d3303a315721028cadc01dea251e7f67/docs/product/evidence/r0-integration-validation) records 1,089 legacy, 993 core, 54 runtime (two native skips), four capacity and seven Chromium passes. [Native record](evidence/r0-integration/WINDOWS-ACCEPTANCE.md) identifies the seven Edge passes at the harness SHA and accepted TEMP residue. Preserve manual coherent backup/inert restore and the [availability limitation](R0-FINAL-READINESS.md). Prior evidence cannot certify R1.

**Proposed authorization unit** — R1.1 only, three dependent draft PRs A → B → C in vnext, each reviewed before building the next dependent candidate. Objective: provisioned synthetic owner signs in, resumes setup and maintains Mi negocio. Staff can request access and only approved linked staff see assigned work. Prove mobile feasibility and account isolation before extending booking behavior. All external identity, recovery delivery, calendar and messaging operations remain synthetic. No new cloud, paid services, public endpoints or production credentials.

### A — Characterization and device feasibility • 3–5 engineering days

- Pin source and evidence, build a disposable two-tenant fixture from accepted 013 state. Include overlapping names across tenants, linked and unlinked staff, immutable booked terms, pending and confirmed reminders, revoked permission, held conversation, ACTIVE and UNKNOWN work. Capture stable IDs, revisions, ranges, attempts, seals, permissions and history.
- Proposed paths: `test/support/r1-baseline.ts`, `local/r1-upgrade.test.mjs`, browser fixture tests. Exercise backup, failed migration rollback and inert restore. No product changes needed for this characterization.
- Establish the owner's target OS, browser/version and install path. Use a non-sensitive local shell probe on a supported secure origin. Evaluate device loopback forwarding where supported, otherwise separately reviewed trusted local HTTPS. Preserve [loopback and private fixture controls](../../vnext/local/booking-worker.mjs#L18-L40). Never expose the fixture to a phone network. Block a mobile claim if the route cannot be proven. No public tunnels.
- Exit with reproducible baseline checks, negative fixture access tests and device feasibility disposition. No claim that a shell probe proves application installation.

### B — Accounts and authorization • 7–11 engineering days

- Proposed files: `src/domain/authorization.ts`, `src/application/account-access.ts`, `local/synthetic-identity.mjs`, `local/booking-worker.mjs`, `src/infrastructure/postgres/migrations/014-accounts-memberships.sql`, `test/r1-access.test.ts`, `local/r1-access.test.mjs`. Update both fixture migration lists and stopped upgrade path.
- Scope: pre-provision business and owner. Separate account, identity, membership and optional employee link. Owner may provide services. Appointment assignment requires no account. Staff sign up independently. A scoped single-use invitation creates a pending request only. Owner explicitly links the existing employee and approves. Reject duplicate, foreign, expired or revoked claims atomically. Denied, pending or revoked accounts receive no tenant records.
- Application routes: /api/auth/*, /api/me, /api/join/*, /api/owner/access/* and assigned appointment reads. Never mint application owner authority from the fixture cookie, submitted role or business ID. Keep customer, operator, fault, clock, persona, backup and browser-test routes in their isolated fixture context. Enforce tenant and permission checks on lists, counts, object reads, writes, audit and error paths. Recheck current assignment and membership at mutation. Use minimal employee projections. No notes, directory, other schedules, pricing changes or administration. Manager/Receptionist reserved. Outcome writes follow in R1.2.
- Use built-in salted scrypt with reviewed resource settings and bounded attempts, random opaque server sessions, HttpOnly SameSite cookies, Secure on HTTPS, CSRF/origin validation, rotation and immediate revocation. Use single-use random secrets stored as digests, scoped to purpose and intended account or business. Joining lasts up to 24 h to allow asynchronous staff enrollment with owner approval still mandatory. Recovery lasts 15 min to limit exposure because it can change credentials directly. Check expiry and consumption transactionally. Revoke previous tokens on reissue and sessions after reset. Return uniform recovery responses. Test-only mailbox outside ordinary APIs. Redact secrets and personal details from logs.
- Synthetic Google adapter binds issuer and subject, validates intended audience, state, nonce, expiry and replay, exercises denial and collision. Require authenticated proof to link identities. Never link by matching email alone. Label the adapter “Continuar con Google · Simulación”. No actual Google account, SDK, live OAuth, recovery mail or provider call. Production redirect configuration, credentials, external verification and delivery require later authorization.

### C — Mobile application and Mi negocio • 5–9 engineering days

- Proposed files: `local/web/owner.{html,js,css}`, `local/web/manifest.webmanifest`, local icons, setup and Spanish copy modules, `src/application/business-profile.ts`, `local/booking-worker.mjs`, `src/infrastructure/postgres/migrations/015-business-profile.sql`, `test/r1-profile.test.ts`, `local/r1-browser.mjs`. Reserve subsequent migration numbers in delivery order. This supersedes provisional numbering in the initial assessment.
- After login open Inicio with real scoped data or honest setup/empty state. Keep incomplete modules unavailable. Employee opens Mis citas. Owner path: Mi negocio → Horarios → Guardar y continuar después → Revisar. Resume after restart. Settings return via Más → Configuración → Mi negocio. Provide the optional import step when R1.5 is available. Do not simulate successful imports. Do not mark setup complete for automated booking without valid business hours.
- Proposed owner GET/POST /api/owner/profile with expected revision and stable request ID. Store progress and profile in tenant-scoped rows, preserve existing business and catalog IDs. Required commercial name, IANA timezone, currency (new MXN), opening hours before automation. Optional category, logo, address, Maps link, public phone, email and website. Keep WhatsApp integration number distinct and inert. Validate local raster logo size/type, safe web URLs without fetching them, country-aware phones and email. Keep assets private and included in coherent backup. No Maps lookup or credential change.
- Use the existing catalog timezone and a single shared business hours source, initialized from the active profile. Both read and commit must respect the same revision and hours. Never reinterpret booked instants or silently convert prices. Preserve historic currency and buffers. For incompatible existing data, surface an actionable conflict before saving. Limit editing to safe changes until dependent checks pass. Do not claim AT-31 complete while a required edit is blocked. Validate R0 name use without expanding customer-facing copy.
- Support modern mobile browsers, installed standalone launch and desktop. Keep translations as keyed Spanish strings. No offline/push, caching of private responses or new frontend stack. Test sign-out and revoked sessions after relaunch.

## R1.1 candidate gates

| Gate | Required evidence |
|---|---|
| A | Disposable R0 comparison, no baseline writes, reproducible backup and recovery checks, device path and constraints documented |
| B | AT-03, 04, access portion of 05 and 26. Two tenants, forged identifiers, old fixture credentials, denied roles and revoked sessions disclose zero protected records. Exactly one redemption succeeds under contention. No secrets in logs. Independent security review before acceptance |
| C | AT-01, 02, 05, 29 and 31 scoped to delivered surfaces. Resume after restart, shared hours, valid and invalid profiles, role-filtered data, phone installation/standalone evidence and desktop walkthrough. No fabricated counts. Record actual device or leave native acceptance pending |
| Integrated | AT-27–28 on exact candidate SHA. Full legacy, vNext, runtime, capacity, typecheck, scope, smoke, Chromium and native Windows/Edge evidence. Record commands, raw results, skips, cleanup, limitations and reviewed deltas. Zero unapproved provider calls, lost protected identities or duplicate effects |

Remaining AT-02 counts/attention, AT-05 outcome writes, AT-29 complete journey, AT-31 scheduling integration and optional import must be proven in dependent increments. Do not mark partially covered scenarios complete. Independent Claude disposition and owner acceptance are distinct gates.

**Upgrade and recovery.** Extend [upgrade.mjs](../../vnext/local/upgrade.mjs), [runtime fixture](../../vnext/local/fixture.mjs) and [test fixture](../../vnext/test/support/postgres-fixture.ts) together. Keep 001–013 immutable. Verify schema and instance, stop writers, take and verify [coherent backup](../../vnext/local/coherent-backup.mjs), apply additive transactional migrations with tenant keys, RLS and least privilege. Compare fixture identities and protected state, repeat upgrade as a no-op, then test restart and isolated inert restore. Invalidate restored application sessions and tokens. On failure roll back before activation. After new writes preserve both histories and reconcile committed/UNKNOWN work before forward repair or any separately authorized activation. Never replay or discard an uncertain operation.

**Effort.** R1.1 totals 15–25 focused engineering days for one experienced engineer assuming working local PostgreSQL, existing browser harness, one supported native device and no live integrations. C includes additional profile validation relative to the preliminary estimate. Allow 62–98 days for all R1 if downstream estimates hold. Re-estimate after A/B evidence and explicit consent integration review. Review queues, owner walkthrough scheduling and provider onboarding are excluded. No date commitment.

## Downstream implementation contracts

### Lead time implementation proposal

In Configuración → Reservas show **Anticipación mínima** with Sin mínimo, 30 minutos, 1 hora, 2 horas, 24 horas and Personalizada → amount + Horas/Días. Separately display **Intervalo de inicio** 15/30/60 min, default 30. For example 1,5 horas gives 90 minutes of notice and never changes the grid.

For technical review propose exact decimal parsing with comma or point, hours × 60 or elapsed days × 1,440, stored once as integer minutes. Reject negatives, non-finite or malformed input, overflow and fractional minutes with a clear explanation. No silent rounding or clamping. Zero maps to Sin mínimo. Proposed numeric bound 0 ≤ minutes < 525,600 (365 × 1,440), since a positive-duration booking cannot fit at the horizon itself. This is a validation proposal, not an additional approved preset list. Show an availability warning for long lead times. Check the actual timezone-aware R0 horizon separately since local days can vary with DST. Do not extend the horizon by starting it at the lead threshold.

Use server time at offer and commit. Require destination ≥ now + lead, independently enforce future and execution safeguards. Round eligible starts up to the local-clock grid, including nonaligned shifts. Validate duration plus buffer, business and staff hours, conflicts, blocks, exceptions and qualification. Keep the original before-start rule and the R0 two-second execution guard distinct from commercial notice. Preserve [30/15/3/365 search and single 1,000 ms budget](../../vnext/src/domain/availability.ts#L40-L68). Incomplete search remains held. No automatic alternate on timeout.

### Service and status constraints

[Catalog validation](../../vnext/src/application/service-catalog.ts#L9-L18) and [migration 010](../../vnext/src/infrastructure/postgres/migrations/010-services-employees.sql#L3-L8) support name 1–120 trimmed characters, optional description up to 1,000, duration 1–1,440 minutes, resolved buffer 0–1,440 minutes, price 0–999,999,999 integer minor units, three uppercase currency letters and service ID 1–100 ASCII letters, digits, underscore or hyphen. Retain these integrity bounds because TS and SQL already agree on the numeric ranges and zero pricing. A valid duration still must fit the operating window. Use null for inherited buffer and zero for explicit zero. Preserve immutable snapshots and distinguish assignment suggestions from [011 solo auto-qualification](../../vnext/src/infrastructure/postgres/migrations/011-solo-qualification-creation-only.sql). No historic rewrite. Store Completed/No-show separately from execution and attendance. Preserve RM1 response and schedule history, including cancellation and supersession.

### Communication decisions

Resolve each effective function as customer explicit ON/OFF else business default. Quick changes affect defaults only, report remaining exceptions. No emergency pause. For each of the eight self-service combinations, show Agendar una cita only when enabled. Show Reagendar / cancelar for both management functions, just Reagendar cita or Cancelar cita for one, neither for zero. Reminder state creates no menu item. Customer menus and direct commands obey their own switches, retain Hablar con alguien and one explanation then quiet handoff. Invalidate only affected uncommitted offers. Never reopen stale actions or abandon entered work.

For manual creation, require proven mutation and any effective ON. For manual move/cancel additionally require explicit owner Yes. Check recipient identity, purpose-specific consent, opt-out, channel, ordering and custody before enqueue and again at dispatch entry. No new automatic notification type for unrelated edits. Record suppression separately from mutation success. Example: “Cita guardada sin aviso. Las cuatro automatizaciones de este cliente están desactivadas.” Use synthetic labels and never equate acceptance with delivery.

[RM1 SQL](../../vnext/src/infrastructure/postgres/migrations/013-local-reminder-parity.sql) checks business configuration at enrollment, due enumeration and eligibility. Use effective reminder policy throughout, with fixture readiness independent. Keep 7-day/24-hour/22-hour/2-hour stages. Follow-up requires exact delivered/read unanswered confirmation. Preserve valid correlated attendance and withdrawal, future eligible stages only on re-enable, no retroactive enrollment or burst. In human mode admit only narrowly validated safety paths, retaining quiet ordinary support. Never grant rescheduling from a prior button when disabled. AT-30 requires contact-scoped explicit synthetic WhatsApp or owner-recorded in-person evidence, source/time/scope/actor, withdrawal history, no inference from import or booking, no transfer on number change and no employee capture.

## Independent Claude review request

Review this plan only against the pinned executable, linked tests, latest five planning documents and all 22 decisions. Return GO, CONDITIONAL GO or NO GO for R1.1 with file/line evidence, blockers versus nonblockers, smallest remedies and missing tests. Verify authority isolation including legacy routes, session/link/recovery security and expiry rationale, secure phone access, shared hours and immutable booking terms, migration and restore. Challenge lead precision, horizon and DST semantics, owner/customer races, all 16 effective masks, consent, RM1, UNKNOWN custody and deferred gates. Check that later work is not being counted as delivered. Favor the existing runtime and synthetic adapters. No implementation, external accounts, messages, merge, provider access or deployment. Owner decides whether to authorize R1.1 separately.
