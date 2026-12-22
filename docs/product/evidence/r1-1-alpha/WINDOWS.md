# DEF-α-01 · Native Windows acceptance

**Closed for [d43af451fe07a1207c27576520ec8ab6e86378dc](https://github.com/vanasperena-ux/nukmiris/commit/d43af451fe07a1207c27576520ec8ab6e86378dc) only.** The owner confirmed both the targeted regressions and the default Windows walkthrough requested in the [independent review of PR #36](https://github.com/vanasperena-ux/nukmiris/pull/36#issuecomment-7930693421).

## Targeted regressions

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

## Default Windows walkthrough · passed

The owner ran all four commands successfully in a fresh verification clone without the `--state-dir` workaround.

```powershell
npm.cmd run demo:prepare
node local/cli.mjs owner-init --confirm $instance
node local/cli.mjs owner-start
npm.cmd run demo:stop
```

The owner confirmed database preparation, migration, a coherent private backup, owner listener startup and clean shutdown. The original owner test database remained unchanged.

## Scope of acceptance

These are owner-reported native results. The duration above applies to the automated tests only. The [portable run](reviewed.log) retains its own platform-specific skips.

This closes the DEF-α-01 Windows path condition within AT-27. Native Windows acceptance of [3fc6d16c3649466db30e21f9750eea3e0f667dd7](https://github.com/vanasperena-ux/nukmiris/commit/3fc6d16c3649466db30e21f9750eea3e0f667dd7) and migration 015 remains unverified. The rest of AT-27, the integrated AT-28 Windows 11/Edge gate, final α acceptance and β authorization remain separate.
