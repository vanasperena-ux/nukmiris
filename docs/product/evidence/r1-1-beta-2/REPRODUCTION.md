# Reproduce on disposable Linux profiles

Use a fresh full clone with the reviewed parent, PR 2 and the annotated r0-local-synthetic tag. Use an isolated Docker engine, Bash, Python 3, Node 24, Chromium and the pinned PostgreSQL 17.11 image. Keep private logs outside the clone. No real accounts or existing user state. The existing browser harness uses a disposable local Chromium profile with browser sandboxing disabled. Use an isolated test machine only.

## Reviewed PR 1 regression

At 612153be81192ddb8a9c7a4063dd0f7e5ff15bc3 in vnext with dependencies installed and built, run the following. The five files ran together with zero skips. These ten results are separate from the candidate run.

```bash
node --test --test-concurrency=1 local/{services,services-n1,r0-parity,rc1,reminders}.test.mjs
```

## PR 2 validation

Save the three source listings below in an empty directory outside the disposable candidate clone. Set the clone path consistently in both the command and cross-version listing. Use the exact candidate at HEAD. No existing containers may run. Allow more than 3 GiB free after caching dependencies and the image. The harness checks loopback ports before launch.

```bash
set -euo pipefail
umask 077
candidate=e73360bde15d0f11b7f971b9b2e5f195ac1331cd
repo=/workspace/nukmiris
test "$(git -C "$repo" rev-parse HEAD)" = "$candidate"
(cd "$repo/vnext" && npm ci)
docker pull postgres@sha256:839fbb5a4942a7758dd93e18b42ea5649807491a0545b5eeeb8f0b8bb11857a5
mkdir evidence
bash validate.sh "$candidate" "$PWD/evidence" "$repo/vnext" >evidence/run.log 2>&1
cat evidence/run.log
```

The harness uses the prior tagged R0 reproduction with the ledger expectation increased to 18. It inserts the candidate upgrade after the crash and before restart, compares all rows in 15 tables at that boundary and runs the original attendance and UNKNOWN assertions. The tagged source line numbers are intentional. The migration test independently constructs 016 using the preserved scripts and seeds synthetic split shifts and conflicts.

Review exit codes, individual suite counts and final COMPLETE. The inputs to the published evidence exclude private state, temporary browser endpoints and Chromium host diagnostics. Local headless Chromium emitted platform and TLS diagnostics during development. No network audit or native device result is claimed. Development runs caught an SQL alias syntax error and a positional test comparison that misplaced roles.sql in a name-sorted ledger. Both were corrected before publication. Only the pinned executions are counted. Raw hashes identify the original artifacts and vary on replay.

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
sha="612153be81192ddb8a9c7a4063dd0f7e5ff15bc3"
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
print('PASS: 001-016 and roles.sql byte-identical, 18/18 digests match, previous manifest is an exact prefix, R0 application and domain unchanged')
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
    assert.equal((await db.query('SELECT * FROM core.schema_migration')).rowCount,18);
    assert.deepEqual(await snapshot(),before);
    console.log('R0 -> 014 + 015 + 016 + 017 verified rows',Object.fromEntries(Object.entries(before).map(([t,v])=>[t,v.length])));
  }finally{await db.end();}
  return alphaStart(s,port);
}
NODE
sed -n '1,19p;20s/.*/test("Tagged R0 attendance across crash, 014 + 015 + 016 + 017 and beta restart", {timeout:240000},async t=>{/p;21,27p;28s/await start(s,/await migrateAndStart(s,/p;32p;33s/.*/test("Tagged R0 UNKNOWN across crash, 014 + 015 + 016 + 017 and beta restart", {timeout:240000},async t=>{/p;34s/await start(s,/await migrateAndStart(s,/p;35p' reminders.test.mjs
) | node

test -z "$(docker ps -q)"
date -u
echo "COMPLETE $candidate"
```
