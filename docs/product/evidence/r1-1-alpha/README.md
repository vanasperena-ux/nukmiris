# R1.1-α · focused review outcome and acceptance evidence

[Planning PR #35](https://github.com/vanasperena-ux/nukmiris/pull/35) · [Implementation PR #36](https://github.com/vanasperena-ux/nukmiris/pull/36) · [Claude’s independent review](https://github.com/vanasperena-ux/nukmiris/pull/36#issuecomment-7930693421) · [β design and UX allocation](../../R1-PLANNING-HANDOFF.md)

**Focused review completed.** [Claude’s follow-up](https://github.com/vanasperena-ux/nukmiris/pull/36#issuecomment-7932704816) on 3fc6d16 closes F-01, F-07 and the clean regression condition, confirms F-02 and F-03 and accepts the remaining dispositions. No new defect was identified. Claude recomputed all 16 digests, inspected the eight-file delta and checked the auth role on scratch PostgreSQL 16. The Node and browser evidence came from the existing logs. Claude did not rerun those suites.

**α formally accepted on 3fc6d16.** The owner confirmed the [A-1 walkthrough](WINDOWS.md) through migration 015 without a workaround. Keep the completed d43af45 result separate. The full integrated Windows 11/Edge gate remains at β.

**The owner authorized β PRs 1–3 in order under e041d63, with independent Claude review before dependent work.** The [final proposal](../../R1-PLANNING-HANDOFF.md) records B-1, B-2 and B-3 as closed in design and incorporates N-1 through N-3. Implementation tests are pending. No automatic merging. [Device transport](../../R1-1-MOBILE-TRANSPORT.md) requires separate independent review and owner authorization before any connection or change. Both PRs remain drafts.

## Evidence by revision

| Revision | Result |
|---|---|
| [R0](https://github.com/vanasperena-ux/nukmiris/commit/6fa6d16562f194bfbe67ab7399bb4e51a29934d3) | Accepted local synthetic baseline. Main and r0-local-synthetic unchanged. |
| [114c74e](https://github.com/vanasperena-ux/nukmiris/commit/114c74e0cc7cee61280909807c4b586be0759fe2) | Initial owner observations, including A01–07 and the saved-directory workaround, remain historical. |
| [d43af451fe07a1207c27576520ec8ab6e86378dc](https://github.com/vanasperena-ux/nukmiris/commit/d43af451fe07a1207c27576520ec8ab6e86378dc) | [Owner-reported native result](WINDOWS.md) of 3 passed, zero failures and skips, 85,291.5776 ms. **DEF-α-01 closed.** The owner also completed the default prepare, owner-init, owner-start and stop sequence in a fresh clone without `--state-dir`. [Single clean portable record](reviewed.log) completed without retries. |
| [3fc6d16c3649466db30e21f9750eea3e0f667dd7](https://github.com/vanasperena-ux/nukmiris/commit/3fc6d16c3649466db30e21f9750eea3e0f667dd7) | [Focused correction record](correction.log) and [review delta](https://github.com/vanasperena-ux/nukmiris/compare/d43af451fe07a1207c27576520ec8ab6e86378dc...3fc6d16c3649466db30e21f9750eea3e0f667dd7). Focused code review complete. [A-1 passed](WINDOWS.md). |

**Reviewed run.** A detached clean checkout of d43af45 used 3.6 GiB available disk at start, Linux Docker 29.9.2 with no running containers, pinned PostgreSQL 17.11, Node 24.22.3 and Chromium 156.0.8078.79. The runner verified the SHA, worktree, image, disk and loopback binds, then ran each command sequentially with immediate stop on error. No simultaneous suites, storage failures, port failures, retries or waiver. It rechecked container cleanup, HEAD and tracked state at the end.

| Reviewed suite | Passed | Failed | Skipped |
|---|---:|---:|---:|
| Portable runtime, including R0 parity | 56 | 0 | 3 |
| Separate R0 parity invocation | 3 | 0 | 0 |
| Owner | 2 | 0 | 0 |
| Owner, parity, services, RC1, reminders, browser smoke and final Chromium checks | 7 | 0 | 0 |

The count of 68 passing executions includes the explicitly requested repeat of three parity tests. The three skips cover native Windows ACLs, writable flush and mixed-case paths. They remain distinct from the three owner-reported targeted passes. Browser stderr contains routine Linux headless diagnostics. These are desktop browser runs. Neither phone installation nor full native Windows/Edge coverage is claimed.

### Corrected build 3fc6d16

[Focused validation](correction.log) began with 3.5 GiB available and the same Docker, image, port and clean checkout checks. Typecheck, scope, build and integrity checks passed. The earlier manifest is an exact prefix. All 16 entries match their digests. Migrations 001–014 and roles.sql are byte-identical to d43af45. The R0 application and domain trees have no changes in the correction.

| Correction suite | Passed | Failed | Skipped |
|---|---:|---:|---:|
| Owner and upgrades, including named subtests | 10 | 0 | 0 |
| Platform and command locking | 25 | 0 | 2 |
| R0 parity, RC1 and reminders | 8 | 0 | 0 |
| Chromium owner, RC1 and reminders | 3 | 0 | 0 |

46 passed in this focused run. Both skips require native Windows. The complete runtime and seven-browser record above applies to the earlier reviewed SHA. No Windows result is inferred for 3fc6d16.

**Separate tagged R0 migration check.** [Both crash scenarios passed](cross-version.log). An extracted copy of the accepted tag created each synthetic fixture. The runner retained the R0 scenario through the crash, inserted the guarded 014 + 015 upgrade with verified backup and started the corrected worker. All rows compared equal across 15 business, booking, custody, reminder and permission tables before and after migration. The original post-restart assertions checked the same confirmed attendance on all four jobs in the first scenario. In the second the uncertain reminder remained held with one reminder attempt, no receipt, no ledger send and no blind retry. These two passes are separate from the 46 above. See [reproduction details](REPRODUCTION.md).

## Findings and timing

| Finding | Disposition | Evidence or next gate |
|---|---|---|
| F-01 · medium, closed | Corrected in 015 and the owner login path. Only public scrypt parameters and salt leave lookup. Missing identities get a stable per-address decoy from a DB-private key. The application derives a candidate from the supplied password. Issuance compares it against the current stored credential under the credential lock and requires enabled account, owner membership and active business. | Reject lookup-as-proof, wrong or foreign candidate and null. No session may resolve. Preserve generic 401s, valid login, rotation, expiry and tenant denial. Invalidate all pre-015 sessions once on migration. |
| F-02 · low | Included in 015. Login role defaults are 3 seconds for lock wait and 10 seconds each for idle transaction and statement. The app retains its stricter 5-second statement limit. The operator transaction has a separate 12-second lock limit so a stalled auth session can time out first. | Verify actual settings and idle disconnect with successful revocation. An admitted write completes before revocation, then the next read and mutation fail. A timeout is an error, never a successful sign-out claim. |
| F-03 · low | Included in 015. On successful issuance prune that account’s sessions aged at least 30 days or idle at least 14 days. | Verify live siblings and unrelated accounts survive. No scheduled cleanup service. |
| F-04 · low | Documented for α. **owner-revoke signs out all current sessions.** The enabled owner can log in again. It does not disable the account. | In β separate suspension and revocation from signing out. Recheck membership and staff state on reads and writes. |
| F-05 · low | R1.2 consent work. Keep the pending request ID across uncertain retries, clear it after definitive completion and bind the actor to the resolved account. | Verify one sealed result through transport loss and replay, plus history of contact, method, scope, actor and withdrawal. Current audit retry and attribution limits remain. |
| F-06 · informational | Preserve current object owners. Changing ownership now would add unrelated DDL and recovery risk. | Review owner convention and effective grants with the next schema change. No login role gains table access. |
| F-07 · low, closed | Ledger-driven upgrades through the new suffix of the ordered manifest. 014 retains its original SQL and digest. R0 adoption and existing 014 upgrades are both covered. | Verify drift, corrupt backup, rollback, interruption, repeated initialization, fresh login and inert restore. |
| F-08 · informational | Trusted-computer HTTP only. Host cookies are shared across matching paths on other localhost ports. | Review the Android USB localhost option and exclusive iPhone HTTPS origin separately. Require a Secure host-only cookie, strict origin checks, fixture isolation and cleanup. |
| §7 · listener tests | Added cross-site Fetch Metadata, duplicates, wrong media type, malformed and over-limit bodies, alternate POST Host, credential race and in-flight revocation tests. | Repeat for every new β route and issuer. |
| Windows residual risks | NTFS supported for case variants. ReFS is unverified. Redirecting junctions fail closed. A trusted local operator remains an assumption. | [Default walkthrough closed for d43af45](WINDOWS.md). A-1 passed on 3fc6d16 through 015. Integrated Windows 11/Edge remains a β gate. |


### Prior architecture conditions

| Condition | Status at the review boundary |
|---|---|
| B1 · listener separation | Retain the explicit inventory, strict localhost app Host, numeric loopback fixture Host and credential separation. The new tests extend rejection coverage on the current app. |
| B2 · global authentication | Retain the private auth schema and tenant membership RLS. Claude verified 015 against F-01. Repeat that denial boundary for employees and every issuer. |
| B3 · existing business data | Design only. Require the same timezone, currency, appointments and effective offers on migration, with preserved customized split shifts. Prove parity before enforcing business hours in R1.2. |
| B4 · devices | Design only. Require a separate independent decision on transport before connection. Native install and relaunch evidence on both phones and Windows 11/Edge regression are still pending. |

## Upgrade contract and recovery

Review only on a **disposable synthetic profile**. This procedure does not authorize changing the owner's database. Use the matching Node 24 build and the pinned PostgreSQL image. Keep all backups private. Never attach state, credentials, SQL bind values or ticket material to a review.

1. Confirm the exact instance and profile path. Use `node local/cli.mjs owner-init --state-dir <disposable-directory> --confirm <instance>` in vnext. Reuse the configured owner port unless an explicit replacement is needed. Keep the database and both listeners on loopback. An older ledger blocks normal owner startup on this build until initialization succeeds.
2. The command takes the existing operator lock and stops the writer. Verify the normalized digest of every ordered input. With no ledger, require the approved R0 schema fingerprint. With a ledger, accept only a contiguous manifest prefix through at least 014. Unknown, modified or missing intermediate entries fail closed. The ledger protects recorded migration identity. Arbitrary out-of-band DDL on a ledgered database is outside that check.
3. Before pending work, produce and verify a coherent backup, including database and custody files, digest and source identity. Retain the private backup location and manifest hash. With a ledger, lock it and recheck the prefix in the transaction. Apply only missing scripts in order with matching ledger rows. On R0 adoption initialize the login role and record the proven 001–013 and roles.sql entries once. Do not replay those scripts.
4. Migration 015 invalidates every old session because 014 allowed issuance without password knowledge. Keep passwords and memberships intact. Verify the complete ledger before COMMIT. Replace local state only after commit. Repeating initialization with the same inputs repairs an interrupted state write without a second migration or new session.
5. On verification or SQL failure stop and inspect. Roll back all pending DDL, data, grants and ledger rows together. Do not operate the vulnerable 014 login service after a rollback. On uncertain commit, inspect the ledger and rerun the same guarded initialization, without hand-editing rows or replaying business operations. A verified restore belongs in a separate inert profile with suspended businesses, no sessions and no login-capable auth role. No down-migration or automatic reactivation. Recovery into service requires a separately reviewed forward fix. Cluster role credentials and timeout defaults are outside pg_dump. Any future authorized reactivation must re-establish both.

**Security limits.** The derived candidate is password-equivalent and must never be logged, returned or persisted outside the credential store. This change closes the lookup bypass. It cannot protect a compromised runtime, local administrator, leaked valid candidate or stolen backup. The HTTP throttle does not protect a directly compromised database login. Role timeout defaults contain stalled work in normal operation. They cannot guarantee atomicity across separate auth and tenant connections. Reconcile an uncertain mutation before retrying. No separate auth platform, cleanup daemon or external identity service is needed here.

## Archived independent review request · completed on 3fc6d16

Review the [eight-file change](https://github.com/vanasperena-ux/nukmiris/compare/d43af451fe07a1207c27576520ec8ab6e86378dc...3fc6d16c3649466db30e21f9750eea3e0f667dd7) in isolation, including migration 015, effective grants, search paths and the exact production CLI path. Use throwaway tenants only. The essential replay from a clean vnext build is

```bash
node --test --test-concurrency=1 local/owner.test.mjs local/owner-upgrade.test.mjs
```

- As the real login role verify denial of direct credentials, lookup key, membership, session and business reads. Repeat the original lookup-as-proof probe for both owners. Require false, zero resolved rows and no inserted session. Check wrong password, same-password different salt, stable decoys, stale candidate, generic 401, fresh login and tenant separation.
- Check privileged and public function ACLs, 014 credential compatibility and one-time session purge. Confirm rotation and admitted-write races, idle disconnect, sibling survival and denial of every stale request. Distinguish sign-out from account suspension.
- Recompute all 16 digests. Compare 001–014 and roles.sql with d43af45. Replay R0 adoption and 014 upgrade. Inject file and ledger drift, backup corruption, SQL failure after adverse changes, and state replacement failure after commit. Verify original timestamps, unchanged history, usable fresh login, inert restore, no duplicate work and cross-tenant denial.
- Retest B1 route separation, unchanged attendance and UNKNOWN custody. Review the proposed B2 extension for staff independently of the B3 data and B4 smartphone gates. Classify any defect with file, reproducer, impact, smallest correction and required retest. Give separate α acceptance and β readiness verdicts tied to the SHA. Do not connect a phone or enable providers.

A development-only fault injection initially missed a named file-read import. The harness now exercises the actual file-read path and asserts the exact rejection. The committed runs are independent of those development trials.
