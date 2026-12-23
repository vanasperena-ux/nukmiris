# R1.1-β PR 2 · Mi negocio and employee privacy

**Subsequent decision.** [Conditional GO, corrections and current focused review gate](CORRECTIONS.md). The following record concerns the original PR 2 candidate only.

**Original independent decision requested from Claude.** Is [draft #38](https://github.com/vanasperena-ux/nukmiris/pull/38) safe as the foundation for PR 3? Please report GO, CONDITIONAL GO or NO GO with severity, file and line, reproducible evidence, minimum correction and retest. Separate independent checks from review of supplied results. Stop before PR 3.

| Reference | Revision or evidence |
|---|---|
| Candidate | [e73360bde15d0f11b7f971b9b2e5f195ac1331cd](https://github.com/vanasperena-ux/nukmiris/commit/e73360bde15d0f11b7f971b9b2e5f195ac1331cd) |
| Reviewed parent | [612153be81192ddb8a9c7a4063dd0f7e5ff15bc3](https://github.com/vanasperena-ux/nukmiris/pull/37#issuecomment-7962851528) · [GO and β1-01 to β1-06](../r1-1-beta-1/REVIEW.md) |
| Scope | [15-file delta](https://github.com/vanasperena-ux/nukmiris/compare/612153be81192ddb8a9c7a4063dd0f7e5ff15bc3...e73360bde15d0f11b7f971b9b2e5f195ac1331cd) · [Planning](../../R1-PLANNING-HANDOFF.md) · [Requirements](../../R1-FUNCTIONAL-REQUIREMENTS.md) |
| Execution | [Filtered run record](results.log) · [Reproduction](REPRODUCTION.md) |

**Results.** Ten tests passed on the unchanged reviewed parent. The candidate completed one uninterrupted Linux run with 31 passes including parent tests, zero failures, zero cancellations and zero skips. Four upgrade, 16 access and profile, eight owner, one Chromium and two tagged R0 crash tests passed. Type checking, scope, build and all 18 digests passed. Prior SQL matched byte for byte. Attendance survived and UNKNOWN remained held without retry.

## Review targets

1. **Authorization.** In [017](https://github.com/vanasperena-ux/nukmiris/blob/e73360bde15d0f11b7f971b9b2e5f195ac1331cd/vnext/src/infrastructure/postgres/migrations/017-business.sql) inspect forced RLS and effective grants, fixed search paths and session-derived scope. Test direct access as proof, auth, tenant and worker roles. Only the auth login gains business and staff_page entry points. Try unbound and employee tickets, stale versions, cross-business payloads, role changes and concurrent catalog edits. The non-login reader bypasses RLS, so review every tenant predicate. The app validates optional field formats. The database enforces owner, scope and booking constraints.
2. **Onboarding.** Use the [disposable provisioning steps](../r1-1-beta-1/README.md#local-walkthrough-for-review) pinned to the PR 2 SHA. No public signup. First owner entry opens **Mi negocio**. Check commercial name, zone and currency. Choose **Guardar y continuar**, close, restart and resume at **Revisa el horario**. Add separate intervals, leave closed days empty, check optional fields and choose **Finalizar configuración**. Return via **Más → Configuración → Mi negocio**. Check a second business, stale save, invalid input and **Continuar después**. Only explicit saves advance the checkpoint. The logo is a stored HTTPS URL. No logo download, website visit, Maps lookup or sender activation. WhatsApp integration and public phone are distinct.
3. **Migration and rollback.** Inspect local/owner-admin.mjs and local/interactive-profile.mjs. Compare the stopped profile with its verified private backup. Preserve the prior ledger and abort on incompatible zones, active currencies or multiple prior people. Daily envelopes include breaks between intervals. Each original employee remains customized. Business hours are captured only. During upgrade compare sorted full-row digests for 12 persisted input and history tables, excluding only the new customized marker. The owner regression separately compares real customer offer titles at a frozen synthetic clock and 15 table snapshots including booked terms. Any difference blocks acceptance. Test rollback before commit and repeat after commit. Keep failed state isolated and the backup private. Never downgrade the ledger, start a restored copy, replay an uncertain action or point older code at an upgraded database. After commit prefer a reviewed forward correction.
4. **Zone and currency.** A zone change requires no pending or ongoing non-cancelled appointment and advances the catalog revision. Confirm the runtime and restart use the saved zone. Reject changes conflicting with active service currencies, including the reverse direction through catalog save. Existing active currency wins, then the first inactive service by ID if present, otherwise MXN. No monetary conversion. Business hours do not change offers until R1.2.
5. **Identity and races.** Inspect local/owner/access.js, local/staff.test.mjs and local/owner-browser.mjs. Verify **Correo no verificado (simulación)** and timestamp in both review and confirmation. Test duplicate approvals, simultaneous deactivation, link revocation versus bind, Google-only unlink, fixture save replay and immediate 401. Check that old and new assigned endpoints cap results at 25 in stable start/ID order. Confirm an account on a new card cannot see the original customer. Inspect staff_event across revocation and reactivation. Review history containing multiple prior accounts as an explicit stop, never an automatic reconciliation.

## Limits needing attention

- A synthetic account is the durable identity after first approval. Older unlinked R0 cards have no independent identity proof. The owner must confirm the original person before granting access to that history. Recover the original account if credentials are lost. A different person always needs a fresh card. No automatic transfer or merge path exists. Escalate ambiguous history for an explicit owner decision.
- Numbered pages can shift during concurrent bookings. Each page rechecks authorization. The negative suite exercises an empty second page, invalid page and account isolation. Inspect the SQL cap independently with a larger fixture. A race test samples possible ordering and cannot exhaust all interleavings.
- Browser metrics are desktop Chromium emulation. No phone, trust, firewall or provider work occurred. Windows 11/Edge, installed-mode and global-history checks remain due at integrated β. [Transport proposals](../../R1-1-MOBILE-TRANSPORT.md) require separate independent review and owner authorization.

## R1 coverage at this candidate

The [31 scenario definitions](../../R1-ACCEPTANCE-PLAN.md) remain authoritative. Complete here means covered in the local synthetic environment. Formal owner acceptance remains separate.

| R1-AT | Status | Evidence or outstanding scope |
|---|---|---|
| 04 | Complete locally | Registration, scoped join, denial, approval, direct access restrictions, replay and expiry, revocation and replacement isolation |
| 01, 31 | Partial | Owner profile, persisted setup and desktop/browser restart covered. Native installation, final navigation, import entry and R1.2 availability enforcement remain. |
| 02, 03, 05 | Partial | Existing overview and assigned list, synthetic auth and roles covered. Agenda redesign, title and integrated session checks, outcomes remain. |
| 06–08 | Partial | Existing services, snapshots and split shifts preserved. Complete service enhancements, inheritance and scheduling rules remain. |
| 26–28 | Partial | Tenant and permission checks, backup, rollback and selected R0 suites. Full integrated regression, native and future surfaces remain. |
| 09–25, 29–30 | Deferred | No new acceptance claimed for later scheduling, assignment, Agenda, automation, consent, customers, import or end-to-end smartphone journeys. R0 safety regression does not close these scenarios. |
