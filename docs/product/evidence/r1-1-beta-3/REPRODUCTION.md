# Portable reproduction for PR 3

Use a clean full clone at /workspace/nukmiris with the R0 tag, PR 3 and its parent. Adjust that path consistently in the listings if necessary. Use a disposable Linux machine with Bash, Python 3, Node 24, Chromium, an idle Docker engine and more than 3 GiB free **after** caching dependencies and the image. No real provider credentials or existing user state. The local browser harness uses disposable profiles with browser sandboxing disabled. Only test synthetic local pages here.

Save each of the four listings below under its heading filename in a new private directory outside the checkout. Start there. The run uses separate logs to avoid double counting. The independent legacy archive can run during validation. All TCP and browser suites using Docker run one at a time. Wait for cleanup before the capacity run. Stop on error and retain failure logs.

```bash
set -euo pipefail
umask 077
sha=f87c9dd20a7e1b82b0e9ed1e4ca999b1be2059c1
repo=/workspace/nukmiris
git -C "$repo" fetch origin refs/pull/39/head --tags
test "$(git -C "$repo" rev-parse FETCH_HEAD)" = "$sha"
git -C "$repo" switch --detach "$sha"
test "$(git -C "$repo" rev-parse HEAD^)" = 9f90914d9c6166e8157c427a7e7f43ecf802d2cd
mkdir evidence legacy
export npm_config_cache="$PWD/cache"
(cd "$repo/vnext" && npm ci --no-audit --no-fund)
docker pull postgres@sha256:839fbb5a4942a7758dd93e18b42ea5649807491a0545b5eeeb8f0b8bb11857a5
git -C "$repo" archive "$sha" backend | tar -x -C legacy
(cd legacy/backend && npm ci --ignore-scripts --no-audit --no-fund && npm test >../../evidence/legacy.log 2>&1)
bash validate.sh "$sha" "$PWD/evidence" "$repo/vnext" >evidence/run.log 2>&1
bash capacity.sh >evidence/capacity-run.log 2>&1
```

The backend install used a writable temporary npm cache after the default cache was unavailable. The candidate test run uses the TCP fixtures under vnext/local. The Unix-socket WP1 harness is outside this portable set. The cross-version script adapts two tests from the pinned tag in a temporary archive, inserting a backup, migration and table comparison before candidate restart. No source file in the checkout is rewritten.

The published logs retain test names, skip reasons, Node summaries, command gates and table counts. Raw SHA-256 values identify the original local logs before diagnostic filtering, blank-line removal and trailing-space normalization. Local debug endpoints and browser diagnostics are omitted. Times are runner clock readings. Timings, ports and hashes will vary on a rerun. Count each successful test marker once, subtract suite containers and reconcile to Node's pass line. The run and capacity command logs repeat summaries for convenience only.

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
sha="9f90914d9c6166e8157c427a7e7f43ecf802d2cd"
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
sp.run(['git','diff','--exit-code',sha,'HEAD','--','src/application','src/domain'],check=True)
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
sha=f87c9dd20a7e1b82b0e9ed1e4ca999b1be2059c1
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

## Actual stop and continuation

The standard sequence above shows the intended gates. In this run validate.sh stopped on the first r0-parity-browser assertion. See run.log in the [command record](results.log). The independent capacity run followed cleanup. Then resume.sh below repeated the environment checks, ran the outstanding browsers and tagged upgrades, and invoked the original parity browser again on a new fixture. The first failure remains in the primary counts. The last invocation is a separate diagnostic. Both used the same timeout and assertion. Chromium emitted background TLS and host diagnostics during browser testing. These are omitted from the test extracts.

```bash
bash resume.sh "$sha" "$PWD/evidence" "$repo/vnext" >evidence/resume.log 2>&1
```

## resume.sh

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
for suite in services-browser rc1-browser reminders-browser browser-smoke final-browser; do run_suite "$suite" node "local/$suite.mjs"; done
run_suite custody bash "$out/../cross-version.sh" "$expected"
test -z "$(docker ps -q)"
test "$(git rev-parse HEAD)" = "$expected"
test -z "$(git status --porcelain)"
date -u; df -h .; echo "COMPLETE $expected"
run_suite parity-repeat node local/r0-parity-browser.mjs
test -z "$(docker ps -q)" && test -z "$(git status --porcelain)" && echo "FINISHED $expected"
```

## Additional diagnostics outside the primary counts

[Diagnostic extracts](diagnostics.log). An external observer harness first failed to launch a child when piped to node --input-type=module. That attempt never reached the assertion. The parent comparison used parent.sh. Then observe.sh used plain node, with read-only sampling only inside the assertion failure handler. It passed without invoking the handler. Finally the unmodified candidate ran again using node local/r0-parity-browser.mjs from vnext. All runs used separate disposable fixtures. The observer is diagnostic only and does not count as a candidate test.

### parent.sh

```bash
set -euo pipefail
repo=/workspace/nukmiris
parent=9f90914d9c6166e8157c427a7e7f43ecf802d2cd
test "$(git -C "$repo" rev-parse HEAD^)" = "$parent"
echo "Parent $parent"
dir=$(mktemp -d)
git -C "$repo" archive "$parent" vnext | tar -x -C "$dir"
ln -s "$repo/vnext/node_modules" "$dir/vnext/node_modules"
cd "$dir/vnext"
npm run build
test -z "$(docker ps -q)"
node local/r0-parity-browser.mjs
```

### observe.sh

```bash
set -euo pipefail
cd /workspace/nukmiris/vnext/local
test "$(git rev-parse HEAD)" = f87c9dd20a7e1b82b0e9ed1e4ca999b1be2059c1
test -z "$(git status --porcelain)"
test -z "$(docker ps -q)"
{
 head -n 159 r0-parity-browser.mjs
 echo 'try {'
 sed -n '160p' r0-parity-browser.mjs
 cat <<'NODE'
 } catch (err) {
  for (const delay of [0,1500,1500]){
    await wait(delay);
    console.log('observer', JSON.stringify(await evaluate(`(async()=>{
      const s=await api('/api/state');
      return {same:s.businessId===session.businessId && s.subject===session.subject,expected:session.businessId==='synthetic-a' && session.subject==='new-synthetic-a',unfinished:s.inputs.filter(i=>i.state!=='DONE').length,status:document.getElementById('status').textContent};
    })()`)));
  }
  throw err;
 }
NODE
 tail -n +161 r0-parity-browser.mjs
} | node
```
