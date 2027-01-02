# Reproduce the PR 3 correction

Use a disposable Linux host, Node 24, Chromium, Docker, Git, Bash, Python 3 and taskset. Keep at least 3 GiB free after caching dependencies and the pinned image. Use local synthetic data only. The browser harness runs with sandboxing disabled in a disposable profile. Use a dedicated isolated host without personal sessions. No other containers should be running. Use a host with logical CPU 0 available. This run had CPUs 0–2 available and a two-CPU quota.

Use a fresh full checkout at /workspace/nukmiris with the R0 tag. Save each listing in its own named file outside the checkout. Adjust absolute paths consistently if necessary. Start in that new empty private directory. The recorded run used the existing verified image and installed vnext dependencies. These setup commands prepare an equivalent new clone.

```bash
set -euo pipefail
umask 077
repo=/workspace/nukmiris
sha=7cec6d897852987f5ff0000f8453d3d244820309
git -C "$repo" fetch origin refs/pull/39/head --tags
test "$(git -C "$repo" rev-parse FETCH_HEAD)" = "$sha"
git -C "$repo" switch --detach "$sha"
test "$(git -C "$repo" rev-parse HEAD^)" = f87c9dd20a7e1b82b0e9ed1e4ca999b1be2059c1
(cd "$repo/vnext" && npm ci --no-audit --no-fund)
docker pull postgres@sha256:839fbb5a4942a7758dd93e18b42ea5649807491a0545b5eeeb8f0b8bb11857a5
mkdir evidence
bash run.sh >evidence/all.log 2>&1
```

The scripts stop on failure. Do not repeat a failed run as a substitute for investigation. For timeout or startup failures preserve the scoped diagnostic and redacted child stderr. Keep private logs outside version control. The load process was active for the whole additional run, with 36 CPU seconds over 38 elapsed seconds. The script terminates only its own CPU load. The two tagged upgrades adapt the original reminder tests in a temporary archive. The legacy archive uses the corrected commit.

Published extracts include command statuses, version and preflight data, Node results, scenario summaries, skip reasons and table counts. Each original stream has a SHA-256 before whitespace normalization and diagnostic filtering. Local browser debug endpoints, host, D-Bus and TLS warnings are excluded. Timestamps reflect the runner clock. Summaries in the control logs duplicate individual results. Use the individual Node test totals once. The legacy backend and eleven focused parity invocations are separate from the vnext total.

## run.sh

```bash
set -euo pipefail
umask 077
sha=7cec6d897852987f5ff0000f8453d3d244820309
repo=/workspace/nukmiris
bash streak.sh "$sha" "$PWD/evidence" "$repo/vnext" >evidence/streak.log 2>&1
bash validate.sh "$sha" "$PWD/evidence" "$repo/vnext" >evidence/run.log 2>&1
bash capacity.sh >evidence/capacity-run.log 2>&1
mkdir legacy
git -C "$repo" archive "$sha" backend | tar -x -C legacy
(cd legacy/backend && npm_config_cache=/tmp/nm-b3fix-cache npm ci --ignore-scripts --no-audit --no-fund >../../install.log 2>&1 && npm test >../../evidence/legacy.log 2>&1)
test -z "$(docker ps -q)"
test "$(git -C "$repo" rev-parse HEAD)" = "$sha"
test -z "$(git -C "$repo" status --porcelain)"
date -u; df -h .; echo "ALL COMPLETE $sha"
```

## streak.sh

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
run_suite build-before npm run build
for i in {01..10}; do
 test -z "$(docker ps -q)"
 run_suite parity-$i node local/r0-parity-browser.mjs
