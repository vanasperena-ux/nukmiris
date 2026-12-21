# NukMiris R1.1 implementation proposal and independent review handoff

**Planning conclusion · 2026-12-20 · v1.5**
Design reviewed. Owner authorized α only. Partial owner walkthrough and design amendment: [R1-ALPHA-OWNER-FEEDBACK.md](R1-ALPHA-OWNER-FEEDBACK.md). Independent review and final α acceptance remain pending; only α was authorized.

[Requirements](R1-FUNCTIONAL-REQUIREMENTS.md) · [Register](NUKMIRIS_FEATURE_REGISTER.md) · [Roadmap](RELEASE_ROADMAP.md) · [Acceptance](R1-ACCEPTANCE-PLAN.md)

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

The owner accepted [Claude's conditional GO](https://github.com/vanasperena-ux/nukmiris/pull/35#issuecomment-7897041560) on [a883aab](https://github.com/vanasperena-ux/nukmiris/commit/a883aab61271cb5dd2807794756e5b59f9d8ec80). This supersedes A/B/C. Only α implementation is authorized after publication. Preserve the R0 tag. No merge, deployment, live providers, real data or β authorization.

### B1 — Separate listeners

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

Use responsive desktop evidence while preparing connectivity. Separately review Android Chrome USB loopback forwarding and iPhone Safari locally trusted HTTPS on an isolated private network. Only the app may be reachable. Verify host, TLS, credential scope and denial of fixture access before any device connection. No public tunnels. Record both models, OS and browser versions. On each install from browser, launch standalone, sign in inside the installation, close/relaunch, verify persistence, logout and revocation. Safari and the installed app may have separate cookies. Windows 11 Edge is the desktop gate.

## R1.1 candidate gates

- **α — authenticated owner application.** One Draft PR. Shared migration manifest and 014 ledger, verified 013 adoption, restricted auth, CLI provisioning and revocation. Reuse existing vanilla screens and native modules, keyed Spanish strings, real counts/empty state, installed-app foundation. No framework, offline cache or push. Test the password portion of AT-03, owner portions of 01/02/26, runtime isolation, credential crossover, upgrade/restore subset of 27, responsive shell, relevant portable regressions and focused Claude security review. No staff access or later scheduling changes.
- **β — separately authorized.** Synthetic Google, synthetic mailbox recovery (15 min because it changes credentials), employee-card scoped random single-use joining links (at least 128 bits, 24 h because approval remains required), approval and explicit linkage, minimal assigned reads. Store only digests, throttle and consume transactionally. No short typed codes. Suspend assigned access on staff deactivation, inform owner and test reactivation without restoring revoked grants. Migration 015 adds Mi negocio and resumable setup. Test AT-03 remainder, 04, 05 access and delivered portions of 01/02/29/31. Run integrated AT-27/28 including the full native Windows/Edge gate once at β. Both native phone passes and independent integrated review required before R1.1 acceptance.
- **Later.** R1.2 adds outcome writes, consent history, business hours enforcement and clock grid. R1.3 implements automation and customer flows. Measure capacity against the 1,000 ms budget in both increments and investigate new holds. R1.4 completes integrated Agenda operational views and manual commands. See α owner amendment for proposed catalog/consent/picker phase mapping and explicit UX follow-up approval gate. R1.5 integrates import and complete journey. No partial AT is a release pass.

Keep 001–013 files immutable. Share ordered manifest and checksums across fresh runtime, test provisioning and upgrade. Reject unknown fingerprints or divergent ledger. Take a verified coherent backup with writers stopped. Apply numbered migrations transactionally. Replace existing functions only through subsequent numbered migrations, including RM1. On failure roll back, preserve evidence, never reactivate or replay uncertain work. Restore into an isolated inert profile and invalidate sessions.

## Downstream implementation contracts

### Lead time implementation proposal

In Configuración → Reservas show **Anticipación mínima** with Sin mínimo, 30 minutos, 1 hora, 2 horas, 24 horas and Personalizada → amount + Horas/Días. Separately display **Intervalo de inicio** 15/30/60 min, default 30. For example 1,5 horas gives 90 minutes of notice and never changes the grid.

For technical review propose exact decimal parsing with comma or point, hours × 60 or elapsed days × 1,440, stored once as integer minutes. Reject negatives, non-finite or malformed input, overflow and fractional minutes with a clear explanation. No silent rounding or clamping. Zero maps to Sin mínimo. Proposed numeric bound 0 ≤ minutes < 525,600 (365 × 1,440), since a positive-duration booking cannot fit at the horizon itself. This is a validation proposal, not an additional approved preset list. Show elapsed equivalents such as “2 días = 48 horas” across DST. Show an availability warning for long lead times. Check the actual timezone-aware R0 horizon separately since local days can vary with DST. Do not extend the horizon by starting it at the lead threshold.

Use server time at offer and commit. Require destination ≥ now + lead, independently enforce future and execution safeguards. Round eligible starts up to the local-clock grid, including nonaligned shifts. Validate duration plus buffer, business and staff hours, conflicts, blocks, exceptions and qualification. Keep the original before-start rule and the R0 two-second execution guard distinct from commercial notice. Preserve [30/15/3/365 search and single 1,000 ms budget](../../vnext/src/domain/availability.ts#L40-L68). Incomplete search remains held. No automatic alternate on timeout.

### Service and status constraints

[Catalog validation](../../vnext/src/application/service-catalog.ts#L9-L18) and [migration 010](../../vnext/src/infrastructure/postgres/migrations/010-services-employees.sql#L3-L8) support name 1–120 trimmed characters, optional description up to 1,000, duration 1–1,440 minutes, resolved buffer 0–1,440 minutes, price 0–999,999,999 integer minor units, three uppercase currency letters and service ID 1–100 ASCII letters, digits, underscore or hyphen. Retain these integrity bounds because TS and SQL already agree on the numeric ranges and zero pricing. A valid duration still must fit the operating window. Use null for inherited buffer and zero for explicit zero. Preserve immutable snapshots and distinguish assignment suggestions from [011 solo auto-qualification](../../vnext/src/infrastructure/postgres/migrations/011-solo-qualification-creation-only.sql). No historic rewrite. Store Completed/No-show separately from execution and attendance. Preserve RM1 response and schedule history, including cancellation and supersession.

### Communication decisions

Resolve each effective function as customer explicit ON/OFF else business default. Quick changes affect defaults only, report remaining exceptions. No emergency pause. For each of the eight self-service combinations, show Agendar una cita only when enabled. Show Reagendar / cancelar for both management functions, just Reagendar cita or Cancelar cita for one, neither for zero. Reminder state creates no menu item. Customer menus and direct commands obey their own switches, retain Hablar con alguien and one explanation then quiet handoff. Invalidate only affected uncommitted offers. Never reopen stale actions or abandon entered work.

For manual creation, require proven mutation and any effective ON. For manual move/cancel additionally require explicit owner Yes. Check recipient identity, purpose-specific consent, opt-out, channel, ordering and custody before enqueue and again at dispatch entry. No new automatic notification type for unrelated edits. Record suppression separately from mutation success. Example: “Cita guardada sin aviso. Las cuatro automatizaciones de este cliente están desactivadas.” Use synthetic labels and never equate acceptance with delivery.

[RM1 SQL](../../vnext/src/infrastructure/postgres/migrations/013-local-reminder-parity.sql) checks business configuration at enrollment, due enumeration and eligibility. Use effective reminder policy throughout, with fixture readiness independent. Keep 7-day/24-hour/22-hour/2-hour stages. Follow-up requires exact delivered/read unanswered confirmation. Preserve valid correlated attendance and withdrawal, future eligible stages only on re-enable, no retroactive enrollment or burst. In human mode admit only narrowly validated safety paths, retaining quiet ordinary support. Never grant rescheduling from a prior button when disabled. AT-30 requires contact-scoped explicit synthetic WhatsApp or owner-recorded in-person evidence, source/time/scope/actor, withdrawal history, no inference from import or booking, no transfer on number change and no employee capture.

## Independent review

Review α on its exact tested commit (owner walkthrough noted DEF-α-01 Windows path defect with supported explicit state-dir workaround; fix minimally and retest before final acceptance) for B1/B2, route inventory, authorization on every request, migration drift, recovery, synthetic scope and responsiveness. Report evidence and smallest remedies by severity. Review β separately including B3/B4. Reassess effort after α. No automatic acceptance or permission to proceed.
