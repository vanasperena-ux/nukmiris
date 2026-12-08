# NukMiris R0 final readiness assessment

**Assessment date: 2026-12-07 (America/Regina).**
**Recommendation: CONDITIONAL GO — specified owner decisions or evidence gates remain.**

## A. Executive summary

The approved local synthetic R0 workflows are functionally complete on the available evidence. The owner exercised booking, exact rescheduling and cancellation, Spanish intent and date navigation, and quiet support in a fresh Windows profile. Published Linux tests cover the broader regression and failure cases. Independent review found no blocking product-source defect. This assessment reproduced a browser teardown failure on Linux. The outstanding Windows browser automation gate remains unverified, and the owner must record the R0 scope dispositions and expressly authorize closure before R1 can begin.

The corrected executable is `d25d970f4ce3b1c3a6abf7975d6c20793145a5c7`, tree `9ca00af1996850b0e8e6f1b2d6e072ae7d7f9837`. PR #30 head `04343ab13afc5007b3b7cc3df898b9ac629f55d6` only adds evidence. The historical Windows guide at the earlier evidence head points to `8ac4b88` and should be treated as historical. Use the corrected SHA for any further acceptance. [Owner Windows record](https://github.com/vanasperena-ux/nukmiris/pull/30#issuecomment-7500708038) · [Claude re-review](https://github.com/vanasperena-ux/nukmiris/pull/30#issuecomment-7466219263) · [Exact executable](https://github.com/vanasperena-ux/nukmiris/commit/d25d970f4ce3b1c3a6abf7975d6c20793145a5c7)

### Baseline and governance