done
test -z "$(docker ps -q)"
taskset -c 0 python3 -c 'while True: pass' &
load_pid=$!
trap 'kill "$load_pid" 2>/dev/null || true' EXIT
taskset -pc "$load_pid"
run_suite parity-loaded node local/r0-parity-browser.mjs
ps -p "$load_pid" -o etimes,time,pcpu,comm
kill "$load_pid"
wait "$load_pid" || true
trap - EXIT
test -z "$(docker ps -q)"
test "$(git rev-parse HEAD)" = "$expected"
test -z "$(git status --porcelain)"
date -u; echo "COMPLETE $expected"
```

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
run_suite runtime npm run test:runtime
run_suite migrations node --test --test-concurrency=1 local/owner-upgrade.test.mjs
run_suite access node --test --test-concurrency=1 local/staff.test.mjs
run_suite owner node --test --test-concurrency=1 local/owner.test.mjs
run_suite browser node local/owner-browser.mjs
for suite in r0-parity-browser services-browser rc1-browser reminders-browser browser-smoke final-browser; do run_suite "$suite" node "local/$suite.mjs"; done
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
sha="f87c9dd20a7e1b82b0e9ed1e4ca999b1be2059c1"
root=Path('src/infrastructure/postgres')
def prior(p):
    return sp.check_output(['git','show',sha+':vnext/'+str(p)])
manifest=json.loads((root/'manifest.json').read_text())
old=json.loads(prior(root/'manifest.json'))
assert manifest==old and len(old)==19
for m in manifest:
    p=root/m['name']
    assert hashlib.sha256(p.read_bytes().replace(b'\r\n',b'\n')).hexdigest()==m['sha256']
    if m in old: assert p.read_bytes()==prior(p)
sp.run(['git','diff','--exit-code',sha,'HEAD','--','src/application','src/domain','local/web','local/booking-worker.mjs'],check=True)
print('PASS: 001-018 and roles.sql byte-identical, 19/19 digests match, previous manifest is unchanged, R0 application and domain unchanged')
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
    assert.equal((await db.query('SELECT * FROM core.schema_migration')).rowCount,19);
    assert.deepEqual(await snapshot(),before);
    console.log('R0 -> 014 + 015 + 016 + 017 + 018 verified rows',Object.fromEntries(Object.entries(before).map(([t,v])=>[t,v.length])));
  }finally{await db.end();}
  return alphaStart(s,port);
}
NODE
sed -n '1,19p;20s/.*/test("Tagged R0 attendance across crash, 014 + 015 + 016 + 017 + 018 and beta restart", {timeout:240000},async t=>{/p;21,27p;28s/await start(s,/await migrateAndStart(s,/p;32p;33s/.*/test("Tagged R0 UNKNOWN across crash, 014 + 015 + 016 + 017 + 018 and beta restart", {timeout:240000},async t=>{/p;34s/await start(s,/await migrateAndStart(s,/p;35p' reminders.test.mjs
) | node

test -z "$(docker ps -q)"
date -u
echo "COMPLETE $candidate"
```

## capacity.sh

```bash
#!/usr/bin/env bash
set -euo pipefail
out=$PWD/evidence
cd /workspace/nukmiris/vnext
sha=7cec6d897852987f5ff0000f8453d3d244820309
check_state(){
  date -u
  df -h .
  git rev-parse HEAD
  test "$(git rev-parse HEAD)" = "$sha"
  test -z "$(git status --porcelain)"
  test -z "$(docker ps -q)"
}
check_state
node --test --test-concurrency=1 local/capacity.test.mjs >"$out/capacity.log" 2>&1
grep '^ℹ ' "$out/capacity.log"
node local/capacity-browser.mjs >"$out/capacity-browser.log" 2>&1
grep '^ℹ ' "$out/capacity-browser.log"
check_state
echo "COMPLETE $sha"
```

## Actual interruption and scoped diagnostics

The integrated command stopped on browser-smoke.mjs line 24. After teardown the original disposable state was gone. A new fixture with the same test emitted a scoped snapshot in a finally block and reproduced the timeout. The comparison below models the first booking as a customer-wide exclusion and checks the same and next available dates at two clock values. The initial model invocation referenced dist/application and dist/domain instead of dist/src/application and dist/src/domain and failed at import. The corrected listing is below.

After the diagnostic reproduction, the remaining independent gates ran using continue.sh from the evidence directory's parent. The separate second-date experiment ran after capacity teardown, while the isolated backend suite was running. Its altered selection exists only in the diagnostic pipeline. No repository source change or retry credit. Use separate fixtures and no customer data. The first-date timeout is time-dependent. The recorded reproduction used the host clock around 13:41 in Mexico City on a Friday. The standalone oracle uses fixed instants and does not alter the system clock.

```bash
bash probe.sh >evidence/smoke-probe.log 2>&1
# After investigation, run the independent gates
bash continue.sh >evidence/end.log 2>&1
bash oracle.sh >evidence/model.log 2>&1
bash diagnostic.sh >evidence/second-date.log 2>&1
```

## probe.sh

