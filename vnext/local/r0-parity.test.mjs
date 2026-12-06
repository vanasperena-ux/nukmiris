import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import pg from 'pg';
import {localFixture,httpClient} from './test-fixture.mjs';
import {request,workerState,start} from './runtime.mjs';
import {connection} from './fixture.mjs';
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const last=v=>v.replies.at(-1).payload;
async function workflow(c,value,expected,kind='TEXT'){const admitted=await c.send({kind,value});return c.until(v=>v.inputs.some(i=>i.id===admitted.inputId&&i.state==='DONE')&&v.replies.at(-1)?.payload.outcome===expected);}
async function pick(c,state,expected,index=0){return workflow(c,last(state).choices[index].id,expected,'ACTION');}

test('G1/G2 TCP/UTC natural booking, durable clarification crash/restart, exact MOVE date navigation and cancellation',{timeout:300000},async t=>{
 const {s,running}=await localFixture(t);let c=await httpClient(s,running);
 const acknowledgement=await workflow(c,'da mi permiso','MANAGE');
 assert.equal(last(acknowledgement).choices.length,0);
 let state=await workflow(c,'Hola, quiero una cita','OFFER');state=await workflow(c,'otra fecha','DATES');state=await pick(c,state,'OFFER');state=await pick(c,state,'CONFIRMED');assert.equal(state.appointments.length,1);
 const before=state.appointments[0];state=await workflow(c,'Quiero cancelar mi cita y hacer otra','INTENT_CLARIFICATION');
 assert.equal(last(state).text,'¿Qué quieres hacer primero?');assert.deepEqual(last(state).choices.map(x=>x.title),['Agendar una cita','Cancelar mi cita']);const ids=last(state).choices.map(x=>x.id);
 await request(s,await workerState(s),'crash');await wait(250);const restarted=await start(s,Number(new URL(running.url).port));c=await httpClient(s,restarted);state=await c.state();assert.deepEqual(last(state).choices.map(x=>x.id),ids);assert.equal(state.appointments.length,1);
 state=await pick(c,state,'OFFER');await workflow(c,'menu','MENU');state=await workflow(c,'No podré asistir','INTENT_CLARIFICATION');assert.deepEqual(last(state).choices.map(x=>x.title),['Reagendar mi cita','Cancelar mi cita']);
 state=await pick(c,state,'APPOINTMENTS');assert.equal(last(state).choices.length,1);state=await pick(c,state,'OFFER');state=await workflow(c,' ELEGIR   FECHA ','DATES');state=await pick(c,state,'OFFER');state=await pick(c,state,'RESCHEDULED');
 assert.equal(state.appointments.length,1);for(const key of ['id','event_id','resource_id','buffer_minutes'])assert.equal(state.appointments[0][key],before[key]);assert.equal(state.calendar.length,1);
 state=await workflow(c,'Cancélame la cita por favor','APPOINTMENTS');assert.equal(last(state).choices.length,1);state=await pick(c,state,'CANCELLED');assert.equal(state.appointments.length,0);assert.equal(state.calendar.length,0);
 const other=await c.call('/api/session',{businessId:'synthetic-b',persona:'known'});assert.equal((await c.call('/api/state',undefined,other)).appointments.length,0);
 console.log(JSON.stringify({r0ParityTcp:'PASS',naturalIntent:'BOOK_CONTEXT_MOVE_CANCEL',clarification:'DURABLE_OPAQUE_RESTART',typedDateNavigation:'BOOK_AND_MOVE',identity:'ORIGINAL_EVENT_EMPLOYEE',tenantIsolation:'PASS',node:process.version,postgres:s.observed.serverVersion,timeZone:'UTC',nativeWindows:process.platform==='win32'?'EXECUTED':'NOT_EXECUTED',realProviders:false}));
});

test('G1 TCP new customer gives name after slot; known identity reused after process restart',{timeout:240000},async t=>{
 const {s,running}=await localFixture(t);let c=await httpClient(s,running),session=await c.call('/api/session',{businessId:'synthetic-a',persona:'new'});
 const read=()=>c.call('/api/state',undefined,session),until=async expected=>{let v;for(let i=0;i<150;i++){v=await read();if(v.replies.length&&last(v).outcome===expected)return v;await wait(100);}throw Error('r0_new_customer_timeout:'+expected);};
 const send=payload=>c.call('/api/message',{requestId:randomUUID(),payload},session);
 await send({kind:'TEXT',value:'Me puedes agendar?'});let state=await until('OFFER');await send({kind:'ACTION',value:last(state).choices[0].id});state=await until('NAME_REQUIRED');assert.equal(state.appointments.length,0);
 await send({kind:'TEXT',value:'María Fernández'});state=await until('CONFIRMED');assert.equal(state.appointments[0].customerName,'María Fernández');
 await request(s,await workerState(s),'crash');await wait(250);c=await httpClient(s,await start(s,Number(new URL(running.url).port)));session=await c.call('/api/session',{businessId:'synthetic-a',persona:'new'});
 await send({kind:'TEXT',value:'Quiero otra cita'});state=await until('OFFER');await send({kind:'ACTION',value:last(state).choices[0].id});state=await until('CONFIRMED');assert.equal(state.appointments.length,2);assert.ok(state.appointments.every(a=>a.customerName==='María Fernández'));
 console.log(JSON.stringify({r0NewCustomer:'PASS',nameTiming:'AFTER_SLOT',restart:'IDENTITY_REUSED_NO_RENAME',nativeWindows:process.platform==='win32'?'EXECUTED':'NOT_EXECUTED'}));
});

test('G1/G2 TCP UNKNOWN protects original identity across natural requests, navigation and actual process death',{timeout:240000},async t=>{
 const {s,running}=await localFixture(t);let c=await httpClient(s,running);
 let state=await workflow(c,'Quiero sacar turno','OFFER');state=await workflow(c,'elegir fecha','DATES');state=await pick(c,state,'OFFER');
 await c.call('/api/fault',{mode:'BEFORE_APPLY'},c.session);await c.send({kind:'ACTION',value:last(state).choices[0].id});state=await c.until(v=>v.diagnostics.some(d=>d.code==='UNKNOWN_OUTCOME_HELD'));const replies=state.replies.length;
 await c.send({kind:'TEXT',value:'No podré asistir'});await c.send({kind:'TEXT',value:'otra fecha'});
 await request(s,await workerState(s),'crash');await wait(250);c=await httpClient(s,await start(s,Number(new URL(running.url).port)));state=await c.until(v=>v.diagnostics.some(d=>d.code==='UNKNOWN_OUTCOME_HELD'));assert.equal(state.replies.length,replies);assert.equal(state.calendar.length,0);
 const db=new pg.Client(connection(s));await db.connect();try{assert.equal((await db.query("SELECT count(*)::int n FROM core.attempt WHERE business_id='synthetic-a' AND operation_id IS NOT NULL")).rows[0].n,1);assert.equal((await db.query("SELECT count(*)::int n FROM core.local_ledger WHERE business_id='synthetic-a' AND kind='CORE'")).rows[0].n,0);assert.ok((await db.query("SELECT count(*)::int n FROM core.protection WHERE business_id='synthetic-a'")).rows[0].n>0);}finally{await db.end();}
 console.log(JSON.stringify({r0Unknown:'HELD_NO_RETRY',processCrashRestart:'PASS',node:process.version,postgres:s.observed.serverVersion,nativeWindows:process.platform==='win32'?'EXECUTED':'NOT_EXECUTED'}));
});
