# Native Windows Edge acceptance

Use a fresh checkout and disposable fixtures. The accepted product baseline is `d25d970f4ce3b1c3a6abf7975d6c20793145a5c7`. The harness candidate is `959374dad84cd6adb88c9d829df4dcf8d85fe894`. The executable product files are identical to the accepted baseline. Run directly with Node to pass an installed Edge path as one argument, including spaces.

Run from PowerShell with Docker Desktop in Linux-container mode and Node 24. Use a fresh checkout path that does not exist yet. Replace the Edge path only if your installed location differs.

```powershell
git clone https://github.com/vanasperena-ux/nukmiris.git nukmiris-r0-browser-check
if ($LASTEXITCODE -ne 0) { throw 'Clone failed' }
Set-Location nukmiris-r0-browser-check
git checkout --detach 959374dad84cd6adb88c9d829df4dcf8d85fe894
if ($LASTEXITCODE -ne 0) { throw 'Checkout failed' }
if ((git rev-parse HEAD) -ne '959374dad84cd6adb88c9d829df4dcf8d85fe894') { throw 'Wrong candidate' }
git status --porcelain
Set-Location vnext

$edge = 'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'
if (!(Test-Path -LiteralPath $edge -PathType Leaf)) { throw 'Set $edge to your installed msedge.exe path' }
$edge = (Resolve-Path -LiteralPath $edge).Path
$runRoot = Join-Path ([IO.Path]::GetTempPath()) ('nukmiris-r0-edge-' + [guid]::NewGuid())
$logs = Join-Path $runRoot 'logs'
$fixtures = Join-Path $runRoot 'fixtures'
New-Item -ItemType Directory -Path $logs,$fixtures | Out-Null

$previousTemp = $env:TEMP
$previousTmp = $env:TMP
try {
  $env:TEMP = $fixtures
  $env:TMP = $fixtures
  @(
    "SHA: $(git rev-parse HEAD)"
    "OS: $([Environment]::OSVersion.VersionString)"
    "Node: $(node --version)"
    "npm: $(npm.cmd --version)"
    "Edge: $((Get-Item -LiteralPath $edge).VersionInfo.ProductVersion)"
    "Docker: $(docker version --format '{{.Server.Version}}')"
  ) | Set-Content (Join-Path $logs 'environment.txt')

  npm.cmd ci --ignore-scripts 1> (Join-Path $logs 'install.stdout') 2> (Join-Path $logs 'install.stderr')
  if ($LASTEXITCODE -ne 0) { throw 'Dependency install failed' }
  npm.cmd run build 1> (Join-Path $logs 'build.stdout') 2> (Join-Path $logs 'build.stderr')
  if ($LASTEXITCODE -ne 0) { throw 'Build failed' }

  $scripts = @(
    'r0-parity-browser', 'final-browser', 'reminders-browser',
    'rc1-browser', 'services-browser', 'browser-smoke', 'capacity-browser'
  )
  foreach ($script in $scripts) {
    "node .\local\$script.mjs `"$edge`"" | Set-Content (Join-Path $logs "$script.command")
    & node ".\local\$script.mjs" $edge 1> (Join-Path $logs "$script.stdout") 2> (Join-Path $logs "$script.stderr")
    $code = $LASTEXITCODE
    "$script $code" | Tee-Object -FilePath (Join-Path $logs 'exits.txt') -Append
    Get-ChildItem -LiteralPath $fixtures -Force | Select-Object -ExpandProperty Name |
      Out-File (Join-Path $logs "$script.leftovers.txt")
    Get-CimInstance Win32_Process -Filter "Name = 'msedge.exe'" |
      Where-Object { $_.CommandLine -and $_.CommandLine.Contains($fixtures) } |
      Select-Object ProcessId, ParentProcessId |
      Out-File (Join-Path $logs "$script.fixture-processes.txt")
  }
} finally {
  $env:TEMP = $previousTemp
  $env:TMP = $previousTmp
}
"Evidence: $logs"
```

Acceptance checklist:

- Record the exact candidate SHA, Node/npm/Docker and Edge versions, commands and separate stdout/stderr for each suite.
- Require exit **0** and TAP **1 passed / 0 failed / 0 skipped** for each browser suite. A PASS string on its own is insufficient.
- Verify the fixture directory listing and fixture-owned Edge process list stay empty after each suite. Keep diagnostic output for any failure. Avoid stopping unrelated Edge processes or touching existing profiles.
- Publish the results for owner review. The earlier December 7 Windows application, ACL and fsync evidence stays attributed to the accepted product baseline. This separate run closes only the browser harness gate. R0 closure and R1 still require explicit owner authorization.
