# NukMiris R1.1 implementation proposal and independent review handoff

**v1.8 · α accepted and β implementation authorized**

The owner formally accepted [3fc6d16](evidence/r1-1-alpha/WINDOWS.md) and approved the [v1.7 proposal at e041d63](https://github.com/vanasperena-ux/nukmiris/blob/e041d636eeae157f8cd403cb0aed2e62cee733c5/docs/product/R1-PLANNING-HANDOFF.md) including B-1–3 and N-1–3. Proceed in order with focused independent Claude review before dependent work. Stop at each review and final acceptance gate. Keep the [owner feedback](R1-ALPHA-OWNER-FEEDBACK.md) allocations. No automatic merges or device, trust, network or live-provider changes.

[Requirements](R1-FUNCTIONAL-REQUIREMENTS.md) · [Register](NUKMIRIS_FEATURE_REGISTER.md) · [Roadmap](RELEASE_ROADMAP.md) · [Acceptance](R1-ACCEPTANCE-PLAN.md)

**Current stop.** [PR 1 GO](evidence/r1-1-beta-1/REVIEW.md) and [PR 2 focused GO](https://github.com/vanasperena-ux/nukmiris/pull/38#issuecomment-8287477405) authorize the reviewed dependency chain. [Draft PR 3](https://github.com/vanasperena-ux/nukmiris/pull/39) at [2f98b21](https://github.com/vanasperena-ux/nukmiris/commit/2f98b213a014aad5acfcdd51575a4f2cd19e9621) awaits [focused smoke review](evidence/r1-1-beta-3/SMOKE.md). [Claude’s conditional GO](https://github.com/vanasperena-ux/nukmiris/pull/39#issuecomment-8289664151) closed parity and N-1/N-2 on 7cec6d8. Record explicit owner acknowledgement of both R0 test-only edits before final acceptance. [Portable results and matrix](evidence/r1-1-beta-3/README.md) · [Pending integrated Windows 11/Edge walkthrough](evidence/r1-1-beta-3/WINDOWS.md). No final acceptance, merges or device authorization.

## Decision record

All 15 allocations and all 31 scenarios remain. The subsequent owner walkthrough supersedes the original four-tab navigation and refines service picker, price toggle, consent; see amendment for all feedback and proposed allocation. The owner's clarifications A and B supersede the preliminary minute list and the proposed same-function gate on manual notices. Technical proposals below go to independent review. Reopen product decisions only if a genuine conflict or material limitation emerges.

| Owner decision | Binding result or review condition | Spec / AT |
|---|---|---|
| 1 | Agenda (integrates Inicio), Clientes, Más; follow-up owner amendment supersedes original four-tab decision | §2 / 01–02 |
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

## Step 0 — Owner resolutions

The owner accepted [Claude's conditional GO](https://github.com/vanasperena-ux/nukmiris/pull/35#issuecomment-7897041560) on [a883aab](https://github.com/vanasperena-ux/nukmiris/commit/a883aab61271cb5dd2807794756e5b59f9d8ec80). This supersedes A/B/C. The initial authorization covered α and was subsequently extended as recorded above. Preserve the R0 tag. No merge, deployment, live providers, real data or β authorization.

### B1 — Separate listeners

The table describes the α baseline. PR 1 must extend this inventory under B-3 below. The hyphenated B-1 to B-3 are the focused review additions, distinct from the earlier B1–B4 architecture conditions.

Use an independent application listener in the local worker, strict origin/host checks, distinct credentials, no fallback router. Keep the R0 harness intact. Cookies are not port-isolated. Separate hosts or scope app cookies by path and never accept fixture grants in the app. Test an exhaustive allowlist and unknown routes on both ports.

| Interface | Permitted surface |
|---|---|
| App public | Static sign-in shell, manifest, icons, CSS/modules and bounded password login |
| App authenticated | Session/logout, current owner's overview, Citas/history, Servicios, Equipo and consent evidence. No submitted tenant selector |
| Fixture only | R0 web pages, health and stop/crash, private token exchange, business/persona/session and owner grants, fixture owner catalog/appointments/save/reminders including advance/template/receipt, state, message, appointment, fault and capacity |
| Local CLI only | Provision, revoke, migration, backup, inert restore and operator lifecycle |

### B2 — Authentication boundary

Global account, credential, identity (issuer/subject) and session live in a private schema. Future recovery uses it too. No tenant, worker or PUBLIC grants. A dedicated wp1_auth login executes only narrow fixed-search-path SECURITY DEFINER functions. Re-read session, membership, business and role for every read and write before using the existing tenant unit of work. Membership and later invitations, requests, setup and profile use forced scoped RLS. Protect the last owner and unique account linkage per business/employee. Never grant rights from UI claims or email matches.

Use salted self-describing Node scrypt (N=131072, r=8, p=1, explicit memory limit), bounded parallelism and attempts, generic errors, digest-only opaque sessions, login rotation, HttpOnly SameSite and origin checks. Use 30-day absolute and 14-day idle expiry. Revoke on logout, operator revocation, password change, restore and future role change. Rotate on privilege changes. No secrets in logs. Use secure host cookies on future HTTPS.

### B3 — Existing data contract

In β preserve effective timezones and reject timezone changes with non-cancelled future appointments. Business currency defaults new services. Reject incompatible active-service currency changes with actionable feedback. Never convert existing terms. Derive the per-day opening envelope from existing employee periods, mark existing schedules customized and retain current effective availability. Surface inconsistencies, never silently repair. Capture hours in Mi negocio with “Se aplicará a la disponibilidad en la próxima versión”. Enforcement and completion of AT-31 follow in R1.2. Prove pre/post migration offer equality independently of subsequent intentional edits.

### B4 — Device gates

Use desktop evidence while preparing the [separate transport review](R1-1-MOBILE-TRANSPORT.md). Evaluate Android USB-only localhost and iPhone app-only HTTPS separately. Both require independent security review and explicit authorization before any device connection or network or trust change. Keep desktop listeners on loopback. Require native install, standalone sign-in, relaunch, expiry, logout and revocation on each approved route. Retain integrated Windows 11/Edge acceptance.

## R1.1 candidate gates

- **α — authenticated owner application.** One Draft PR. Shared migration manifest and 014 ledger, verified 013 adoption, restricted auth, CLI provisioning and revocation. Reuse existing vanilla screens and native modules, keyed Spanish strings, real counts/empty state, installed-app foundation. No framework, offline cache or push. Test the password portion of AT-03, owner portions of 01/02/26, runtime isolation, credential crossover, upgrade/restore subset of 27, responsive shell, relevant portable regressions and focused Claude security review. No staff access or later scheduling changes.
- **β — authorized in order.** Synthetic Google, synthetic mailbox recovery (15 min because it changes credentials), employee-card scoped random single-use joining links (at least 128 bits, 24 h because approval remains required), approval and explicit linkage, minimal assigned reads. Store only digests, throttle and consume transactionally. No short typed codes. Suspend assigned access on staff deactivation, inform owner and test reactivation without restoring revoked grants. Migration 015 contains the authentication correction. Use subsequent migrations for membership, Mi negocio and resumable setup. Test AT-03 remainder, 04, 05 access and delivered portions of 01/02/29/31. Run integrated AT-27/28 including the full native Windows/Edge gate once at β. Both native phone passes and independent integrated review required before R1.1 acceptance.
- **Later.** R1.2 adds outcome writes, consent history, business hours enforcement and clock grid. R1.3 implements automation and customer flows. Measure capacity against the 1,000 ms budget in both increments and investigate new holds. R1.4 completes integrated Agenda operational views and manual commands. See α owner amendment for proposed catalog/consent/picker phase mapping and explicit UX follow-up approval gate. R1.5 integrates import and complete journey. No partial AT is a release pass.

Keep 001–015 files immutable after application. Share ordered manifest and checksums across fresh runtime, test provisioning and upgrade. Reject unknown fingerprints or divergent ledger. Take a verified coherent backup with writers stopped. Apply numbered migrations transactionally. Replace existing functions only through subsequent numbered migrations, including RM1. On failure roll back, preserve evidence, never reactivate or replay uncertain work. Restore into an isolated inert profile and invalidate sessions.

## Approved β implementation sequence

[Claude’s focused review](https://github.com/vanasperena-ux/nukmiris/pull/36#issuecomment-7932704816) examined [3fc6d16c3649466db30e21f9750eea3e0f667dd7](https://github.com/vanasperena-ux/nukmiris/commit/3fc6d16c3649466db30e21f9750eea3e0f667dd7). F-01 and F-07 are closed, F-02 and F-03 corrected, and the [regression record](evidence/r1-1-alpha/README.md) accepted for this scope. No new code defect was reported. The review gives conditional GO for α acceptance and for the three β PRs.

| Condition | Current decision | Evidence still needed |
|---|---|---|
| A-1 | **Passed.** [Owner PowerShell result](evidence/r1-1-alpha/WINDOWS.md) on 3fc6d16, including verified backup and default startup without workaround. | Integrated Windows 11/Edge at the end of β only. |
| B-1 | **Closed in design.** PR 1 binds one membership or restricts an unbound session to four operations. | SQL and HTTP scope, rotation, isolation and expiry tests below. |
| B-2 | **Closed in design.** Fragment delivery, immediate removal and POST exchange only. | Confidentiality, refusal and single-use tests below. |
| B-3 | **Closed in design.** Operator-only mailbox and Google simulator with separate inventories. | Exhaustive authority and route tests below. |
| Phones | **Blocked pending separate review and authorization.** | Approved transport plan, isolated preflight, then actual device evidence and teardown. |

These design decisions precede PR 1. The owner authorized implementation in sequence. Do not start PR 2 before focused independent Claude review of PR 1, or PR 3 before the corresponding PR 2 review. The integrated review and final owner gates remain. All 22 product decisions, 15 NM allocations and AT-01–31 remain. The allocation below supersedes earlier timing suggestions for the Agenda merge.

### Delivery sequence after authorization

| PR | Proposed change boundary | Exit gate before dependent work |
|---|---|---|
| 1 · access | Next numbered migration after 015 and manifest, auth functions and session schema, owner administration, application and fixture inventories, staff registration and assigned reads, synthetic identity and recovery. | AT-03 remainder, AT-04, access portion of AT-05 and AT-26. Verify B-1–3, N-1–3, grants, guarded R0/014/015 upgrades, rollback, restore and cross-tenant denial. |
| 2 · business setup | Subsequent profile and progress migration, tenant-scoped profile operations and shared setup/settings forms. Depends on PR 1 authorization and migration ledger. | B3 offer and snapshot equality, resumable setup, owner-only reads and writes, delivered AT-01/02/31 portions. |
| 3 · presentation and integration | Approved shell and Spanish copy only, installed-app behavior, integration tests and evidence. Depends on the two preceding interfaces. | AT-26, integrated AT-27/28 including Windows 11/Edge, delivered AT-29 portions and native phone checks after the separate device gate. Record remaining scenario coverage explicitly. |

Keep each PR independently reviewable. Run the corresponding migration and failure cases on disposable synthetic profiles. Preserve attendance receipts, UNKNOWN holds and idempotency. Do not reopen service order, automation, consent, scheduling or Agenda scope in these PRs.

### Proposed β PR 1 · identity, membership and employee access

**Data model.** Start after migration 015. Add subsequent numbered migrations in dependency order. Keep account, issuer identities, local credentials, sessions and recovery in auth. Add EMPLOYEE to the fixed role check. Only Owner and Employee can be active. Keep the protected last owner and existing owner uniqueness. A business may schedule an employee without an account. An owner can also provide services. Do not infer an account link from names, phone numbers or email.

Require a non-null composite business and employee reference for employee memberships. Keep one account membership per business and one user per employee card. Keep historical approval and revocation events even when a binding is replaced. Joining invitations, requests, memberships and employee data use forced tenant RLS. Before approval a restricted function may accept a token and return a generic status, without exposing business records. Every tenant operation requires a bound session. An authenticated staff account may have no membership yet. Never infer a tenant from the first matching row. Recheck session digest, expiry, account, business, membership state, role and linked staff status on every read and write. Keep SQL definer privileges narrow and search paths fixed. No login role may accept a client-supplied role or mint a session from public identity data.

#### B-1 · Explicit session binding and restricted staff access

Add nullable `auth.session.membership_id` in the first new migration. Enforce a composite foreign key from the session’s membership and account to a unique pair on `core.membership(id, account_id)`. Retain the account foreign key. NULL means authenticated but unbound, never global access. Backfill existing owner sessions only from a unique, enabled, approved owner account and active business. Revoke rows without a provable binding. Preserve their original timestamps on backfill. Test under forced tenant RLS and inspect effective grants. Replace the 014 resolver and 015 issuance logic through the numbered migration only, preserving the F-01 proof check. Test an injected failure before commit and restore into an inert profile.

- **Issue.** Require password or verified identity proof. A staff account with no approved membership can receive only an unbound session. With several eligible memberships require an explicit choice among server-issued, account-scoped opaque handles. Keep the existing single eligible owner path. Reject raw tenant or role claims.
- **Resolve.** `auth.resolve()` returns at most one row. Join the selected membership by both membership ID and account ID. An unbound result has no business, role or employee. Missing, disabled, revoked or stale bindings fail closed with no fallback. Derive tenant, role and employee entirely from current server state. Recheck on every request and immediately before protected changes.
- **Unbound allowlist.** Allow exactly `me`, `join`, `request status` and `logout` in both the listener and restricted SQL functions. Return only the caller’s minimal identity, opaque choices for their own approved memberships and generic status of their own requests. No business records, employee directory or other applicants. A valid unbound session gets HTTP 403 on every tenant route, including reads. Missing or invalid sessions get 401. Public authentication endpoints never use an unbound ticket as proof of authority.
- **Bind and switch.** Use an explicit CSRF-protected POST under `join` for selection of an already approved membership. Redeeming an invite creates only a pending request. Polling status never grants access. A bound user can explicitly switch with the same selection operation. Check the current ticket and target under lock, including ownership, live approval, business and staff state. In one transaction invalidate the old digest and issue a fresh random ticket digest for the selected membership. Rotate CSRF, set the new cookie only after commit, clear old tenant views and deny stale tabs. Never mutate an existing ticket into a stronger session.
- **N-3 · absolute expiry.** Carry the original `issued_at` through bind, switch and other rotations within a login. Check expiry before rotating. Cap cookie lifetime at the remaining absolute lifetime. Valid activity may refresh `last_seen`. Expire at 14 idle days or 30 days from original issuance, whichever arrives first. Only fresh authentication can start a new absolute window.

**Proof required.** Exercise zero, one and two memberships, including different roles and staff IDs. Select A, require exactly A and deny B’s IDs. Switch to B and require exactly B, the old ticket and CSRF unusable. Probe every tenant route unbound and repeat directly through the restricted SQL role. Assert zero disclosure or change. Race two binds and revocation against selection. At most one rotation wins and revoked access cannot survive. Use a fixed clock with recent activity to bind and switch just before day 30, reject at day 30 and separately test exactly 14 idle days.

#### Membership lifecycle

| State or operation | Server rule |
|---|---|
| Independent employee registration | Local or synthetic Google identity can request access. No implicit tenant membership. |
| Invite and request | Owner selects an existing employee card. Issue at least 128 random bits, scoped to tenant and card. Store only a digest. Expire at 24 hours. Consume once to create a pending request in one transaction. A pending request grants no access. |
| Approval | Current owner revalidates business, employee, request and exact account. Require active staff, enforce uniqueness under concurrency and record actor and time. Revoke competing invites. Require a fresh bound ticket after approval through the explicit rotation above. |
| Denial, unlinking or revocation | Invalidate grants and sessions transactionally. Deny the next read and write, including stale tabs. Require a fresh request for renewed access. Do not delete appointment history. |
| Employee deactivation | Suspend linked access, revoke sessions and pending invitations, inform the owner and retain bookings. Reactivating a schedule does not silently reinstate access. Explicit owner reapproval of the same account is required. Each replacement gets a new card. Preserve every historical association. |
| Owner | Full permitted tenant administration, including staff linkage, catalog, consent and settings. Keep last-owner protection. No impersonation or arbitrary tenant selector. |
| Employee | New database projection scoped by business and current linked employee. Only assigned appointments and associated customer details including the permitted WhatsApp number. No other calendars, directory, private notes, settings, services administration, consent or self-managed hours. Completed/No-show on own assigned appointments only after end belongs to R1.2. Only the owner can correct an outcome with audit. |

Update the 014 owner-only trigger through a numbered change that permits employee lifecycle updates while preserving last-owner and owner-transfer restrictions. Extend session resolution with role, membership and linked employee ID. Use dedicated assigned queries and server authorization for reads as well as mutations. Test reassignment between read and submit, guessed IDs, denial after suspension and transaction races. Keep fixture and operator authority outside accounts.

**Synthetic identity.** Use a local test issuer separate from live Google. The immutable key is (issuer, subject). Validate the synthetic assertion against the configured issuer, audience, expiry, server-created state and single-use nonce. Use the local test adapter and synthetic keys only. Map an existing binding directly. An unbound staff identity starts without business access. Linking requires recent authenticated proof of the first account and fresh proof of the second identity. Reject email-only matches, account collisions, replay and unlinking the last sign-in method. Enforce uniqueness atomically and audit, rotate or revoke sessions on changes. The login role must have no generic identity-to-session function. Require a fresh proof even when the subject is known.

**N-1 · limited proof boundary.** Verify the synthetic assertion in Node. Use one table of short-lived proofs and a restricted definer function for a separate verifier credential to write a single-use digest bound to account, issuer, subject, purpose and the initiating browser challenge. Consume it atomically inside issuance or linking. The login role cannot create or read proof rows. Reject a known subject alone, wrong audience or purpose, cross-browser reuse, stale proof and parallel redemption. A stolen login-role credential alone cannot manufacture this proof. The same process holds both credentials, so process compromise remains outside this protection. No external identity service or production infrastructure.

The simulator proves local validation, identity binding and rejection behavior only. A real Google flow needs separate owner authorization, approved registration and callback origins, reviewed authorization-code handling with PKCE and provider key verification. PWA installation gives no provider authority. Neither the simulator nor browser installation proves live Google consent or real mailbox delivery.

**Recovery.** Return a uniform response and rate-limit by request source and account. Deliver an opaque random token to the isolated synthetic mailbox only. Store a digest scoped to account, credential version and purpose. Expire at 15 minutes because reset changes a credential. In one transaction require current version, consume once, update the salted password, invalidate other reset tokens and revoke all sessions. Require fresh login. Never log raw tokens or promote a membership. Test expiry exactly at the boundary, wrong-purpose use, two simultaneous redemptions, replay after reset and disabled accounts. Joining has a longer lifetime because human approval is still required.

#### B-2 · Confidential join and recovery transport

Use `/#join=…` and `/#reset=…` on the exact app origin. Tokens are opaque, revocable and purpose-bound. Retain 24-hour joining with owner approval and 15-minute recovery with session revocation. Never place a token in a path, query, redirect, cookie or analytics event.

1. Serve the initial shell directly with no redirect. The browser omits the fragment from the HTTP request. Before loading optional resources, read one well-formed token into transient memory and immediately replace the history entry with the clean path using `history.replaceState`. Reject duplicates and mixed purposes. No persistent storage, service-worker cache, console output or third-party scripts. If state is lost, reopen the original link.
2. Exchange only by explicit same-origin JSON POST in the body. Join requires the authenticated applicant and session CSRF. Reset requires a short-lived browser challenge and origin/CSRF validation before committing the new credential. Validate before atomic consumption, throttle and deny replay. GET, link previews and reloads have no effect. Clear transient values after use, cancellation or navigation.
3. Send `Referrer-Policy: no-referrer` and `Cache-Control: no-store` on every app response including shell, assets, errors and redirects if any. Suppress body logging at every layer, including database parameters, debug traces, access logs, exception reporting and test artifacts. Scrub the fragment even on errors. Possession of the original link remains sensitive.
4. Use unique synthetic sentinel tokens for success, expired, rejected, replay and interrupted flows. Require zero raw or encoded matches in request lines, server logs, Referer headers, exchange responses, stored URLs after cleanup, Back navigation or saved artifacts. Separate the one-time authorized link display from redemption. Inspect the designated POST in memory only. Omit raw targets from error logs even when rejecting a path or query. Verify headers on success and failure, wrong origin, wrong purpose, query/path rejection using separate invalid inputs, duplicate fragments, scanner GET and two competing submissions. Exactly one valid redemption may commit.

#### B-3 · Operator-only simulation and route inventory

Extend the original B1 test in `vnext/local/owner.test.mjs` with an independently enumerated list of allowed method/path pairs per surface. The names below are proposed for PR 1. Require exact equality with registered handlers, including static assets. Any unclassified addition fails the test.

| Surface | Proposed operations and limits |
|---|---|
| Application public | Existing assets and password login, staff registration, recovery request and reset POSTs, start and finish a browser-bound synthetic sign-in challenge. Show only the user-facing sign-in action and generic waiting/result state. |
| Application unbound | GET /app/me, POST /app/join, GET /app/request-status, POST /app/logout only. SQL mirrors the four operations. |
| Application bound | Session controls, authorized selection, linking with fresh proof, owner-only invitations and approval, assigned staff reads or existing owner routes according to role. No mailbox, assertion minting, persona chooser or simulation controls. |
| Operator fixture only | Keep the existing R0 inventory. Add GET /fixture/mailbox, GET /fixture/google and POST /fixture/google/decide on numeric loopback 3077 with operator authority, or implement them exclusively in CLI and register no HTTP equivalents. No shared assets or fallback route on the app. |
| Any future phone route | App inventory only. No operator or fixture handlers, redirects to 3077, mailbox contents, simulator UI or provider credentials. |

The operator handles the synthetic message or approves the test challenge locally. Only the browser-bound result may complete login. Never forward the fixture or share its grants with the app. Keep recovery links out of routine app responses and logs.

**Inventory tests.** Traverse every operator method/path and its assets on the app and proposed phone handler with anonymous, unbound, owner, employee and fixture credentials. Require 404 for absent handlers or earlier 403 for forbidden authority, zero content or state changes and no redirect to operator UI. Test wrong verbs, unknown paths, encoded aliases and credential crossover both ways. On the fixture, deny app cookies and unauthenticated access, then prove the authorized operator path succeeds. For CLI-only controls assert absence on every HTTP surface. Exercise phone handler inventories locally before any device test. Repeat over each independently approved transport later.

### Proposed β PR 2 · Mi negocio and resumable setup

**N-2 · onboarding scope.** Owners remain CLI-provisioned in R1.1. Guided setup starts only after provisioning and authenticated owner access to an existing business. No web tenant creation, owner signup, subscription or billing. Independent employee registration does not provision a business. Test that a staff or unbound login cannot create a tenant, claim ownership or start setup.

Provide owner-only setup and **Configuración → Mi negocio** using the same profile and validation. Save progress per business and resume after restart. Require the commercial name, effective timezone and currency. Capture opening hours in setup and require them before automated booking. Optional category, logo, address, map link, phone, email and site remain data fields. Keep the integration WhatsApp number separate. No external lookup or channel activation. Import remains optional and deferred until R1.5.

For existing profiles, preflight effective zone, active currencies, existing staff intervals and future commitments. Report conflicts with affected records and actionable corrections. Never silently normalize incompatible data. Derive each weekday envelope from the earliest opening and latest closing, with no hours on an empty day. Preserve employee breaks, absences and split schedules as customized. Compare the same fixed-clock offers and all existing appointment terms before and after migration. A changed offer is a blocker. Use MXN for new businesses unless configured otherwise. Preserve the effective currency for existing services, reject incompatible active-service currencies and never convert prices. Prevent timezone edits with future non-cancelled appointments. Reject ambiguous or missing local instants. Capture business hours now and enforce the outer booking limit in R1.2. No premature claim of complete AT-31.

Keep the familiar R0 views and Spanish labels. The β proposal includes only small presentation changes listed below. Keep current Inicio and Agenda separate until the R1.4 redesign. Never display unavailable counts or unfinished functions.

### R1.2 handoff · NM-060 and AT-08/31

- **β2-03 · New employee schedules.** Migration 017 defaults customized to true, including newly created cards. Keep migrated employee intervals, breaks and split shifts customized. When inheritance is activated, explicitly initialize new cards to inherit business hours through catalog creation or a subsequent migration. Verify new inherited, new custom and migrated custom schedules through edits and restart. Do not change 017 or reset existing cards.
- **β2-04 · Initial opening envelope.** The proposed hours in “Revisa el horario” include inactive cards. The owner can edit them and they do not constrain R1.1 bookings. Before R1.2 enforcement, flag days widened solely by inactive cards for owner review. Test inactive-only days, wider inactive shifts, reactivation and confirmed hours. Never overwrite confirmed hours, qualify an inactive employee or move booked appointments automatically.

### Independent mobile transport review before any connection

[Transport assessment and security review checklist](R1-1-MOBILE-TRANSPORT.md) covers the proposed one-port Android USB localhost route, restricted HTTPS fallback and iPhone Personal Hotspot option. None is authorized. Require a reviewed cookie and origin boundary, verification of fixture exclusion, a negative test from an isolated second client, and a teardown plan. No public tunnel. No device, certificate, listener, firewall or network changes under this handoff. Fail closed if iPhone hostname resolution, root constraints or Android cookie isolation cannot be demonstrated.

### β PR 3 · bounded presentation and integration

The owner explicitly approved the β items below for PR 3, including the larger centered name, N logo, favicon, dynamic “N – Business Name” title, accessible icons, logout under Más → Mi cuenta, simpler menu labels, Agregar, short Guardar and clear feedback. Keep explicit saves. No external logo link until an official URL is approved. No early merge of the dashboard and calendar. Retain the current appointment and consent functions until their replacements are accepted.

| Feedback | Proposed allocation | Acceptance focus |
|---|---|---|
| UX-001–002 | β short Guardar labels and save feedback. Autosave remains a proposal. | Atomic edits for prices, schedules, creation, deactivation and consent. No partial success. |
| UX-003–005 | R1.2 schedule editing. “Agregar horario”, “No trabaja” and accessible copy are proposals. | Preserve split periods, inheritance, exceptions, outer limits and explicit confirmation of copied days. |
| UX-006, 010–012, 015–016, 021 | β PR 3 approved. Más → Mi cuenta → Cerrar sesión, centered business name, N logo, favicon, accessible icons, concise Más labels and + Agregar, dynamic title. | Expose available actions only. Clear title and content on logout. No external link until an official URL is approved. |
| UX-007–009 | R1.2 customer directory, profile, owner-attested consent and withdrawal history. | En persona, Por mensaje de WhatsApp or Por teléfono, evidence, scoped number, time and actor. No inferred or transferred permission. |
| UX-013–014, 017–020 | R1.4 Agenda/Inicio merge, Agenda · Clientes · Más, weekday/date/Hoy, counts, chronological day/week/month, bounded refresh and stale/error recovery. | Use one business-local date across rows and counts. Distinguish booking, attendance, no response and attention. No overwritten drafts. |
| UX-022 | R1.3 empty synthetic chat until first customer input. | Preserve legitimate notices, attendance, opt-out and quiet support. |
| UX-023–026 | R1.2 persistent service order, append, drag and accessible actions, preview and price visibility. R1.3 customer picker and output. | One eligible service skips, two or three use direct replies, four or more show first two plus Más servicios. Shared bounded rendering and stable IDs. Test zero, 10+, long names, stale choices and both visibility settings. |
| RF-001 | R1.2 evidence model, R1.3 eligible synthetic post-booking opt-in. | Booking remains committed on Yes, No or silence. Reject stale or foreign responses, no repeated requests after refusal or withdrawal. Consent never overrides automation or safety. |
| UX-027 | R1.3 skip the redundant reschedule selector for exactly one eligible appointment. | Zero and multiple paths remain scoped. Preserve original staff, terms and appointment on failure. No cancellation shortcut without approval. |
| UX-028 | R1.2 availability characterization, R1.3 navigation investigation. | Closing at 14:00 with 90 minutes and zero buffer permits 12:30 as the last start. Current two-slot pages offer Más horarios until exhausted. Reproduce with a short service and a free 13:00. Reach each valid slot once. Assess quick suggestions with date selection, up to ten eligible times per page and safe back navigation. Typed input and Flows remain unapproved. |

R1.2 retains fixed 15/30/60 starts, default 30, lead, outcomes, qualification and eligibility foundations. R1.3 applies continuity then random eligible assignment in the customer flow. R1.4 adds manual automatic assignment and day operations. Keep the effective automation hierarchy below unchanged. R1.5 retains import and end-to-end acceptance. Passwordless OTP is outside R1.

### Negative authentication and listener gates

Repeat the correction regressions on each β identity method and protected route. Require denial with no side effects or leaked data for cross-site Fetch Metadata, duplicate session cookies, wrong JSON type, malformed or oversized bodies, numeric loopback Host on app POSTs, foreign origins, mismatched CSRF, fixture credentials, unknown routes and mixed tenant identifiers. Check both old and fresh passwords racing rotation, an admitted write racing sign-out, expiry during stalled work, stale login candidates and loss of a database connection. Verify that lookup output never authenticates and the login role cannot read verifiers, secrets or business tables. Require no unauthorized session after a failed transaction. Test denial, deactivation, reassignment and revocation on the very next read and write. Repeat AT-26 through both device routes after approval. Validate the login role's effective grants after each numbered migration.

## Downstream implementation contracts

### Lead time implementation proposal

In Configuración → Reservas show **Anticipación mínima** with Sin mínimo, 30 minutos, 1 hora, 2 horas, 24 horas and Personalizada → amount + Horas/Días. Separately display **Intervalo de inicio** 15/30/60 min, default 30. For example 1,5 horas gives 90 minutes of notice and never changes the grid.

For technical review propose exact decimal parsing with comma or point, hours × 60 or elapsed days × 1,440, stored once as integer minutes. Reject negatives, non-finite or malformed input, overflow and fractional minutes with a clear explanation. No silent rounding or clamping. Zero maps to Sin mínimo. Proposed numeric bound 0 ≤ minutes < 525,600 (365 × 1,440), since a positive-duration booking cannot fit at the horizon itself. This is a validation proposal, not an additional approved preset list. Show elapsed equivalents such as “2 días = 48 horas” across DST. Show an availability warning for long lead times. Check the actual timezone-aware R0 horizon separately since local days can vary with DST. Do not extend the horizon by starting it at the lead threshold.

Use server time at offer and commit. Require destination ≥ now + lead, independently enforce future and execution safeguards. Round eligible starts up to the local-clock grid, including nonaligned shifts. Validate duration plus buffer, business and staff hours, conflicts, blocks, exceptions and qualification. Keep the original before-start rule and the R0 two-second execution guard distinct from commercial notice. Preserve [30/15/3/365 search and single 1,000 ms budget](../../vnext/src/domain/availability.ts#L40-L68). Incomplete search remains held. No automatic alternate on timeout.

### Service and status constraints

[Catalog validation](../../vnext/src/application/service-catalog.ts#L9-L18) and [migration 010](../../vnext/src/infrastructure/postgres/migrations/010-services-employees.sql#L3-L8) support name 1–120 trimmed characters, optional description up to 1,000, duration 1–1,440 minutes, resolved buffer 0–1,440 minutes, price 0–999,999,999 integer minor units, three uppercase currency letters and service ID 1–100 ASCII letters, digits, underscore or hyphen. Retain these integrity bounds because TS and SQL already agree on the numeric ranges and zero pricing. A valid duration still must fit the operating window. Use null for inherited buffer and zero for explicit zero. Preserve immutable snapshots and distinguish assignment suggestions from [011 solo auto-qualification](../../vnext/src/infrastructure/postgres/migrations/011-solo-qualification-creation-only.sql). No historic rewrite. Store Completed/No-show separately from execution and attendance. Preserve RM1 response and schedule history, including cancellation and supersession.

### Communication decisions

Resolve each effective function as customer explicit ON/OFF else business default. Explicit customer ON wins even when all business defaults are OFF. Four effective OFF values suppress all new outbound notifications. Preserve narrow inbound safety handling and UNKNOWN custody. Quick changes affect defaults only, report remaining exceptions. No emergency pause. For each of the eight self-service combinations, show Agendar una cita only when enabled. Show Reagendar / cancelar for both management functions, just Reagendar cita or Cancelar cita for one, neither for zero. Reminder state creates no menu item. Customer menus and direct commands obey their own switches, retain Hablar con alguien and one explanation then quiet handoff. Invalidate only affected uncommitted offers. Never reopen stale actions or abandon entered work.

For manual creation, require proven mutation and any effective ON. For manual move/cancel additionally require explicit owner Yes. Check recipient identity, purpose-specific consent, opt-out, channel, ordering and custody before enqueue and again at dispatch entry. No new automatic notification type for unrelated edits. Record suppression separately from mutation success. Example: “Cita guardada sin aviso. Las cuatro automatizaciones de este cliente están desactivadas.” Use synthetic labels and never equate acceptance with delivery.

[RM1 SQL](../../vnext/src/infrastructure/postgres/migrations/013-local-reminder-parity.sql) checks business configuration at enrollment, due enumeration and eligibility. Use effective reminder policy throughout, with fixture readiness independent. Keep 7-day/24-hour/22-hour/2-hour stages. Follow-up requires exact delivered/read unanswered confirmation. Preserve valid correlated attendance and withdrawal, future eligible stages only on re-enable, no retroactive enrollment or burst. In human mode admit only narrowly validated safety paths, retaining quiet ordinary support. Never grant rescheduling from a prior button when disabled. AT-30 requires contact-scoped explicit synthetic WhatsApp or owner-recorded in-person evidence, source/time/scope/actor, withdrawal history, no inference from import or booking, no transfer on number change and no employee capture.

## Remaining effort for owner review

Use conventional engineer-days from the corrected candidate. The bounded fixes are implemented. Allow time for independent review responses and the remaining owner gate. The range remains close to the prior planning envelope. No fixed delivery date or change to release allocations.

| Work | Estimate | Included assumptions |
|---|---:|---|
| R1.1 remaining | 10–16 | 1–2 for α retest and walkthrough support, 6–9 for the three proposed β steps, 2–3 for the independently reviewed connection methods and device checks, 1–2 for integrated evidence |
| R1.2 | 14–22 | Includes 1–2 for catalog order, preview, consent evidence and availability reproduction |
| R1.3 | 14–23 | Includes 2–4 for picker, consent question, reschedule shortcut and navigation investigation |
| R1.4 | 13–22 | Includes 1–2 for combined Agenda, statistics consistency and refresh |
| R1.5 | 7–13 | Import and complete synthetic journey |
| **Remaining R1** | **58–96** | Includes 4–8 for later owner feedback, counted once |

Assume existing local adapters, synthetic data, accessible devices and ordinary review corrections. External waiting time, live integrations, OTP, WhatsApp Flows and production infrastructure are excluded. Re-estimate if device trust or isolation cannot be proven, the short-service investigation finds a deeper search defect or review requires a different identity boundary. Do not approve new functionality by estimate.

## Independent review

The focused correction review is complete. PR 1 passed focused review. Review profile parity now and integrated acceptance separately. Require an independent transport decision and explicit owner authorization before connecting any phone. Report evidence and smallest remedies by severity. No automatic acceptance or permission to proceed.
