# Reproduce the test-only smoke correction

Use an isolated Linux host with Node 24, Chromium, Docker, Bash, Python 3 and an idle engine. Start in an empty private working directory outside a fresh full clone at /workspace/nukmiris. Adjust paths consistently. Keep at least 3 GiB free after caching dependencies and the pinned image. The local browser harness uses a disposable profile with sandboxing disabled. Use only local synthetic fixtures. The L1 runner needs a shared Docker Unix socket directory under /tmp. Do not point it at an existing profile.

Save the six source listings below as named. The setup prepares a fresh checkout equivalent to the verified clone and cached image used here. The three smoke runs are followed by test:l1 with the required socket path and the remaining gates. Check the smoke JSON for the actual server clock. Do not set a system or application clock. Stop on failure, retain logs and investigate.

```bash
set -euo pipefail
umask 077
repo=/workspace/nukmiris
sha=2f98b213a014aad5acfcdd51575a4f2cd19e9621
git -C "$repo" fetch origin refs/pull/39/head --tags
test "$(git -C "$repo" rev-parse FETCH_HEAD)" = "$sha"
git -C "$repo" switch --detach "$sha"
test "$(git -C "$repo" rev-parse HEAD^)" = 7cec6d897852987f5ff0000f8453d3d244820309
(cd "$repo/vnext" && npm ci --no-audit --no-fund)
docker pull postgres@sha256:839fbb5a4942a7758dd93e18b42ea5649807491a0545b5eeeb8f0b8bb11857a5
mkdir evidence
bash streak.sh "$sha" "$PWD/evidence" "$repo/vnext" >evidence/streak.log 2>&1
bash resume.sh >evidence/resume.log 2>&1
```

**Actual sequence.** Between streak.sh and resume.sh the initial runner invoked npm run test:l1 with TMPDIR set to /workspace/b3smoke/tmp. That command stopped the runner with exit 1. See [both L1 attempts](smoke-l1.log) and the [socket guard](https://github.com/vanasperena-ux/nukmiris/blob/2f98b213a014aad5acfcdd51575a4f2cd19e9621/vnext/test/support/postgres-fixture.ts#L60-L62). The working command in resume.sh restores /tmp and checks that all three new results appear, then runs the portable, capacity and separately archived backend suites. No failed attempt is counted as a passing run. A pre-commit typecheck was separate.

The [portable extracts](smoke-integrated.log) and [backend results](smoke-legacy.log) include original stream hashes, test markers and Node summaries. Host, D-Bus and TLS messages, browser debug endpoints, npm notices, blank lines and trailing whitespace are excluded where applicable. Timestamps reflect the runner. Aggregate command logs repeat individual suite counts. Count each suite once. The two cross-version tests use an adapted temporary archive of the accepted tag, with no edits in the checkout.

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
for i in 1 2 3; do
 test -z "$(docker ps -q)"
 run_suite smoke-$i node local/browser-smoke.mjs
done
test -z "$(docker ps -q)"
test -z "$(git status --porcelain)"
echo "COMPLETE $expected"
```

## resume.sh

```bash
set -euo pipefail
umask 077
sha=2f98b213a014aad5acfcdd51575a4f2cd19e9621
repo=/workspace/nukmiris
(export TMPDIR=/tmp npm_config_update_notifier=false; cd "$repo/vnext" && npm run test:l1) >evidence/l1-default.log 2>&1
grep -c "^✔ L1 fixed-clock smoke:" evidence/l1-default.log | grep -qx 3
bash validate.sh "$sha" "$PWD/evidence" "$repo/vnext" >evidence/run.log 2>&1
bash capacity.sh >evidence/capacity-run.log 2>&1
mkdir legacy
git -C "$repo" archive "$sha" backend | tar -x -C legacy
(cd legacy/backend && npm_config_cache=/tmp/nm-smoke-cache npm ci --ignore-scripts --no-audit --no-fund >../../install.log 2>&1 && npm test >../../evidence/legacy.log 2>&1)
test -z "$(docker ps -q)"
test "$(git -C "$repo" rev-parse HEAD)" = "$sha"
test -z "$(git -C "$repo" status --porcelain)"
date -u; df -h .; echo "ALL COMPLETE $sha"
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
sha="7cec6d897852987f5ff0000f8453d3d244820309"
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
sp.run(['git','diff','--exit-code',sha,'HEAD','--','src','local/owner','local/r0-parity-browser.mjs','local/web','local/booking-worker.mjs'],check=True)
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
sha=2f98b213a014aad5acfcdd51575a4f2cd19e9621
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
