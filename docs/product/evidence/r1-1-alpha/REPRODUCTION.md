# Reproduction on disposable Linux fixtures

The following runner snapshots accompany the [records and review request](README.md). Commands assume two separate clean checkouts with locked dependencies installed under vnext, the accepted tag and original candidate in git history, Node 24, pinned PostgreSQL available through Docker and Chromium on PATH. Use synthetic fixtures and unused loopback ports only. Never point a runner at an existing owner profile. Start each command in the runner directory. Create new output folders for each reproduction. Keep integrity.py beside the correction output folder. Adapt absolute checkout paths in the supplementary harness for a different host. The original environment used /workspace/reviewed-alpha for d43af45 and /workspace/nukmiris for 3fc6d16.

Run each command only after the previous one exits successfully. Each primary runner rechecks the SHA, available space, Docker, image identity, loopback sockets and clean checkout. Tests provision their own isolated instances. The integrity assertion also requires the earlier candidate in Git. Record results separately from the original runs.

```bash
set -e
mkdir reviewed correction
bash validated-run.sh d43af451fe07a1207c27576520ec8ab6e86378dc "$PWD/reviewed" /workspace/reviewed-alpha/vnext >reviewed/run.log 2>&1
bash correction-run.sh 3fc6d16c3649466db30e21f9750eea3e0f667dd7 "$PWD/correction" /workspace/nukmiris/vnext >correction/run.log 2>&1
bash cross-version.sh >cross-version.log 2>&1
```

The cross-version harness extracts the unchanged R0 test setup into a temporary directory. It selects the two crash scenarios by line number on that exact tag, inserts the upgrade at restart and keeps their post-restart assertions. It does not run the remaining backup steps of the first original test. The focused owner and migration suites exercise backup and restore separately.

## validated-run.sh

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
run_suite runtime npm run test:runtime
run_suite parity node --test --test-concurrency=1 local/r0-parity.test.mjs
run_suite owner node --test --test-concurrency=1 local/owner.test.mjs
for script in owner-browser r0-parity-browser services-browser rc1-browser reminders-browser browser-smoke final-browser; do
 run_suite "$script" node "local/$script.mjs"
done
test -z "$(docker ps -q)"
test "$(git rev-parse HEAD)" = "$expected"
test -z "$(git status --porcelain)"
date -u; df -h .; echo "COMPLETE $expected"
```

## correction-run.sh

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
run_suite owner node --test --test-concurrency=1 local/owner.test.mjs local/owner-upgrade.test.mjs
run_suite path node --test --test-concurrency=1 local/platform.test.mjs local/command-lock.test.mjs
run_suite parity node --test --test-concurrency=1 local/r0-parity.test.mjs local/reminders.test.mjs local/rc1.test.mjs
for script in owner-browser rc1-browser reminders-browser; do
 run_suite "$script" node "local/$script.mjs"
done
test -z "$(docker ps -q)"
test "$(git rev-parse HEAD)" = "$expected"
test -z "$(git status --porcelain)"
date -u; df -h .; echo "COMPLETE $expected"
```

## integrity.py

```python
import json, subprocess as sp, hashlib
from pathlib import Path
sha="d43af451fe07a1207c27576520ec8ab6e86378dc"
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
print('PASS: 001-014 and roles.sql byte-identical, 16/16 digests match, previous manifest is an exact prefix, R0 application and domain unchanged')
```

## cross-version.sh

```bash
#!/usr/bin/env bash
set -euo pipefail
cd /workspace/nukmiris
base=6fa6d16562f194bfbe67ab7399bb4e51a29934d3
candidate=3fc6d16c3649466db30e21f9750eea3e0f667dd7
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
    assert.equal((await db.query('SELECT * FROM core.schema_migration')).rowCount,16);
    assert.deepEqual(await snapshot(),before);
    console.log('R0 -> 014 + 015 verified rows',Object.fromEntries(Object.entries(before).map(([t,v])=>[t,v.length])));
  }finally{await db.end();}
  return alphaStart(s,port);
}
NODE
sed -n '1,19p;20s/.*/test("Tagged R0 attendance across crash, 014 + 015 and alpha restart", {timeout:240000},async t=>{/p;21,27p;28s/await start(s,/await migrateAndStart(s,/p;32p;33s/.*/test("Tagged R0 UNKNOWN across crash, 014 + 015 and alpha restart", {timeout:240000},async t=>{/p;34s/await start(s,/await migrateAndStart(s,/p;35p' reminders.test.mjs
) | node

test -z "$(docker ps -q)"
date -u
echo "COMPLETE $candidate"
```