| Record | Role and state |
| --- | --- |
| [Issue #7](https://github.com/vanasperena-ux/nukmiris/issues/7) | Open Milestone A, bounded local acceptance before cloud work. Records the accepted foundation, controlled capacity and product sequence. |
| [PR #27](https://github.com/vanasperena-ux/nukmiris/pull/27) | Draft, open. RC-1, including customer-overlap correction, accepted at `47f485b691c62dc8968ad2aec7cf6f05aaf7df93`, evidence head `a33329e437a2fe5734b1da4afc6a447227777f31`. |
| [PR #28](https://github.com/vanasperena-ux/nukmiris/pull/28) | Draft, open. Local RM-1 and approved copy accepted at `6a25e295a7b05860d0cb8207c0b4c57731af74e7`, evidence head `cc144b52347c1e2a5687e12d43c099e5296197d0`. |
| [PR #29](https://github.com/vanasperena-ux/nukmiris/pull/29) | Draft, open. Documentation-only parity audit at `67ad7b2108e0905f136a39bcd6ec1689457094c4`, with G1/G2 correction scope and the G3 owner decision recorded in register/roadmap. |
| [PR #30](https://github.com/vanasperena-ux/nukmiris/pull/30) | Draft, open. G1/G2 including N1 and tenant transition correction, at the exact candidate above. N2/N3 remain documented nonblockers. |
| [Feature Register v1.15](NUKMIRIS_FEATURE_REGISTER.md) and [Roadmap v1.5](RELEASE_ROADMAP.md) | Policy sources reviewed at main `5b4180f784b76d421202f4f5502344625a482aa1`. Proposed status changes below await owner disposition. |

## B. Scope completion and proposed Feature Register reconciliation

The proposed statuses apply to the **local synthetic behavior** in each row. “Partially verified” identifies a bounded outstanding evidence gate. Owner approval is required where a disposition changes the release agreement. Related evidence is repeated only where it qualifies distinct IDs.

| Current register status | ID and R0 behavior | Proposed status and rationale |
| --- | --- | --- |
| DONE (reported) | NM-001 menu label | VERIFIED. Three-option menu includes “Agendar una cita.” [RM-1 copy matrix](https://github.com/vanasperena-ux/nukmiris/blob/cc144b52347c1e2a5687e12d43c099e5296197d0/docs/product/rm1/CX-MATRIX.md) |
| DONE (reported) | NM-002 human-support copy | VERIFIED against the later approved CX-024 wording and entry-only behavior. The original literal is historical. [RM-1 copy matrix](https://github.com/vanasperena-ux/nukmiris/blob/cc144b52347c1e2a5687e12d43c099e5296197d0/docs/product/rm1/CX-MATRIX.md) |
| DONE (reported) | NM-003 and NM-004 initial and extended offers | VERIFIED against later approved CX-001/002/004, including “más”, short first offer and intended scenario. [RM-1 copy matrix](https://github.com/vanasperena-ux/nukmiris/blob/cc144b52347c1e2a5687e12d43c099e5296197d0/docs/product/rm1/CX-MATRIX.md) |
| DONE (reported) | NM-005 greeting and conditional appointment detail | VERIFIED against the approved greeting and separate all-upcoming overview. Tests cover zero, one and many appointments. [RM-1 copy matrix](https://github.com/vanasperena-ux/nukmiris/blob/cc144b52347c1e2a5687e12d43c099e5296197d0/docs/product/rm1/CX-MATRIX.md) |
| DONE (reported) | NM-006 and NM-007 direct rescheduling and cancellation | VERIFIED. Exact appointment, retained employee, immediately applied valid selection, no extra confirmation, replay protection and history. [RC-1 closure](https://github.com/vanasperena-ux/nukmiris/pull/27#issuecomment-6932283285) · [Final owner walkthrough](https://github.com/vanasperena-ux/nukmiris/pull/30#issuecomment-7500708038) |
| DONE (reported) | NM-008 booking confirmation business name | VERIFIED in synthetic booking source and accepted confirmation flow. [Confirmation source](https://github.com/vanasperena-ux/nukmiris/blob/d25d970f4ce3b1c3a6abf7975d6c20793145a5c7/vnext/src/application/interactive-booking.ts#L220) |
| DONE (reported) | NM-009 `agendar` and `cita` routing | VERIFIED. Both exact shortcuts and corrected G1 natural intent are supported. [Core evidence](https://github.com/vanasperena-ux/nukmiris/blob/04343ab13afc5007b3b7cc3df898b9ac629f55d6/vnext/evidence/r0-g1-n1/logs/test.log) |
| DONE (reported) | NM-010 cancellation prompt | VERIFIED. Exact scoped picker and approved prompt without extra menu-return sentence. [RC-1 flow/copy](https://github.com/vanasperena-ux/nukmiris/blob/a33329e437a2fe5734b1da4afc6a447227777f31/docs/greenfield/33-RC1-FLOW-COPY.md) |
| DONE (reported) | NM-011 short date/time buttons | VERIFIED locally. Labels use the business timezone and respect button limits. [Core evidence](https://github.com/vanasperena-ux/nukmiris/blob/04343ab13afc5007b3b7cc3df898b9ac629f55d6/vnext/evidence/r0-g1-n1/logs/test.log) |
| DONE (reported) | NM-013 customer conversation branding | VERIFIED for the empty-appointment and related audited R0 conversation paths. The appointment picker uses brand-neutral empty text. [Picker source](https://github.com/vanasperena-ux/nukmiris/blob/d25d970f4ce3b1c3a6abf7975d6c20793145a5c7/vnext/src/application/appointment-management.ts#L37) |
| OPEN | NM-024 structured uncertain recovery | VERIFIED for the local operational contract in §C. A generic CLI/health success says nothing about recovering a held operation. |
| OPEN | NM-025 diagnostic organization | VERIFIED for material local scope in §C. The restart-inspection invocation needs a small documentation clarification. |
| OPEN | NM-029 and NM-036 date labels and interactive presentation | PARTIALLY VERIFIED as worded in the register. Local formatting, option limits and list/button behavior verified. Representative actual WhatsApp rendering is pending the R3 provider gate. This limits the register claim and does not block local acceptance. [Core evidence](https://github.com/vanasperena-ux/nukmiris/blob/04343ab13afc5007b3b7cc3df898b9ac629f55d6/vnext/evidence/r0-g1-n1/logs/test.log) |
| OPEN | NM-031 and NM-032 appointment summary and three-option menu | VERIFIED locally. Conditional all-upcoming overview, direct booking shortcut and explicit management selection. [RM-1 copy matrix](https://github.com/vanasperena-ux/nukmiris/blob/cc144b52347c1e2a5687e12d43c099e5296197d0/docs/product/rm1/CX-MATRIX.md) · [Owner Windows record](https://github.com/vanasperena-ux/nukmiris/pull/30#issuecomment-7500708038) |
| OPEN / OPEN — NEXT CODEX VERSION | NM-033 and NM-045 human support | VERIFIED locally. One guidance message without appointment detail, then silent queueing. Menu exit is covered by earlier regression evidence. The December 7 final screenshot did not show exit. [Final Corrections log](https://github.com/vanasperena-ux/nukmiris/blob/04343ab13afc5007b3b7cc3df898b9ac629f55d6/vnext/evidence/r0-g1-n1/logs/test-final-browser.log) |
| OPEN | NM-037 Spanish dates | VERIFIED locally. Unambiguous date expressions, weekday checks, invalid date behavior and no idle date mutation. [Core evidence](https://github.com/vanasperena-ux/nukmiris/blob/04343ab13afc5007b3b7cc3df898b9ac629f55d6/vnext/evidence/r0-g1-n1/logs/test.log) |
| OPEN — OWNER DECISION RECORDED | NM-038 customer overlap protection | VERIFIED. Five isolated owner cases, including distinct customers on separate qualified employees, refreshed navigation and restart. [RC-1 owner evidence](https://github.com/vanasperena-ux/nukmiris/pull/27#issuecomment-6932123479) |
| OPEN | NM-040 and NM-041 fourth customer and buffer fixture | VERIFIED locally. Controlled saved offer with zero third booking, original constraints and 30-minute-grid buffer checks. [Capacity evidence](https://github.com/vanasperena-ux/nukmiris/blob/e44ade5d54abeb625f2c65efe3b7d436f7327cb2/vnext/evidence/r0-g1-g2-remediation/logs/capacity-browser.log) · [Milestone A capacity record](https://github.com/vanasperena-ux/nukmiris/issues/7#issuecomment-6725539352) |
| OPEN | NM-042 stale action safety | PARTIALLY VERIFIED as worded. Local server-side stale/foreign/replayed action rejection verified, actual WhatsApp button behavior awaits R3. [Latest core](https://github.com/vanasperena-ux/nukmiris/blob/04343ab13afc5007b3b7cc3df898b9ac629f55d6/vnext/evidence/r0-g1-n1/logs/test.log) · [G1/G2 test contract](https://github.com/vanasperena-ux/nukmiris/blob/67ad7b2108e0905f136a39bcd6ec1689457094c4/docs/product/audits/V081-VNEXT-R0-GAPS.md) |
| OPEN | NM-043 date-error text | VERIFIED locally. Focused assertions distinguish impossible, unrecognized, past and horizon errors with an actionable path. [Core evidence](https://github.com/vanasperena-ux/nukmiris/blob/04343ab13afc5007b3b7cc3df898b9ac629f55d6/vnext/evidence/r0-g1-n1/logs/test.log) |
| OPEN — owner-requested | NM-068 exact Spanish copy | VERIFIED. 15 focused cases cover the 13 approved CX IDs, including the CX-008 override. Owner verified Windows copy scenarios in RM-1. [Copy matrix](https://github.com/vanasperena-ux/nukmiris/blob/cc144b52347c1e2a5687e12d43c099e5296197d0/docs/product/rm1/CX-MATRIX.md) · [Owner RM-1 evidence](https://github.com/vanasperena-ux/nukmiris/pull/28#issuecomment-7226629344) |
| OPEN — owner-authorized | NM-069 synthetic reminders and attendance | VERIFIED locally. Four timing stages, correlated delivery and conditional follow-up, permission/STOP, restart and UNKNOWN custody, exact attendance and move. Owner 25/25 RM-1 overall and 2/2 focused runtime at accepted source. [Owner evidence](https://github.com/vanasperena-ux/nukmiris/pull/28#issuecomment-7226629344) |
| Authorized parity corrections | G1/G2, tenant/persona isolation, name capture | VERIFIED for local functionality. Natural intent and acknowledgement follow-on, typed booking/MOVE date navigation, controlled tenant switch, protected work and accepted name safety. Windows browser automation remains PARTIALLY VERIFIED as a separate gate. [Final Linux evidence](https://github.com/vanasperena-ux/nukmiris/tree/04343ab13afc5007b3b7cc3df898b9ac629f55d6/vnext/evidence/r0-g1-n1) · [Owner Windows record](https://github.com/vanasperena-ux/nukmiris/pull/30#issuecomment-7500708038) |
| Approved G3 exception / NM-070 owner-deferred | Manual coherent backup, isolated inert restore, future unattended backup | VERIFIED for manual/inert local workflow through runtime. ACCEPTED EXCEPTION for no unattended local schedule/retention. NM-070 remains DEFERRED to R3. [Roadmap v1.5](RELEASE_ROADMAP.md) · [RM-1 runtime evidence](https://github.com/vanasperena-ux/nukmiris/tree/cc144b52347c1e2a5687e12d43c099e5296197d0/vnext/evidence/rm1) |

## C. Remaining technical findings and dispositions

### NM-024 — structured uncertain recovery status

**Recommend VERIFIED for R0 local operations.** The legacy `booking:reconcile` and `management:reconcile` commands print the structured result. Their `uncertain` branch warns that custody remains protected and may exit zero. The vNext synthetic CLI has no equivalent arbitrary live reconciliation command. Its authenticated snapshot exposes `pendingEffects` and `UNKNOWN_OUTCOME_HELD`, and the local UI surfaces held work. Health is process reachability. Treat legacy `status: uncertain`, or an applicable local held/pending indication, as unresolved regardless of shell exit or HTTP status. Record the scoped incident for review, preserve its protection and require proof before calling it recovered. A diagnostic may persist after an event, so use the current pending state and applicable proof when deciding disposition.

The focused runtime replay checked restart, one original attempt, retained protection, no synthetic write and no retry. The added operational probe observed HTTP 200 while the authenticated snapshot reported one pending effect, `UNKNOWN_OUTCOME_HELD`, zero calendar entries and no confirmation. This is an observability distinction with high consequence if ignored, and no outstanding R0 custody defect was demonstrated. Automated generalized monitoring and real-provider reconciliation remain outside this finding. [R0 runtime source](https://github.com/vanasperena-ux/nukmiris/blob/d25d970f4ce3b1c3a6abf7975d6c20793145a5c7/vnext/local/r0-parity.test.mjs) · [Focused outputs](evidence/r0-final-readiness/)

### NM-025 — diagnostic script organization

**Recommend VERIFIED for scope, with a minor documentation clarification.** The eleven intended legacy scripts are tracked under `backend/scripts/`, and the package commands and checkpoint docs identify the intended configuration, status, reconciliation, reliability, reminder and backup entrypoints. vNext groups its synthetic CLI, runtime, smoke, capacity and inert-restore tools under `vnext/local/`, with documented commands and isolated runtime fixtures. Some legacy commands can contact real providers, so their documented authorization and environment requirements matter. The restart inspector is read-only and hash-references private values, but the historical copy-to-root instructions can obscure its tracked location. From `backend/`, its tracked entrypoint is `node scripts/inspect-restart.cjs`; use only an authorized disposable copy of the compatible local database.

A targeted scan of both tracked tool directories for key headers and common provider-token or hardcoded-secret patterns found one scripted synthetic redaction value in `platform.test.mjs` and no evidence of embedded live credentials. This is a targeted inspection, not a repository-wide secret attestation. No provider commands were executed. Low discoverability impact and no material operational or safety blocker. Modernize the inspector invocation note when documentation is approved. [Legacy script tree](https://github.com/vanasperena-ux/nukmiris/tree/d25d970f4ce3b1c3a6abf7975d6c20793145a5c7/backend/scripts) · [Restart guide](https://github.com/vanasperena-ux/nukmiris/blob/d25d970f4ce3b1c3a6abf7975d6c20793145a5c7/backend/RESTART_INVESTIGATION.md) · [vNext CLI](https://github.com/vanasperena-ux/nukmiris/blob/d25d970f4ce3b1c3a6abf7975d6c20793145a5c7/vnext/local/cli.mjs)

### Availability deadline

**Recommend ACCEPT WITH LIMITATION.** The supported synthetic search uses a single **1,000 ms** budget, including reads and slot calculation. The internal optional budget accepts 1–10,000 ms. This is separate from SQL lock timeouts and the legacy live provider’s **15,000 ms per request**, with retries disabled on that provider path. The existing contract uses 30 initial days, 15-day extensions, three target dates and a 365-day default maximum. It aborts on an incomplete, changed, invalid or late read, including after finding one date. A late read can still finish in the background. The search rejects before using its result.

| Probe at corrected SHA | Observed result |
| --- | --- |
| Ordinary in-memory synthetic week | 44.05 ms, 1 read, 3 target dates, 30-day initial window |
| Sparse availability | 18.82 ms, 2 reads, ranges end at days 30 and 45, 3 target dates |
| Complete closed-calendar search | 3.67 ms, 24 reads, 365-day boundary, no offers |
| Delayed extension with an existing candidate date | Rejected `READ_DEADLINE` at 1,000.68 ms (1,000 ms) and 119.47 ms (120 ms) |
| Retry with a responsive reader | Same search returned the three dates in 27.72 ms and 15.61 ms |

These are measured Linux synthetic observations, not Windows latency benchmarks or production performance targets. An exclusive lock on the disposable calendar table produced `AVAILABILITY_HELD` after 1,147 ms from submit with zero operations and zero replies. After releasing the lock, the same input completed with an offer and no booking. This distinguishes a fail-closed deadline from an empty-availability result. A stressed or persistently unavailable local read can delay the customer's reply. Treat an `INPUT_HELD / AVAILABILITY_HELD` case as pending investigation until the original input progresses or the existing guarded recovery process gives a disposition. No correctness defect or misleading confirmation was demonstrated. Keep the budget and limitation explicit. [Availability implementation](https://github.com/vanasperena-ux/nukmiris/blob/d25d970f4ce3b1c3a6abf7975d6c20793145a5c7/vnext/src/domain/availability.ts) · [Legacy contract](https://github.com/vanasperena-ux/nukmiris/blob/d25d970f4ce3b1c3a6abf7975d6c20793145a5c7/backend/DYNAMIC_AVAILABILITY.md) · [Measured stdout](evidence/r0-final-readiness/availability.log)

### Windows browser automation

**Moderate evidence gap, no demonstrated product failure.** The owner record identifies npm argument forwarding as the cause of the observed `spawn ENOENT` invocation. Passing an existing Edge path directly to Node bypassed npm and reached the R0 scenario PASS marker. That owner process still exited 1. Final Corrections and Reminders exited nonzero with no confirmed PASS. Exact original PowerShell command lines and separate full stdout/stderr were not attached to the public owner record reviewed here, so the forwarded bytes and the later aborts cannot be independently reconstructed. In particular, the latter two runs could have assertion, startup or cleanup failures. They remain incomplete Windows evidence. [Owner record](https://github.com/vanasperena-ux/nukmiris/pull/30#issuecomment-7500708038)

Source inspection found a shared lifecycle hazard. `localFixture(t)` registers database/worker/profile teardown first. Browser process and CDP callbacks register later. The browser profile is under the fixture root. Node 24's hooks run in registration order in the attached model, so directory removal can run before browser shutdown. On Windows, a still-open Edge profile is a plausible cause of a teardown exception after a scenario PASS. At the exact candidate on Linux, direct Chromium execution reproduced a real teardown failure. Final Corrections printed `finalBrowser:PASS`, then Node reported `ENOTEMPTY` removing `browser/Default`. The Node process lingered with the launched browser still open. After terminating that verified, fixture-owned browser process, Node completed TAP with **0 pass / 1 fail / 0 skip, exit 1**. Direct R0 and Reminders each exited zero. This is a reproduced harness defect. An external launcher that redirects only the browser profile to a separate disposable directory allowed Final Corrections to pass and exit zero, with no repository changes. Windows may encounter the same ordering problem. Its exact exception remains unconfirmed. [Linux Final Corrections failure](evidence/r0-final-readiness/final-browser.log)

The Linux model deliberately injects `EBUSY` and reproduces a PASS marker followed by a failed TAP summary and process exit 1. That establishes the mechanism and ordering hazard. The actual Windows root cause remains unconfirmed. The fixture's bounded `browser.kill()` wait also does not prove the browser tree exited before cleanup. [Shared fixture](https://github.com/vanasperena-ux/nukmiris/blob/d25d970f4ce3b1c3a6abf7975d6c20793145a5c7/vnext/local/test-fixture.mjs) · [Hook-order model](evidence/r0-final-readiness/windows-hook-model.log)

Safe native diagnostic on a fresh Windows clone and disposable fixture at the corrected SHA. This removes npm argument forwarding. Capture and preserve exit, stdout, stderr and TAP test/hook details per run. The selected executor is Linux, so the native workaround still needs an owner run. The Linux counterpart, separate-profile workaround and exit logs are in §D.

```powershell
git checkout --detach d25d970f4ce3b1c3a6abf7975d6c20793145a5c7
git rev-parse HEAD
git status --porcelain
cd vnext
node --version
npm.cmd --version
docker version
npm.cmd ci --ignore-scripts
$edge = 'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'
if (!(Test-Path -LiteralPath $edge -PathType Leaf)) { throw "Select the installed Edge executable" }
(Get-Item -LiteralPath $edge).VersionInfo.ProductVersion
foreach ($suite in 'r0-parity', 'final', 'reminders') {
  & node ".\local\$suite-browser.mjs" $edge 1> ".\$suite.stdout.log" 2> ".\$suite.stderr.log"
  $exit = $LASTEXITCODE
  "$suite exit=$exit"
}
```

**Proposed minimal harness diff, for separate approval only.** To address the reproduced lifecycle defect, add a browser-specific pre-teardown callback to the shared fixture and register it before teardown runs. Per affected script, close CDP, stop only the Edge instance launched for that fixture, confirm process exit within a bounded deadline and propagate cleanup failures. Preserve the test assertions and exit semantics. The following illustrates the ordering change. This is a proposal, and no fixture or product file was changed.

```diff
- t.after(async()=>{ await releaseResources(); await fs.rm(parent, options); });
+ t.after(async()=>{ try { await beforeRelease?.(); }
+                    finally { await releaseResources(); } });
+ // Remove the disposable browser profile after its process has exited.
+ t.after(async()=>{ await fs.rm(parent, options); });
- t.after(closeBrowser);
- t.after(closeCdp);
+ beforeRelease = async()=>{ closeCdp(); await stopAndConfirmOwnedBrowserExit(); };
```

If direct execution reports a suite assertion failure, classify that failure from its actual TAP trace before considering the teardown diff. The owner can accept a documented Windows browser automation exception based on native manual/runtime evidence plus clean Linux browsers. Until verified or explicitly excepted, this is an **open evidence gate**, and a PASS marker with nonzero exit stays a failure.

### Other recorded findings

- PR #30 N2 protected case uses conservative lookup-failed wording. Low usability impact, held booking stays protected. N3 the fault selector resets on reload while the synthetic server fault can persist. Test-control-only impact. Preserve both dispositions. [Claude PR #30 review](https://github.com/vanasperena-ux/nukmiris/pull/30#issuecomment-7291284259)
- RC-1 pagination can skip/repeat a slot after availability changes and refreshed slot views omit transient service metadata before selection. Existing exact selection and mutation checks remain. RM-1 notes on generic confirmation ambiguity, shared synthetic clock, narrow lock ordering and first-grant labeling retain their accepted nonblocking dispositions. [RC-1 closure](https://github.com/vanasperena-ux/nukmiris/pull/27#issuecomment-6932283285) · [RM-1 review](https://github.com/vanasperena-ux/nukmiris/pull/28#issuecomment-6965331484)
- N1 review follow-ups include conservative contextual lookup before natural booking, gaps in directly executed interruption cases, intentional held/use-button fallback, and picker timeout renewal with selection recheck. No blocking source finding. The scoped model supplements, and does not replace, executed tests. [N1 re-review](https://github.com/vanasperena-ux/nukmiris/pull/30#issuecomment-7466219263)

## D. Test and evidence ledger

| Evidence | Exact source and command | Result and attribution |
| --- | --- | --- |
| Prior Codex Linux RC-1 | `47f485b691c62dc8968ad2aec7cf6f05aaf7df93`; `npm test`, `npm run test:runtime`, RC-1 and Services browser suites | Core 749/749, runtime 49 pass / 0 fail / 2 native-only skips, browsers 2/2. Owner separately 5/5 manual overlap acceptance. Claude static and hash review, no independent Node execution. [Raw evidence](https://github.com/vanasperena-ux/nukmiris/tree/a33329e437a2fe5734b1da4afc6a447227777f31/vnext/evidence/rc1-overlap) |
| Prior Codex Linux RM-1 | `6a25e295a7b05860d0cb8207c0b4c57731af74e7`; `npm test`, `npm run test:runtime`, RM-1, RC-1 and Services browsers | Core 813/813, runtime 51 pass / 0 fail / 2 native-only skips, browsers 3/3. Owner separately 25/25 Windows scenarios plus abandoned move and 2/2 focused Windows automated runtime. Claude independently ran scratch PostgreSQL checks and reviewed source/copy, with no independent Node suite run. [Raw evidence](https://github.com/vanasperena-ux/nukmiris/tree/cc144b52347c1e2a5687e12d43c099e5296197d0/vnext/evidence/rm1) |
| Prior Codex Linux G1/G2 + N1 | `d25d970`; `npm test`, `npm run test:{r0,rm1,rc1}:runtime`, R0/RM-1/RC-1/Final Chromium, typecheck and scope | Core 993/993, focused runtime 3/3 + 2/2 + 3/3, browsers 4/4, gates exit zero. Node 24, PG 17.11, Chromium 156. Earlier full suite on `8ac4b88` is historical. [Final N1 raw evidence](https://github.com/vanasperena-ux/nukmiris/tree/04343ab13afc5007b3b7cc3df898b9ac629f55d6/vnext/evidence/r0-g1-n1) |
| Claude independent N1 technical review | `d25d970`, source and integrity checks, 270 model combinations | GO WITH CONDITIONS, zero model violations, no independent Node/Chromium execution. Conditions included owner native run and remaining automation evidence. [Review](https://github.com/vanasperena-ux/nukmiris/pull/30#issuecomment-7466219263) |
| December 7 owner Windows, manual | `d25d970`, fresh disposable profile | 10/10 reported from owner screenshots, including N1 after permission and quiet support. The public record gives scenario-by-scenario observations. Original screenshots were not accessible in the reviewed repository/comment. [Owner evidence](https://github.com/vanasperena-ux/nukmiris/pull/30#issuecomment-7500708038) |
| December 7 owner Windows, automated | `d25d970`, Node 24.21.0, PG 17.11, native `test:runtime`, `test:r0:runtime`, `test:rm1:runtime` | 56/56, 3/3, 2/2 reported from owner command output, with zero fails/skips. Focused counts overlap. W1 ACL and W9 fsync explicitly executed and passed, typecheck/scope passed. The public comment transcribes the results. Raw runtime output was not accessible for independent replay or checksum. [Owner evidence](https://github.com/vanasperena-ux/nukmiris/pull/30#issuecomment-7500708038) |
| December 7 owner Windows, core and Edge | `d25d970` | Core did not execute because runner uses a Unix Docker socket. npm Edge invocation ENOENT, direct R0 scenario marker then exit 1, Final and Reminders nonzero without confirmed PASS. No Windows browser automated pass claimed. [Owner evidence](https://github.com/vanasperena-ux/nukmiris/pull/30#issuecomment-7500708038) |

Linux core is the executable's core evidence. Porting it to native Windows is outside this assessment. If the owner or reviewer requires Windows core specifically, record the platform limitation explicitly in the disposition. Linux pass counts cannot be relabeled Windows.

Recomputed SHA-256 and byte lengths from Git objects for 16 RC-1 overlap and 26 RM-1 manifest payloads, and SHA-256 for all 16 N1 evidence entries. Each corresponding head diff is documentation/evidence only. That establishes the published evidence bytes, separate from running the commands. [Integrity stdout](evidence/r0-final-readiness/integrity.log)

### Focused checks executed for this assessment

See [commands, environment and fresh logs](evidence/r0-final-readiness/README.md). The probes use the exact candidate checkout and fresh synthetic fixtures. The hook model is an explicitly failing diagnostic demonstration. Read the run status and the TAP summary together.

## E. Approved exception and future scope

- G3 is already an **ACCEPTED EXCEPTION**. Manual coherent backup and isolated inert restore are the R0 scope. The approved exception covers the legacy unattended local 24-hour/keep-seven policy. NM-070 remains **DEFERRED to R3** for verified scheduled backups, safe retention/off-host custody and recovery objectives. [Roadmap](RELEASE_ROADMAP.md)
- Native Edge browser automation is an **unresolved finding**, with a possible owner-approved exception. The failed and unexecuted Windows cases remain classified separately in §D.
- Real WhatsApp and Google Calendar, provider onboarding, cloud, payments/billing and production compliance are outside R0. Synthetic work does not establish readiness for those capabilities. [Roadmap](RELEASE_ROADMAP.md)

## F. Release decision required

1. Resolve the Windows browser evidence gate with valid native Edge runs at the corrected SHA, or explicitly accept the exception based on the documented native manual/runtime and exact-candidate Linux evidence. If a harness fix is needed, approve it separately after the native trace identifies the fault. A raw log attachment would also make the existing Windows runtime record independently auditable.
2. Record owner agreement on the proposed register classifications, NM-024's operational rule, NM-025's documentation-only follow-up and the availability timeout limitation. Retain Linux-only core attribution. Seek confirmation of the evidence disposition if applying Claude's conditions via the explicit exception.
3. Record the owner's explicit R0 release GO and separate authorization to begin R1. Keep the approval tied to the exact tested SHA and the accepted exception list.

## G. R1 transition

Start R1 after the owner closes the R0 evidence and release gates and explicitly authorizes the transition. Roadmap v1.5 calls for the real owner-facing mobile-first, installable web app, including configuration for services, employees and businesses, owner sign-in/roles, scheduling controls, manual customer/appointment work and the already scoped synthetic import. That work builds on R0's accepted local semantics. Provider activation, cloud and commercial work follow their existing gates. [R1 roadmap](RELEASE_ROADMAP.md#r1--services-and-installable-mobile-first-owner-pwa)
