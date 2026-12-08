import assert from 'node:assert/strict';
import {test} from 'node:test';
import {pathToFileURL} from 'node:url';

const root=pathToFileURL(process.cwd()+'/');
const {localFixture,httpClient}=await import(new URL('local/test-fixture.mjs',root));
const {connection}=await import(new URL('local/fixture.mjs',root));
const {default:pg}=await import(new URL('node_modules/pg/esm/index.mjs',root));
const last=state=>state.replies.at(-1)?.payload;

test('NM-024: HTTP health does not resolve a protected booking', async t=>{
 const {s,running}=await localFixture(t),c=await httpClient(s,running);
 await c.send({kind:'TEXT',value:'cita'});
 const offer=await c.until(v=>last(v)?.outcome==='OFFER');
 await c.call('/api/fault',{mode:'BEFORE_APPLY'},c.session);
 await c.send({kind:'ACTION',value:last(offer).choices[0].id});
 const state=await c.until(v=>v.diagnostics.some(d=>d.code==='UNKNOWN_OUTCOME_HELD'));
 const health=await fetch(new URL('/health',c.origin));
 assert.equal(health.status,200);
 assert.equal(state.pendingEffects,1);
 assert.equal(state.calendar.length,0);
 assert.ok(state.replies.every(r=>r.payload.outcome!=='CONFIRMED'));
 console.log(JSON.stringify({httpHealth:health.status,pendingEffects:state.pendingEffects,diagnostic:'UNKNOWN_OUTCOME_HELD',appointmentConfirmation:false,calendarEntries:state.calendar.length}));
});

test('O3: timed-out availability leaves the original input recoverable', async t=>{
 const {s,running}=await localFixture(t),c=await httpClient(s,running);
 const lock=new pg.Client(connection(s));
 const observe=new pg.Client(connection(s));
 await lock.connect();
 await observe.connect();
 try{
  await lock.query('BEGIN');
  await lock.query('LOCK TABLE core.local_calendar IN ACCESS EXCLUSIVE MODE');
  const started=performance.now(),admitted=await c.send({kind:'TEXT',value:'cita'});
  let held=false;
  for(let i=0;i<80&&!held;i++){
   const result=await observe.query("SELECT 1 FROM core.local_diagnostic WHERE code='INPUT_HELD' AND detail->>'reason'='AVAILABILITY_HELD'");
   held=result.rowCount>0;
   if(!held)await new Promise(resolve=>setTimeout(resolve,50));
  }
  assert.ok(held);
  const noEffects=(await observe.query("SELECT (SELECT count(*)::int FROM core.operation) AS operations,(SELECT count(*)::int FROM core.local_reply) AS replies")).rows[0];
  assert.deepEqual(noEffects,{operations:0,replies:0});
  console.log(JSON.stringify({heldAfterMs:Math.round(performance.now()-started),...noEffects}));
  await lock.query('ROLLBACK');
  const recovered=await c.until(v=>v.inputs.some(i=>i.id===admitted.inputId&&i.state==='DONE')&&last(v)?.outcome==='OFFER');
  assert.equal(recovered.calendar.length,0);
  assert.equal(recovered.appointments.length,0);
  assert.equal(recovered.inputs.length,1);
  console.log(JSON.stringify({sameInputRecovered:true,reply:last(recovered).outcome,calendarEntries:0}));
 }finally{
  await lock.query('ROLLBACK').catch(()=>{});
  await lock.end();
  await observe.end();
 }
});
