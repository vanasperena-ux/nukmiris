# Reproducing the focused β identity checks

[PR #37](https://github.com/vanasperena-ux/nukmiris/pull/37) · [Filtered run record](results.log) · [Review scope](README.md)

One uninterrupted run on the clean published implementation `612153be81192ddb8a9c7a4063dd0f7e5ff15bc3` exited successfully in 159 seconds by the runner clock. The runner checked HEAD, worktree cleanliness and the absence of running containers before and after testing. Linux Docker, Node 24 and Chromium versions, available storage, commands, exit status and assertion names appear in the record. Preflight included default and sample loopback ports. Suites ran serially using isolated synthetic state.

| Check | Result |
|---|---|
| Type check, scope, build and integrity | All passed. 17 digests match. Manifest extends the accepted prefix. Prior SQL files match byte for byte. No changes to the R0 application or domain directories. |
| Ledger, backup and recovery | 3 passed including 015 → 016 rollback, binding and age checks |
| Staff access and authentication | 14 passed including two parent tests |
| Owner and listener regression | 8 passed including one parent test |
| Headless Chromium | 1 passed with 360, 390 and 1280 CSS pixel checks, fragment history, team access and CLI identity controls |
| Tagged R0 crash, upgrade and restart | 2 passed. Compared complete ordered row values across 15 tables per case around upgrade. Attendance survived. UNKNOWN remained held without retry. |
| Node test totals | **28 passed, 0 failed, 0 skipped, 0 cancelled** including parent tests |

These are focused checks. Unchanged α suites were not repeated wholesale. Development trials informed fixes to test teardown, missing fixture credential expectations and timestamp handling before this run. Only the run on the published SHA is counted. The browser produced host diagnostics including Crashpad, D-Bus, process priority, NSS and TLS errors. The automated UI assertions and teardown passed. Browser diagnostics and transient debugger endpoints are excluded from the published log. No claim of network auditing, a native installation, Windows, Edge, device support or independent approval follows from these results.

## Replay in an isolated Linux workspace

Use a fresh clone with the candidate, its parent and the annotated R0 tag available, an idle dedicated Docker engine, Python 3, Bash, Git, Chromium, Node 24 and at least 3 GiB free **after** installing dependencies and caching the pinned image. Do not use a populated profile or the owner's machine. The existing Chromium harness uses an ephemeral profile and disables Chromium sandboxing, so use only a disposable isolated runner with synthetic local pages. Keep all raw logs private.

Save the three fenced listings under their filenames in an empty directory outside the clone. The example assumes the repository at `/workspace/nukmiris`. Adjust every absolute repository path in the cross-version listing if relocated. The cross-version harness extracts the tagged R0 tree into a fresh temp directory, shares installed dependencies, inserts the candidate upgrade between crash and restart in the tagged test cases and compares persisted data. It depends on that exact tag's line layout. Discard the isolated workspace after inspection.

```bash
# From the directory containing the three listings
set -euo pipefail
umask 077
candidate=612153be81192ddb8a9c7a4063dd0f7e5ff15bc3
repo=/workspace/nukmiris
test "$(git -C "$repo" rev-parse HEAD)" = "$candidate"
(cd "$repo/vnext" && npm ci)
docker pull postgres@sha256:839fbb5a4942a7758dd93e18b42ea5649807491a0545b5eeeb8f0b8bb11857a5
mkdir evidence
bash validate.sh "$candidate" "$PWD/evidence" "$repo/vnext" >evidence/run.log 2>&1
cat evidence/run.log
```

The wrapper stops at the first nonzero exit. Verify all suite counts, skips, failures, row comparisons, digests and the final COMPLETE line. Raw log hashes identify the original files only. Timestamps, identifiers and durations vary on a rerun.

## validate.sh

```bash
#!/usr/bin/env bash
set -euo pipefail
expected=$1
out=$2
cd "$3"
export npm_config_update_notifier=false
test "$(git rev-parse HEAD)" = "$expected"
test -z "$(git status --porcelain)"
date -u; git rev-parse HEAD; git rev-parse 'r0-local-synthetic^{}'; git diff --check HEAD^ HEAD
node --version
chromium --version
docker info --format '{{.ServerVersion}} {{.Driver}} {{.OSType}}'
docker image inspect postgres@sha256:839fbb5a4942a7758dd93e18b42ea5649807491a0545b5eeeb8f0b8bb11857a5 --format '{{.Id}}'
df -h .; df -i .
test -z "$(docker ps -q)"
python3 - <<'PY'
import socket,shutil
assert shutil.disk_usage('.').free > 3*1024**3
for port in [3077,3078,15432,20222,24333,28666,31477]:
 with socket.socket() as s:s.bind(('127.0.0.1',port))
print("No running containers. Default ports and four sample dynamic loopback ports available. One suite at a time. Tests select free ports at runtime.")
PY
run_suite(){
  name=$1; shift
  printf '%s %s ' "$(date -u +%FT%TZ)" "$name"; printf '%s ' "$@"; echo
  "$@" > "$out/$name.log" 2>&1 || { code=$?; echo "FAIL $name exit=$code"; exit $code; }
  grep -E '^ℹ (tests|pass|fail|skipped|cancelled)|^﹣|^PASS:' "$out/$name.log" || true
  echo "PASS $name exit=0"
}
run_suite typecheck npm run typecheck
run_suite scope npm run check:scope
run_suite build npm run build
run_suite integrity python3 "$out/../integrity.py"
run_suite migrations node --test --test-concurrency=1 local/owner-upgrade.test.mjs
run_suite access node --test --test-concurrency=1 local/staff.test.mjs
run_suite owner node --test --test-concurrency=1 local/owner.test.mjs
run_suite browser node local/owner-browser.mjs
run_suite custody bash "$out/../cross-version.sh" "$expected"
test -z "$(docker ps -q)"
test "$(git rev-parse HEAD)" = "$expected"
test -z "$(git status --porcelain)"
date -u; df -h .; echo "COMPLETE $expected"
```

## integrity.py

```python
import json, subprocess as sp, hashlib
from pathlib import Path
sha="3fc6d16c3649466db30e21f9750eea3e0f667dd7"
root=Path('src/infrastructure/postgres')
def prior(p):
    return sp.check_output(['git','show',sha+':vnext/'+str(p)])
manifest=json.loads((root/'manifest.json').read_text())
old=json.loads(prior(root/'manifest.json'))
assert manifest[:-1]==old
for m in manifest:
    p=root/m['name']
    assert hashlib.sha256(p.read_bytes().replace(b'\r\n',b'\n')).hexdigest()==m['sha256']
    if m in old: assert p.read_bytes()==prior(p)
sp.run(['git','diff','--exit-code',sha,'HEAD','--','src/application','src/domain'],check=True)
print('PASS: 001-015 and roles.sql byte-identical, 17/17 digests match, previous manifest is an exact prefix, R0 application and domain unchanged')
```

## cross-version.sh

```bash
#!/usr/bin/env bash
set -euo pipefail
cd /workspace/nukmiris
base=6fa6d16562f194bfbe67ab7399bb4e51a29934d3
candidate=$1
test "$(git rev-parse HEAD)" = "$candidate"
test "$(git rev-parse 'r0-local-synthetic^{}')" = "$base"
test -z "$(git status --porcelain)"
date -u
echo "Source $base destination $candidate"
docker info --format '{{.ServerVersion}}'
df -h .
test -z "$(docker ps -q)"
python3 - <<'PYTHON'
import socket,shutil
assert shutil.disk_usage('.').free > 3*1024**3
for n in (3077,3078,15432):
 with socket.socket() as sock:sock.bind(("127.0.0.1",n))
print('Loopback preflight OK')
PYTHON
root=$(mktemp -d /tmp/nm-accepted.XXXXXXXX)
git archive "$base" vnext | tar -x -C "$root"
ln -s "$PWD/vnext/node_modules" "$root/vnext/node_modules"
cd "$root/vnext"
npm run build
cd local
(
cat <<'NODE'
import {upgradeOwner} from '/workspace/nukmiris/vnext/local/owner-admin.mjs';
import {freeLoopbackPort} from '/workspace/nukmiris/vnext/local/command-lock.mjs';
import {start as alphaStart,stopWorker} from '/workspace/nukmiris/vnext/local/runtime.mjs';
async function migrateAndStart(s,port){
  await stopWorker(s);
  const db=new pg.Client(connection(s));
  await db.connect();
  try {
    const snapshot=async()=>{
      const result={};
      for(const table of ['appointment','appointment_service','rc1_history','protection','operation','attempt','local_ledger','rm1_schedule','rm1_job','rm1_response','rm1_receipt','rm1_event','rm1_clock','permission_head','permission_event']){
        result[table]=(await db.query('SELECT to_jsonb(t) FROM core.'+table+' t ORDER BY to_jsonb(t)::text')).rows;
      }
      return result;
    };
    const before=await snapshot();
    const result=await upgradeOwner(s,s.id,await freeLoopbackPort());
    assert.ok(result.upgraded&&result.backup.coherent);
    assert.equal((await db.query('SELECT * FROM core.schema_migration')).rowCount,17);
    assert.deepEqual(await snapshot(),before);
    console.log('R0 -> 014 + 015 + 016 verified rows',Object.fromEntries(Object.entries(before).map(([t,v])=>[t,v.length])));
  }finally{await db.end();}
  return alphaStart(s,port);
}
NODE
sed -n '1,19p;20s/.*/test("Tagged R0 attendance across crash, 014 + 015 + 016 and beta restart", {timeout:240000},async t=>{/p;21,27p;28s/await start(s,/await migrateAndStart(s,/p;32p;33s/.*/test("Tagged R0 UNKNOWN across crash, 014 + 015 + 016 and beta restart", {timeout:240000},async t=>{/p;34s/await start(s,/await migrateAndStart(s,/p;35p' reminders.test.mjs
) | node

test -z "$(docker ps -q)"
date -u
echo "COMPLETE $candidate"
```
