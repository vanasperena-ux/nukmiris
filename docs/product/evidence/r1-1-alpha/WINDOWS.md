# DEF-α-01 · Owner-reported native Windows result

The owner reports the following result against [d43af451fe07a1207c27576520ec8ab6e86378dc](https://github.com/vanasperena-ux/nukmiris/commit/d43af451fe07a1207c27576520ec8ab6e86378dc) on [draft PR #36](https://github.com/vanasperena-ux/nukmiris/pull/36).

```powershell
node --test --test-concurrency=1 --test-name-pattern="DEF-α-01" local/platform.test.mjs local/runtime.test.mjs
```

| Native run | Result |
|---|---|
| Passed | 3 |
| Failed | 0 |
| Skipped | 0 |
| Duration | 85,291.5776 ms |
| Native mixed-case CLI and worker regression | Passed |

This is owner testimony. No raw transcript or exact machine build was supplied for independent verification. Linux skips are recorded separately. The native automated check uses an explicit state directory. The owner still needs to confirm the separate **default owner-init and owner-start** walkthrough on a fresh case-varied Windows clone at this SHA. Keep that evidence distinct from subsequent migration 015 testing. No waiver or final acceptance is implied.

## Confirmation procedure for the outstanding walkthrough

Use a fresh disposable local NTFS clone of the stated revision, an unused path with a case-varied parent, Node 24 and Docker Desktop Linux containers. Never reset, seed, copy or reinitialize the existing owner profile. Stop on errors. Do not use ReFS or junction ancestors for case-alias testing. Keep all private paths, hashes, state, fixture URLs and passwords local. Confirm the git SHA and record OS, Node, Edge and Docker versions.

From a fresh vnext directory with default ports available, install locked dependencies and build. The example varies only the spelling at preparation. Both owner commands then use the default directory.

```powershell
if ((git rev-parse HEAD) -ne 'd43af451fe07a1207c27576520ec8ab6e86378dc') { throw 'Wrong candidate' }
if (Test-Path .local-demo) { throw 'Fresh clone required' }
$alternate = Join-Path (Split-Path $PWD.Path -Parent) 'VnExT'
if (!(Test-Path $alternate -PathType Container)) { throw 'Check local NTFS path' }
$prep = node local/cli.mjs prepare --state-dir (Join-Path $alternate '.local-demo') | ConvertFrom-Json
if ($LASTEXITCODE -ne 0) { throw 'Prepare failed' }
$result = node local/cli.mjs owner-init --confirm $prep.instance | ConvertFrom-Json
if ($LASTEXITCODE -ne 0 -or !$result.backup.coherent) { throw 'Initialization failed' }
if ((Get-Content .local-demo/state.json -Raw | ConvertFrom-Json).id -ne $prep.instance) { throw 'Identity mismatch' }
node local/cli.mjs owner-add --business synthetic-a --email owner@example.test
node local/cli.mjs owner-start
```

Use a unique synthetic password at the hidden prompts. Confirm the sign-in screen, authenticated business, reload and logout at localhost port 3078, then run `npm run demo:stop`. Report only the outcomes. The integrated Windows 11/Edge regression remains a later β gate.
