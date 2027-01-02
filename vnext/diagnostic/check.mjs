// Synthetic unit checks. No real gate, fixture, credentials, clock edits or provider.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {ArchiveBusyError,ArchivePendingError,ArchiveDeadlineError,ArchiveHeldError}
  from '../dist/src/infrastructure/archive/availability.js';
import {loadObserved} from './instrument.mjs';
import {m,begin,failure} from './observer.mjs';

const url = new URL('../dist/src/application/dispatch-once.js',import.meta.url);
const plain = await import(url.href+'?control');
await loadObserved();
const observed = await import(url.href);
const secret = 'DO_NOT_EXPORT';
const businessId='synthetic-a';
const common={businessId,attemptId:secret,ownerId:secret};
const envelope={businessId,attemptId:secret,payloadDigest:secret};
const errors = {
  busy:new ArchiveBusyError('SQLITE_BUSY'), pending:new ArchivePendingError(),
  deadline:new ArchiveDeadlineError('WITNESS_READ'), mismatch:new ArchiveHeldError('CHECKPOINT_MISMATCH'),
  fence:new ArchiveHeldError('REPAIR_FENCE'), lost:new Error(secret)
};
const cases = [
  ['missing','attempt_missing'],['seal','seal_missing'],['absent','arm_missing'],['owner','owner_mismatch'],
  ['busy','archive_transient','ARCHIVE_BUSY'],['pending','archive_transient','ARCHIVE_PENDING_CONFIRMATION'],
  ['deadline','archive_transient','ARCHIVE_DEADLINE'],['mismatch','archive_transient','ARCHIVE_HELD'],
  ['denied','gate_false'],['lost'],['fence'],['unknown'],['applied']
];
async function drive(module,scenario) {
  const counters={lookup:0,verify:0,gate:0,submit:0,unknown:0};
  const dispatcher={tx:async(b,fn,point)=>{
    const value=await fn({query:async sql=>{
      if (sql.includes('enter_submission')) { counters.gate++; return {rows:[{entered:scenario!=='denied'}]}; }
      if (sql.includes('mark_unknown')) { counters.unknown++; return {}; }
      return {rows:scenario==='missing'?[]:[{envelope,arm_seal:scenario==='seal'?null:secret}]};
    }});
    if (point==='entry' && scenario==='lost') throw errors.lost;
    return value;
  }};
  const archive={
    lookup:async()=>{
      counters.lookup++;
      if (['busy','deadline'].includes(scenario)) throw errors[scenario];
      return scenario==='absent'?null:{body:{ownerId:scenario==='owner'?'other':secret}};
    },
    verify:async()=>{counters.verify++;if(['pending','mismatch','fence'].includes(scenario))throw errors[scenario];}
  };
  const provider={mode:'WP1_SYNTHETIC_ONLY',submitOnce:async()=>{
    counters.submit++;
    if(scenario==='unknown')throw errors.lost;
    return envelope;
  }};
  try {
    return {counters,result:await module.dispatchOnce({...common,dispatcher,archive,provider,clock:{now:()=>new Date(0)}})};
  } catch (error) { return {counters,error}; }
}
for(const [scenario,site,category] of cases) test('observer versus original: '+scenario,async()=>{
  const baseline=await drive(plain,scenario);
  begin();
  m.armed=true;
  const actual=await drive(observed,scenario);
  assert.deepEqual(actual,baseline);
  assert.equal(actual.counters.submit,Number(['applied','unknown'].includes(scenario)));
  assert.equal(actual.counters.gate,Number(['denied','lost','applied','unknown'].includes(scenario)));
  assert.equal(actual.counters.unknown,Number(scenario==='unknown'));
  assert.equal(m.site,site);
  if (actual.error) assert.equal(actual.error,errors[scenario]);
  if (scenario==='applied') return assert.equal(actual.result.state,'APPLIED');
  m.outcome=actual.result?.state;
  if (site) assert.equal(m.outcome,'HELD');
  if (scenario==='unknown') assert.equal(m.outcome,'UNKNOWN');
  if (scenario==='lost') { assert.equal(m.returned,true); assert.equal(m.ack,false); }
  let reads=0,calls=0,release=0,report;
  const reducer={pool:{connect:async()=>({query:async sql=>{
    if (sql.startsWith('BEGIN')) assert.equal(sql,'BEGIN READ ONLY');
    if (sql.includes('WITH sample')) {
      reads++;
      return {rows:[{state:'ARMED',owner_ok:true,seal:secret,channel_ok:secret,other:secret}]};
    }
  },release:()=>release++})}};
  await failure(reducer,common,{calls:async()=>{calls++;return [{envelope}];}},r=>{report=r;return true;});
  assert.equal(reads,Number(!!site));
  assert.equal(calls,reads);
  assert.equal(release,reads);
  assert.equal(report.site,site??null);
  assert.equal(report.category,category??null);
  if (scenario==='owner') assert.equal(report.archiveOwnerMatch,false);
  if (scenario==='denied') {
    assert.equal(report.gateReturned,false);
    assert.equal(report.entryCommitAcknowledged,true);
    assert.equal(report.archiveOwnerMatch,true);
  }
  if(category) assert.equal(report.step,['busy','deadline'].includes(scenario)?'lookup':'verify');
  if(site) assert.equal(report.postEventMs.channel_ok,null);
  assert.ok(!JSON.stringify(report).includes(secret));
});
test('failed reads and failed sink do not displace the original failure',async()=>{
  begin();
  Object.assign(m,{site:'gate_false',caller:new Date().toISOString(),ack:true,returned:false,outcome:'HELD'});
  const original=Error('smoke_dispatch_HELD');
  let released=false,seen=false;
  const reducer={pool:{connect:async()=>({query:async sql=>{
    if(sql.includes('WITH sample'))throw Error(secret);
  },release:()=>{released=true;}})}};
  const server={calls:async()=>{throw Error(secret);}};
  await assert.rejects(async()=>{
    try { throw original; } catch(error) {
      await failure(reducer,common,server,r=>{
        seen=r.postEventMs===null && r.totalFakeCalls===null;
        throw Error(secret);
      });
      throw error;
    }
  },e=>e===original);
  assert.ok(released && seen);
});
