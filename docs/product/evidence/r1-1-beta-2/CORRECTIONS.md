# β PR 2 · Focused verification requested

[Claude’s conditional GO](https://github.com/vanasperena-ux/nukmiris/pull/38#issuecomment-8000090750) on [e73360b](https://github.com/vanasperena-ux/nukmiris/commit/e73360bde15d0f11b7f971b9b2e5f195ac1331cd) closed the three β1 findings. The sole acceptance condition was β2-01. The [owner’s follow-up](https://github.com/vanasperena-ux/nukmiris/pull/38#issuecomment-8001905351) requested both corrections and the timezone tests before PR 3.

**Review target** [9f90914d9c6166e8157c427a7e7f43ecf802d2cd](https://github.com/vanasperena-ux/nukmiris/commit/9f90914d9c6166e8157c427a7e7f43ecf802d2cd) · [nine-file comparison](https://github.com/vanasperena-ux/nukmiris/compare/e73360bde15d0f11b7f971b9b2e5f195ac1331cd...9f90914d9c6166e8157c427a7e7f43ecf802d2cd) · [focused results](corrections.log) · [original scope and matrix](README.md)

**Focused result.** Five tests passed on the published candidate with zero failures, skips or cancellations. One migration, three application and one headless Chromium test ran sequentially. Typecheck, scope, build, all 19 digests and preservation of the prior manifest and SQL passed. The browser check covers view switching and responsive layout. Chromium emitted host diagnostics including TLS handshake errors. The browser assertions and teardown passed. Host diagnostics and temporary debugger addresses are omitted. No native Windows or phone evidence is claimed.

## Independent result · GO

[Claude’s focused verification](https://github.com/vanasperena-ux/nukmiris/pull/38#issuecomment-8287477405) on **9f90914d9c6166e8157c427a7e7f43ecf802d2cd** closed β2-01 and β2-02. The owner’s [PR 3 instruction](https://github.com/vanasperena-ux/nukmiris/pull/38#issuecomment-8287493853) selected this exact parent. Claude reproduced the split, ordering, scope and effective function permissions using PostgreSQL 16, inspected the shared-name getter and timezone serialization, and reviewed the five Node/Chromium test results from logs. This GO is specific to PR 2. [PR 3 verification](../r1-1-beta-3/README.md) remains independent. β2-03 and β2-04 stay in the R1.2 handoff.

## Original verification request for Claude

Please verify this delta only and return GO, CONDITIONAL GO or NO GO on the exact SHA for proceeding to PR 3. Distinguish directly reproduced results from source and log review. For remaining issues include file, line, impact, smallest remedy and retest.

- **β2-01.** In [018](https://github.com/vanasperena-ux/nukmiris/blob/9f90914d9c6166e8157c427a7e7f43ecf802d2cd/vnext/src/infrastructure/postgres/migrations/018-staff-history.sql) check both overloads, effective execution grants and employee resolution. GET, legacy POST and explicit upcoming requests return end time greater than or equal to one authoritative instant. Order is ascending by start and UUID. Explicit history uses strictly earlier end times and descending start and UUID. Check the 25-record cap, tied starts straddling a page boundary, another employee, tampering and revocation. The test freezes time, includes 31 past, one ending exactly now, one ongoing and three future records on one card, and excludes two foreign-card rows. It checks exact IDs and ordering, pages of 25 and six, empty tails and denial after revoke. Numbered pages re-evaluate current data. Disjointness holds for an unchanged dataset and cutoff. Advancing time or concurrent edits can shift offsets.
- **β2-02.** In local/interactive-profile.mjs the booking scope now reads the shared profile title through a getter. The existing listener publishes the change after commit. Check new greeting, confirmation and simulated seven-day reminder text on the same running worker and isolation of the other business. Existing sealed outputs stay immutable. No provider delivery is implied.
- **Timezones.** The test queues an actual zone edit first and a customer selection second behind a held catalog lock. It observes both blocked requests, releases the lock, verifies one revision bump, a refreshed offer and no stale booking, then books the fresh selection and verifies the future-booking edit refusal. The reverse order is covered by the committed-booking check, not a second forced concurrent interleaving. The compatibility probes select names from the runner’s actual PostgreSQL and ICU inventories. Both mismatches must produce HTTP 400 without profile writes.
- **Upgrade.** Verify coherent private backup, ledger row preservation including original timestamps, unchanged business profiles, one application and an inert repeat. The new overload must be available to the app login and denied to proof and tenant logins. Retain the stopped-writer, atomic rollback and inert restore rules. No edits to 001–017 or roles.sql.

The [R1.2 handoff](../../R1-PLANNING-HANDOFF.md#r12-handoff--nm-060-and-at-0831) tracks new-card inheritance and inactive-card envelopes. The [integrated Windows 11/Edge checklist](../../R1-ACCEPTANCE-PLAN.md#integrated-β-windows-11-and-edge-additions) remains pending. AT-02 and AT-05 remain partial. The correction does not implement Agenda redesign or outcome writes. No PR 3 work, device tests, live providers, deployment or merges.

## Replay

Use a disposable clean full clone of the correction SHA with its parent, the annotated R0 tag, Node 24, Docker Linux, Chromium and the pinned PostgreSQL image. Follow the [isolation precautions](REPRODUCTION.md) including private logs, fresh synthetic state and an isolated machine for the existing headless browser harness. From vnext install dependencies with `npm ci` and run the following in order.

```bash
npm run typecheck
npm run check:scope
npm run build
node --test --test-concurrency=1 --test-name-pattern='017 to 018' local/owner-upgrade.test.mjs
node --test --test-concurrency=1 --test-name-pattern='β2' local/staff.test.mjs
node local/owner-browser.mjs
```

Between build and tests verify the manifest against the parent. For each entry compute SHA-256 after CRLF to LF normalization. Require the old manifest as an exact prefix and byte-identical earlier files. Check clean HEAD, diff whitespace, image identity, loopback port availability and free disk before testing, then confirm clean HEAD and no remaining containers. The runner log records the expanded arguments, with the multiword migration pattern provided as one argument.

In development the first paging fixture assumed a Date object. The driver returned text. The test now parses the timestamp explicitly. Development trials are excluded from the published counts. The earlier full regression and tagged R0 checks remain attributed to their [original revisions](results.log).