```bash
set -euo pipefail
cd /workspace/nukmiris/vnext/local
test "$(git rev-parse HEAD)" = 7cec6d897852987f5ff0000f8453d3d244820309
test -z "$(git status --porcelain)"
test -z "$(docker ps -q)"
{
 head -n 23 browser-smoke.mjs
 cat <<'NODE'
 const snapshot=async()=>console.log('scope',JSON.stringify(await evaluate(`(async()=>{
 const bound=session,s=await api('/api/state',undefined,bound);
 if(session!==bound||bound.businessId!==s.businessId||bound.subject!==s.subject)throw Error('scope');
 return {business:s.businessId,subject:s.subject,serverNow:s.serverNow,pendingEffects:s.pendingEffects,status:document.getElementById('status').textContent,
 inputs:s.inputs.map(({id,state})=>({id,state})),revision:s.currentRevision,
 replies:s.replies.slice(-2).map(r=>({revision:r.revision,outcome:r.payload.outcome,choices:r.payload.choices?.map(c=>c.title)})),
 enabled:[...document.querySelectorAll('.choices button:not(:disabled)')].map(b=>b.textContent)};
 })()`)));
 try{
NODE
 sed -n '24p' browser-smoke.mjs
 echo '}finally{await snapshot()}'
 tail -n +25 browser-smoke.mjs
} | node
```

## continue.sh

```bash
set -euo pipefail
umask 077
sha=7cec6d897852987f5ff0000f8453d3d244820309
repo=/workspace/nukmiris
bash remaining.sh "$sha" "$PWD/evidence" "$repo/vnext" >evidence/remaining.log 2>&1
bash capacity.sh >evidence/capacity-run.log 2>&1
mkdir legacy
git -C "$repo" archive "$sha" backend | tar -x -C legacy
(cd legacy/backend && npm_config_cache=/tmp/nm-b3fix-cache npm ci --ignore-scripts --no-audit --no-fund >../../install.log 2>&1 && npm test >../../evidence/legacy.log 2>&1)
test -z "$(docker ps -q)"
test "$(git -C "$repo" rev-parse HEAD)" = "$sha"
test -z "$(git -C "$repo" status --porcelain)"
date -u; df -h .; echo "REMAINING COMPLETE $sha"
```

## remaining.sh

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
run_suite final-browser node local/final-browser.mjs
run_suite custody bash "$out/../cross-version.sh" "$expected"
test -z "$(docker ps -q)"
test "$(git rev-parse HEAD)" = "$expected"
test -z "$(git status --porcelain)"
date -u; df -h .; echo "COMPLETE $expected"
```

## oracle.sh

```bash
set -euo pipefail
cd /workspace/nukmiris/vnext
test "$(git rev-parse HEAD)" = 7cec6d897852987f5ff0000f8453d3d244820309
node --input-type=module <<'NODE'
import {AvailabilityOracle} from './dist/src/application/availability-oracle.js';
import {searchAvailability} from './dist/src/domain/availability.js';
import assert from 'node:assert/strict';
const hours=Object.fromEntries([1,2,3,4,5,6].map(d=>[d,[{start:'09:00',end:'17:00'}]]));
const businessId='synthetic-a',calendarId='calendar-synthetic-a';
const cfg={businessId,calendarId,timeZone:'America/Mexico_City',hours,breaks:{},startIntervalMinutes:30,
 service:{id:'implicit-p0',durationMinutes:60,bufferMinutes:15},
 employees:['a','b'].map(id=>({id,serviceIds:['implicit-p0'],hours,absences:[]}))};
for(const [now,count] of [['2027-01-01T18:41:48.741Z',3],['2027-01-01T19:41:48.741Z',2]]){
 const events=[];
 const reader={mode:'L1_SYNTHETIC_ONLY',read:async range=>({...range,snapshotId:String(events.length),complete:true,nextCursor:null,events})};
 const [first]=await searchAvailability(cfg,reader,now,{date:'2027-01-01'});
 events.push({businessId,calendarId,id:'same-customer',start:first.startAt,end:first.endAt,bufferMinutes:15});
 const oracle=new AvailabilityOracle(cfg,reader,()=>now);
 for(const date of ['2027-01-01','2027-01-02']){
   const view=await oracle.date(date);
   console.log(JSON.stringify({now,first:first.startAt,date,choices:view.choices.map(c=>c.title)}));
   assert.equal(view.choices.length,date==='2027-01-01'?count:3);
 }
}
NODE
```

## diagnostic.sh

```bash
set -euo pipefail
cd /workspace/nukmiris/vnext/local
test "$(git rev-parse HEAD)" = 7cec6d897852987f5ff0000f8453d3d244820309
test -z "$(git status --porcelain)"
test -z "$(docker ps -q)"
sed "24s/document.querySelector('.whatsapp-list li button:not(:disabled)')/document.querySelectorAll('.whatsapp-list li button:not(:disabled)')[1]/" browser-smoke.mjs | node
```
