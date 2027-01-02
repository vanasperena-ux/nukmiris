// Linux only. Use the pinned smoke setup and finally, omit the entire provider/send section.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {sources} from './instrument.mjs';
import {isolated} from './fixture.mjs';

test('scoped snapshot of a real unarmed PREPARED attempt',async t=>{
  assert.equal(process.platform,'linux');
  assert.equal(process.version,'v24.21.0');
  const url=new URL('../local/smoke.mjs',import.meta.url).href;
  const harness=sources().get(url);
  const start=harness.indexOf('server=await new FakeProviderServer');
  const end=harness.indexOf('}finally{',start);
  assert.ok(start>0 && end>start);
  const source=`import {snapshot} from '../diagnostic/snapshot.mjs';
    ${harness.slice(0,start)}
    const p=await prepare();
    return await snapshot(reducer,{businessId:b,attemptId:p.body.attemptId,ownerId:randomUUID()},clock.now().toISOString());
    ${harness.slice(end)}`;
  assert.doesNotMatch(source,/armAttempt\s*\(|dispatchOnce\s*\(|new FakeProvider/);
  let loaded=false;
  const hook=registerHooks({load(id,context,next){
    if(id!==url) return next(id,context);
    loaded=true;
    return {format:'module',source,shortCircuit:true};
  }});
  let smoke;
  try {
    ({smoke}=await import(url));
    assert.ok(loaded);
  } finally {hook.deregister();}
  const status={};
  await isolated(async s=>{
    const row=await smoke(s);
    assert.equal(row.found,true);
    assert.equal(row.state,'PREPARED');
    assert.equal(row.sealed,false);
    const fields=['found','state','sealed','since_due','until_deadline','until_window','until_start','dbMinusCaller'];
    for(const key of fields.slice(3)) assert.ok(Number.isSafeInteger(row[key]),key);
    t.diagnostic(JSON.stringify(Object.fromEntries(fields.map(key=>[key,row[key]]))));
  },status);
  assert.equal(status.clean,true);
});
