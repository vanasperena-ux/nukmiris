# R1.1-β · Windows 11 and Edge verification

**Pending and blocked on review.** See the [smoke correction and integrated evidence](SMOKE.md). No native execution is recorded here. These steps are for a disposable integrated acceptance run after independent review. The [α PowerShell result](../r1-1-alpha/WINDOWS.md) covers α only. The [additional PR 2 scenarios](../../R1-ACCEPTANCE-PLAN.md#integrated-β-windows-11-and-edge-additions) remain required.

Before final acceptance, record explicit owner acknowledgement of each R0 test-only change separately.

- [ ] Parity synchronization on 7cec6d8 at the former lines 125 and 160. Same status requirement and wait budget.
- [ ] Smoke date selection on 2f98b21 at the former line 24. Same exact button count and subsequent checks.

## 1. Isolate and pin

Use a fresh NTFS clone in a mixed-case folder, Node 24, Docker Desktop in Linux container mode, Edge stable, sufficient disk for the pinned image and simultaneous backup and restore, and a dedicated local synthetic test account. No existing profile, provider credentials, real email or shared browser profile. Keep private logs outside the checkout. Start in PowerShell at the clone root. Stop on any failed command or SHA mismatch. Do not clear another user's ports, processes or files.

```powershell
$ErrorActionPreference = 'Stop'
$sha = '2f98b213a014aad5acfcdd51575a4f2cd19e9621'
git fetch origin refs/pull/39/head
if ($LASTEXITCODE -ne 0 -or (git rev-parse FETCH_HEAD) -ne $sha) { throw 'Check review SHA' }
if (git status --porcelain) { throw 'Use a fresh clone' }
git switch --detach $sha
if ($LASTEXITCODE -ne 0 -or (git rev-parse HEAD) -ne $sha) { throw 'Wrong checkout' }
function Assert-NukMirisExit { if ($LASTEXITCODE -ne 0) { throw "Exit $LASTEXITCODE" } }
node --version
npm.cmd --version
docker info --format '{{.OSType}} {{.ServerVersion}}'
Assert-NukMirisExit
Get-PSDrive -PSProvider FileSystem
$edge = @("${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe",
          "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe") |
        Where-Object { Test-Path -LiteralPath $_ } | Select-Object -First 1
if (!$edge) { throw 'Locate Edge stable' }
(Get-Item -LiteralPath $edge).VersionInfo.ProductVersion
if (Get-NetTCPConnection -State Listen -LocalPort 3077,3078,15432 -ErrorAction SilentlyContinue) { throw 'Default ports occupied' }
if (Test-Path -LiteralPath vnext\.local-demo) { throw 'Existing profile' }
```

## 2. Automated gates before manual setup

Use the same clean checkout. Collect command, SHA, versions, exits, failures, skips, top-level and nested counts separately. Inspect each native-only test, including DEF-α-01. Do not carry Linux skips into the native verdict. The browser suites launch their own headless profiles with sandboxing disabled. Use only this isolated environment, local test pages and synthetic data. Never pass a personal profile to the harness. Capture TEMP contents and fixture-owned Edge processes before and after each suite as in the [R0 teardown record](../../R0-FINAL-READINESS.md). Investigate residual locks or live fixture processes. Do not terminate unrelated Edge processes.

```powershell
Push-Location backend
npm.cmd ci --ignore-scripts --no-audit --no-fund
Assert-NukMirisExit
npm.cmd test
Assert-NukMirisExit
Pop-Location
Set-Location vnext
npm.cmd ci
Assert-NukMirisExit
foreach ($script in 'typecheck','check:scope','build','test:runtime','test:capacity') {
  npm.cmd run $script
  Assert-NukMirisExit
}
node --test --test-concurrency=1 --test-name-pattern="L1 fixed-clock smoke:" dist/test/l1-availability.test.js
Assert-NukMirisExit
node --test --test-concurrency=1 local/owner-upgrade.test.mjs local/owner.test.mjs local/staff.test.mjs
Assert-NukMirisExit
foreach ($suite in 'r0-parity-browser','services-browser','rc1-browser','reminders-browser','browser-smoke','final-browser','capacity-browser','owner-browser') {
  node "local/$suite.mjs" $edge
  Assert-NukMirisExit
  Get-ChildItem -Force -LiteralPath $env:TEMP -Filter 'nukmiris-*'
  Get-CimInstance Win32_Process -Filter "Name = 'msedge.exe'" |
    Where-Object { $_.CommandLine -match 'nukmiris-(vnext-l2|capacity)-' } |
    Select-Object ProcessId
}
```

Require three named fixed-clock passes from the compiled test file (14:00 one-slot, 13:00 multi-slot, 14:30 exhausted). Each must check the next business day. Keep these separate from the native runtime counts. The direct command avoids the Linux Unix-socket harness on Windows.

For browser-smoke.mjs record serverNow, business timezone, booked start, booked date, offered labels and selected label. Verify the first offered day different from the booked date is typed, exactly three choices are enabled and the two times belong to that day. Confirm the remaining help, customer and isolation checks finish. Preserve any failure. Never change the clock or skip a check to obtain a pass.

Check the seven R0 browser suites and the additional owner suite independently. At the two corrected r0-parity-browser.mjs waits (139 and 175), verify “Conectado” within the existing 200 × 50 ms budget after delayed responses. A transient processing message is permitted. Stop on a timeout. Record elapsed time, status and sanitized bound input states and IDs. Preserve redacted child stderr for any startup failure. Treat a stuck turn as a possible worker defect. Keep all failures and do not widen the budget. Record availability deadline failures even if a diagnostic rerun passes. Do not increase time budgets, replay uncertain appointments, retry UNKNOWN sends or treat an unresolved provider effect as success.

## 3. Default walkthrough, no state-directory override

Still in vnext, use an interactive terminal. Use unique synthetic passwords at the hidden prompts. Never paste passwords, URLs with fragments, screenshots of a capability, state, cookies or private backups into GitHub.

```powershell
if (Test-Path -LiteralPath .local-demo) { throw 'Existing profile' }
npm.cmd run demo:prepare
Assert-NukMirisExit
$instance = (Get-Content -Raw -LiteralPath .local-demo/state.json | ConvertFrom-Json).id
if (!$instance) { throw 'Missing instance' }
$init = node local/cli.mjs owner-init --confirm $instance | ConvertFrom-Json
Assert-NukMirisExit
if (!$init.upgraded -or !$init.backup.coherent -or !$init.backup.private) { throw 'Check upgrade and backup' }
node local/cli.mjs owner-add --business synthetic-a --email owner-a@example.test
Assert-NukMirisExit
node local/cli.mjs owner-add --business synthetic-b --email owner-b@example.test
Assert-NukMirisExit
node local/cli.mjs owner-start
Assert-NukMirisExit
```

- [ ] Use the returned localhost app on 3078. Keep the fixture on 3077 isolated. Check the N favicon, **N – Iniciar sesión**, keyboard focus and no external logo link. Sign in as A. Verify centered business name, tab title, four labeled destinations and active page. Check narrow and desktop widths, zoom, long names and accented text.
- [ ] In Edge, use Tab and Shift+Tab through all four navigation buttons with Inicio active, then activate Más and repeat. Verify the white inset and contrasting outer outline against dark green and light surroundings at desktop and narrow widths, 100% and 200% zoom, and in installed mode. Verify focus remains visible when hovering, and in Windows contrast mode. The dark header has no interactive link or tab stop. Confirm Tab skips its static mark. Verify keyboard focus on the selected Próximas and Historial buttons as staff.
- [ ] Save step one, close Edge and restart the worker with the commands below. Resume at **Revisa el horario**. Finish, then reopen **Más → Configuración → Mi negocio**. Verify split periods, phone and integration values. Confirm edits without Guardar are discarded. Test an invalid save and a successful explicit save.
- [ ] In Mi negocio, record the original hours. Try a reversed interval, then remove all intervals. Both must produce a visible red explanation without a write. Restore the original hours and retry. Verify “Guardando…” is free of the error style and success appears only after the save. Repeat after an invalid telephone is rejected by the server. Verify persistence on reload.
- [ ] Before booking, change timezone on B and restart. Verify new synthetic offers and newly generated reminder text against the expected local date and time. With a future booking, an incompatible zone edit must fail. Use only the isolated R0 synthetic customer and reminder controls on the same PC. Keep consent explicit, with withdrawal and stale-session denial covered.
- [ ] Rename A without restart. Verify live header and **N – [new name]**, a fresh greeting, confirmation and synthetic reminder. B must remain unchanged. Test **Servicios** and **Equipo**, **+ Agregar**, **Guardar**, saving, success, error and stale-edit feedback. Check attendance and booked terms stay intact.

```powershell
npm.cmd run demo:stop
Assert-NukMirisExit
if ((Get-Content -Raw -LiteralPath .local-demo/state.json | ConvertFrom-Json).id -ne $instance) { throw 'Instance changed' }
node local/cli.mjs owner-start
Assert-NukMirisExit
```

## 4. Identity, installed Edge and cleanup

- [ ] Use a second isolated profile. A issues an invitation via **Más → Accesos**. Register staff@example.test and request access. Check unbound restrictions, the unverified-email warning and time on both approval surfaces. Approve only the original person. Test refusal after revocation, deactivation and reactivation. Never transfer the card.
- [ ] Run the β2-01 staff fixture above and inspect its results for 31 past, three future, one ongoing and one cutoff row. For the manual Edge check use a disposable approved employee with at least 30 past appointments and at least three future appointments. Check **Mis citas → Próximas** by default and newest-first **Historial**, next/previous pages, no duplicates at a fixed clock, no other employee data and denial after revocation. Automated fixtures tear down after the test. Record the manual check as pending if no matching longitudinal fixture is available.
- [ ] For simulated Google, begin linking from Mi cuenta. Type the displayed challenge ID at the private prompt and confirm the intended persona. In a case-varied path to this same clone, test all three operator commands below at their corresponding steps. Start password recovery before reading the mailbox. Test a successful reset and cancel a separate request. Verify replay and old sessions fail. Inspect Edge global history and address suggestions for join/reset retention, reporting only whether anything remained.
- [ ] Install the local app using Edge in the disposable profile. Check standalone relaunch, sign-in and explicit business switching with approved memberships in A and B, role-specific screens and title refresh. Verify previous tabs lose access. Confirm binding and switching keep the original 30-day absolute deadline and 14-day idle policy using the staff-suite expiry assertions. Record any unobserved native behavior separately.
- [ ] Check **Más → Mi cuenta → Cerrar sesión** as owner, staff and pending applicant. Verify title, previous customer content, Back, reload, relaunch and protected reads after logout. No saved credentials in browser storage. Record installation failure as a gap.

```powershell
Push-Location ((Get-Location).Path.ToUpperInvariant())
if ((Get-Content -Raw -LiteralPath .local-demo/state.json | ConvertFrom-Json).id -ne $instance) { throw 'Wrong instance' }
$requestId = Read-Host 'Synthetic challenge ID'
node local/cli.mjs test-google --confirm $instance --request $requestId --subject demo-staff
Assert-NukMirisExit
# After requesting recovery in the browser
node local/cli.mjs test-mailbox --confirm $instance --email staff@example.test
Assert-NukMirisExit
# After requesting a second recovery
node local/cli.mjs test-cancel-reset --confirm $instance --email staff@example.test
Assert-NukMirisExit
Pop-Location
npm.cmd run demo:stop
Assert-NukMirisExit
```

Verify shutdown and no fixture listener or process remains. Remove the installed test app and its disposable browser profiles after preserving sanitized results. Leave the original owner data untouched. Report each result as pass, fail or pending. Neither this procedure nor Edge emulation authorizes either phone. Both require their own reviewed transport, explicit permission and installed-device evidence.
