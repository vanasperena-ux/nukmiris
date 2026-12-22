# R1.1-β PR 1 · Independent review handoff

**Decision requested from Claude.** Is this exact increment safe to use as the base for β PR 2? Give GO, CONDITIONAL GO or NO GO with file and line, severity, reproduction, smallest remedy and retest for each finding. Distinguish independent reproduction from the supplied logs. This is a focused review. The accepted α decision and unchanged product allocations stand.

| Reference | Scope |
|---|---|
| [Draft PR #37](https://github.com/vanasperena-ux/nukmiris/pull/37) | [612153be81192ddb8a9c7a4063dd0f7e5ff15bc3](https://github.com/vanasperena-ux/nukmiris/commit/612153be81192ddb8a9c7a4063dd0f7e5ff15bc3) |
| [Accepted α on #36](https://github.com/vanasperena-ux/nukmiris/pull/36) | [3fc6d16c3649466db30e21f9750eea3e0f667dd7](https://github.com/vanasperena-ux/nukmiris/commit/3fc6d16c3649466db30e21f9750eea3e0f667dd7) · [A-1 passed by owner report](../r1-1-alpha/WINDOWS.md) |
| [17-file comparison](https://github.com/vanasperena-ux/nukmiris/compare/3fc6d16c3649466db30e21f9750eea3e0f667dd7...612153be81192ddb8a9c7a4063dd0f7e5ff15bc3) | PR #37 targets the unmerged α branch. Review only this delta. |
| [Owner-approved proposal](https://github.com/vanasperena-ux/nukmiris/blob/e041d636eeae157f8cd403cb0aed2e62cee733c5/docs/product/R1-PLANNING-HANDOFF.md) | [Prior Claude conditions](https://github.com/vanasperena-ux/nukmiris/pull/36#issuecomment-7932704816) · [Current handoff](../../R1-PLANNING-HANDOFF.md) · [Acceptance plan](../../R1-ACCEPTANCE-PLAN.md) |
| [Focused validation](results.log) | [Reproduction and scope](REPRODUCTION.md) |

**Stop here.** Owner authorized the three increments in order. Focused independent Claude review of #37 is pending. Do not start PR 2 until this gate is resolved. No merge, device connection or live provider authorization. The owner-reported α result is separate from this Linux validation.

**Focused run completed.** All 28 Node test executions passed, including parent tests, with no skips or failures. The [replay instructions](REPRODUCTION.md) separate the five suites and document coverage limits.

## What to review

All paths below are relative to vnext on the PR #37 SHA. Use a disposable local synthetic profile. Never change an existing owner profile.

| Condition and scenario | Implementation and review target |
|---|---|
| B-1 · AT-04/05/26 | [016](https://github.com/vanasperena-ux/nukmiris/blob/612153be81192ddb8a9c7a4063dd0f7e5ff15bc3/vnext/src/infrastructure/postgres/migrations/016-staff-access.sql) adds a nullable membership ID, composite account constraint and guarded backfill. Validate both the bound resolver and the restricted unbound path. One account can be owner in A and employee in B. It must never obtain A's authority in B. Test direct SQL as the login role and HTTP as each principal, including tampered handles. |
| N-3 · AT-03/26 | Binding and switching replace a locked digest, rotate CSRF, preserve issued_at and cap cookie age. Expiry is 14 idle or 30 absolute days. Check two concurrent selections, expiry boundaries and contention with password reset or sign-out. Recheck an old tab immediately. |
| Staff lifecycle · AT-04 and access portion of AT-05 | Separate account and employee card. A 256-bit invitation lasts 24 hours. One redemption creates a pending request. The owner approves a specific account on that card or denies it. Confirm competing links, stale decisions, suspended accounts and foreign cards fail closed. Inspect forced RLS, effective grants, events, unique links, protected owner and deactivation through the existing catalog. The schedule can be reactivated, but access requires a new request and approval. |
| Staff projection · AT-05 | The database selects only the current linked employee's appointments in the chosen business. It returns appointment ID, timing, state, service name, customer name and the synthetic WhatsApp subject. No customer directory, other schedules, internal notes, catalog writes, consent, or business administration. Outcome changes remain R1.2. |
| B-2 · AT-03/04/26 | [Fragment handling](https://github.com/vanasperena-ux/nukmiris/blob/612153be81192ddb8a9c7a4063dd0f7e5ff15bc3/vnext/local/owner/fragment.js) removes the fragment immediately. Submission is an explicit JSON POST. Check history, Back, no-store and no-referrer, invalid or duplicate fragments, request lines, worker logs, replay and cancellation. The one-time invite display and private CLI mailbox necessarily show the original capability. Never include either in evidence. |
| B-3 · AT-03/26 | [Listener](https://github.com/vanasperena-ux/nukmiris/blob/612153be81192ddb8a9c7a4063dd0f7e5ff15bc3/vnext/local/owner-listener.mjs) and [operator simulator](https://github.com/vanasperena-ux/nukmiris/blob/612153be81192ddb8a9c7a4063dd0f7e5ff15bc3/vnext/local/synthetic-identity.mjs). Both test controls are CLI-only. Check both HTTP inventories for aliases, wrong verbs, alternate Host and fixture credentials. There is no phone handler. |
| N-1 · AT-03/26 | Synthetic issuer plus immutable subject, never email matching. Verify signed local assertion, audience, purpose, state, five-minute expiry, browser nonce and session binding. A separate proof login stages a one-use digest. The login role cannot write proofs. Linking requires a bound session, current local password and the new identity proof. Unlinking requires a remaining local credential. Both operations revoke sessions. Verify wrong passwords, stolen challenges, signature alterations, subject collision and replay. |
| Password recovery · AT-03 | Uniform request result. The database selects the capability using private key material. Only the CLI mailbox can display the link. Reset needs a separate browser challenge, supplied token and new password. Check the 15-minute limit, credential version, cancellation, replay, concurrent use and revocation of existing sessions on all businesses for that account. |
| N-2 · AT-01/03 | Owners still use operator provisioning. Staff registration grants no business or role. No web business creation or guided setup in PR 1. |
| AT-27 subset | Verify manifest prefix and checksums, stopped-writer backup, upgrade from R0, 014 and 015, injected rollback and recovery after commit. Confirm only eligible owner sessions survive the 015 backfill with unchanged ages. Restore remains inert, clears sessions and challenges, revokes outstanding links and creates both login roles as NOLOGIN. Review tagged R0 crash evidence for attendance and UNKNOWN. |

## Local walkthrough for review

Use Node 24, Docker Linux containers and the pinned PostgreSQL image. From a **fresh disposable clone** of the exact implementation SHA run the following in vnext with free default loopback ports. Set the instance value locally from the newly prepared state. Keep all CLI output private. Use a unique synthetic password at the hidden prompts. No command here authorizes the original owner's database.

```powershell
npm.cmd ci
npm.cmd run demo:prepare
$instance = (Get-Content -LiteralPath .local-demo/state.json -Raw | ConvertFrom-Json).id
node local/cli.mjs owner-init --confirm $instance
node local/cli.mjs owner-add --business synthetic-a --email owner@example.test
node local/cli.mjs owner-start
```

1. Sign in on the desktop app on localhost port 3078. Under **Más → Accesos del equipo**, create an invitation on an active employee card. Copy only into a separate isolated browser profile. Keep the private fixture closed.
2. Choose **Crear cuenta de empleado**, register with `staff@example.test`, sign in and choose **Solicitar acceso al equipo**. Verify the pending account sees no business records. In the owner profile reopen the team access view, verify the exact identity and employee and approve. In the staff profile choose **Consultar solicitudes** and explicitly enter the approved access. The matching short access label is shown on the owner's card. Verify **Mis citas** only. Revoke or deactivate and verify denial on the next request.
3. From the app start simulated Google sign-in or, when bound, linking under **Mi acceso**. The private operator must confirm the intended browser challenge and persona before using the CLI. Assign the displayed request UUID to `$requestId` in the private PowerShell session. It identifies a pending challenge. It alone cannot sign in. Complete verification in the same browser. No real Google page, OAuth client or external delivery is involved.

```powershell
node local/cli.mjs test-google --confirm $instance --request $requestId --subject demo-staff
```

4. Choose **Olvidé mi contraseña** for the synthetic staff address. Retrieve the link in the private terminal. Open it in the test browser and submit a new password. Confirm fresh login, stale session denial and rejection of reuse. Request another link and use the cancellation command to check denial before expiry. End with a clean stop.

```powershell
node local/cli.mjs test-mailbox --confirm $instance --email staff@example.test
node local/cli.mjs test-cancel-reset --confirm $instance --email staff@example.test
npm.cmd run demo:stop
```

## Limits and later gates

- The operator and local machine are trusted. The proof login and auth login are isolated by SQL grants but share a process. Runtime or operator compromise is outside this protection. Local simulated subjects, email addresses and synthetic contact identifiers establish no real-world identity or provider delivery. Private CLI output can remain in terminal scrollback. Do not record screens, history or links during credential exchange.
- Responses from the desktop listener use loopback HTTP and the existing path-scoped cookie. No claim of phone-level transport security. The [transport proposal](../../R1-1-MOBILE-TRANSPORT.md) requires a separate independent review and explicit authorization for each route. Keep port 3077, operator tools, database and debug ports unreachable. No actual phone, trust, firewall or network work was performed.
- The initial application and tenant work still use separate database connections. Reconcile uncertain business writes before retrying. No changes to R0 domain or application code, appointment terms, consent semantics, reminder rules or assignment policy.
- Mi negocio and setup remain PR 2. Authorized presentation refinements remain PR 3, with explicit Guardar, no autosave and no external logo link. Full Windows 11/Edge regression is due once on integrated β. Both iPhone and Android remain required. No full AT-05, AT-27, AT-28, AT-29, β or R1 acceptance is claimed.
