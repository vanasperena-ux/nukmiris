import assert from 'node:assert/strict';
import {existsSync,writeFileSync} from 'node:fs';
import {loadObserved} from './instrument.mjs';
import {emit,delivered} from './observer.mjs';
import {isolated} from './fixture.mjs';

const status = {stage:'preflight',clean:false,leafRuns:0};
process.exitCode=1;
try {
  if (process.versions.node.split('.')[0]!=='24' || process.argv.length!==3 ||
      process.argv[2]!=='--one-disposable' || process.env.NODE_OPTIONS ||
      existsSync(new URL('../.local-demo',import.meta.url))) throw Error('preflight');
  const {smoke}=await loadObserved();
  // One use per private clone. No tokens or paths in this local sentinel.
  writeFileSync(new URL('./.consumed',import.meta.url),'used\n',{flag:'wx',mode:0o600});
  await isolated(async s=>{
    status.leafRuns++;
    const result=await smoke(s);
    assert.equal(result.result,'PASS');
    assert.equal(result.fakeProviderCalls,2);
    assert.equal(result.c1Supersession,true);
    assert.equal(result.persistentDemoDatabaseMutated,false);
  },status);
  if(status.clean && delivered && status.leafRuns===1) process.exitCode=0;
} catch (e) {
  // Never export the original error message or child stderr.
  const code = ['EADDRINUSE','ECONNREFUSED','EACCES','EPERM','ENOSPC','LOCAL_DOCKER_TIMEOUT','LOCAL_DOCKER_FAILED']
    .find(v=>v===e?.code || e?.message?.startsWith?.('local_child_failed:listen '+v));
  status.failure = code ?? (e?.message?.startsWith?.('local_child_')?'child_error':'stopped');
}
try {
  if (!emit({...status,delivered,result:process.exitCode===0?'not_reproduced':'stop'})) process.exitCode=1;
} catch { process.exitCode=1; }
