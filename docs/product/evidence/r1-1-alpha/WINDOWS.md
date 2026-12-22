# R1.1-α · Windows acceptance by revision

## A-1 · Corrected candidate walkthrough pending

**Open. No owner result recorded** for [3fc6d16c3649466db30e21f9750eea3e0f667dd7](https://github.com/vanasperena-ux/nukmiris/commit/3fc6d16c3649466db30e21f9750eea3e0f667dd7). This is the single remaining α condition in [Claude’s focused review](https://github.com/vanasperena-ux/nukmiris/pull/36#issuecomment-7932704816). The owner-init command and migration path changed. The earlier walkthrough cannot establish successful native initialization through 015. Only an owner report on this exact revision can close A-1.

### Short owner procedure

Use a fresh disposable Windows NTFS verification clone of PR #36 at the full SHA above. From the clone's `vnext` directory use PowerShell, Node 24, Docker Desktop with Linux containers, adequate free disk and available default ports. Keep the same default directory throughout. Leave the original owner database and all existing profiles untouched. Stop if the SHA differs, a state directory already exists, a required port is in use or any step fails. Never reset a profile or use `--state-dir` to obtain a pass.

**1. Verify the checkout and prepare.** Install locked dependencies in the fresh clone. Run the default preparation command and read the instance ID locally. Keep all state, output containing private paths, credentials and backup information private.

```powershell
$expected = '3fc6d16c3649466db30e21f9750eea3e0f667dd7'
if ((git rev-parse HEAD) -ne $expected) { throw 'Wrong revision' }
if (git status --porcelain) { throw 'Clean verification clone required' }
if (Test-Path -LiteralPath .local-demo) { throw 'Fresh clone required' }
npm.cmd ci
if ($LASTEXITCODE -ne 0) { throw 'Dependency installation failed' }
npm.cmd run demo:prepare
if ($LASTEXITCODE -ne 0) { throw 'Preparation failed' }
$instance = (Get-Content -LiteralPath .local-demo/state.json -Raw -ErrorAction Stop | ConvertFrom-Json).id
if (!$instance) { throw 'Missing instance ID' }
```

**2. Initialize and start.** Require a new upgrade, a coherent private backup and the same instance. The corrected startup checks the complete ledger through 015. Confirm the owner sign-in screen opens on localhost port 3078. No account creation, existing-profile conversion or phone is needed.

```powershell
$init = node local/cli.mjs owner-init --confirm $instance | ConvertFrom-Json
if ($LASTEXITCODE -ne 0 -or !$init.upgraded -or !$init.backup.coherent -or !$init.backup.private) { throw 'Check migration and backup' }
if ((Get-Content -LiteralPath .local-demo/state.json -Raw | ConvertFrom-Json).id -ne $instance) { throw 'Instance changed' }
node local/cli.mjs owner-start
if ($LASTEXITCODE -ne 0) { throw 'Owner startup failed' }
```

**3. Stop the verification instance** from that same directory. Confirm the CLI reports successful shutdown and the sign-in page is no longer served. If initialization or startup failed, preserve the error privately and stop only the identified disposable instance. Never stop another profile to free a port.

```powershell
npm.cmd run demo:stop
if ($LASTEXITCODE -ne 0) { throw 'Shutdown failed' }
```

**Owner report requested.** Provide the full SHA, default-path use, preparation, upgrade and coherent private backup results, listener startup and shutdown outcomes, and confirmation that the original database was untouched. Include a sanitized failure reason if applicable. No private state, IDs, backup hashes, credentials or URLs. The result remains pending until reported. This short check does not replace the integrated Windows 11/Edge AT-27/28 regression.

## Historical DEF-α-01 evidence on d43af45

**Closed for [d43af451fe07a1207c27576520ec8ab6e86378dc](https://github.com/vanasperena-ux/nukmiris/commit/d43af451fe07a1207c27576520ec8ab6e86378dc) only.** The owner confirmed both the targeted regressions and the default Windows walkthrough requested in the [independent review of PR #36](https://github.com/vanasperena-ux/nukmiris/pull/36#issuecomment-7930693421).

### Targeted regressions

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

### Default Windows walkthrough · passed

The owner ran all four commands successfully in a fresh verification clone without the `--state-dir` workaround.

```powershell
npm.cmd run demo:prepare
node local/cli.mjs owner-init --confirm $instance
node local/cli.mjs owner-start
npm.cmd run demo:stop
```

The owner confirmed database preparation, migration, a coherent private backup, owner listener startup and clean shutdown. The original owner test database remained unchanged.

### Scope of acceptance

These are owner-reported native results. The duration above applies to the automated tests only. The [portable run](reviewed.log) retains its own platform-specific skips.

This closes the DEF-α-01 Windows path condition within AT-27. Claude accepted the three targeted results as supporting evidence because fixture.mjs, runtime.test.mjs and platform.test.mjs are byte-identical in the correction. They were executed on d43af45 only. Native Windows acceptance of [3fc6d16c3649466db30e21f9750eea3e0f667dd7](https://github.com/vanasperena-ux/nukmiris/commit/3fc6d16c3649466db30e21f9750eea3e0f667dd7) and migration 015 remains unverified. The rest of AT-27, the integrated AT-28 Windows 11/Edge gate, final α acceptance and β authorization remain separate.
