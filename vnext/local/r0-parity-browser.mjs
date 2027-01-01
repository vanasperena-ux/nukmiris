// Actual browser interaction through Chromium/Edge CDP. No external page/provider.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {browserFixture} from './browser-test-fixture.mjs';
import {promises as fs} from 'node:fs';
import {freeLoopbackPort} from './command-lock.mjs';
const wait=ms=>new Promise(r=>setTimeout(r,ms));
test('R0 G1/G2 browser natural intents, clarification, active date navigation, new name and tenant isolation',{timeout:240000},async t=>{
 const {s,running,launchBrowser,reportPass}=await browserFixture(t),port=await freeLoopbackPort();
 const browser=launchBrowser(port);
 let target;for(let i=0;i<100;i++){browser.assertRunning();try{target=await(await fetch('http://127.0.0.1:'+port+'/json/new?'+encodeURIComponent(running.url),{method:'PUT'})).json();break;}catch{await wait(50);}}assert.ok(target?.webSocketDebuggerUrl,'browser CDP endpoint');
 const ws=browser.openSocket(target.webSocketDebuggerUrl),pending=new Map();await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j;});let sequence=0;
 ws.onmessage=event=>{const m=JSON.parse(event.data);if(m.id){const p=pending.get(m.id);pending.delete(m.id);if(m.error)p.reject(Error(m.error.message));else p.resolve(m.result);}};
 const call=(method,params={})=>new Promise((resolve,reject)=>{const id=++sequence;pending.set(id,{resolve,reject});ws.send(JSON.stringify({id,method,params}));});
 await call('Emulation.setDeviceMetricsOverride',{width:1320,height:930,deviceScaleFactor:1,mobile:false});
 const evaluate=async expression=>{const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error('browser evaluation failed');return r.result?.value;};
 const until=async expression=>{
   for(let i=0;i<200;i++){try{if(await evaluate(expression))return;}catch{}await wait(50);}
   const status=await evaluate("document.getElementById('status')?.textContent");
   // Only after failure, collect scoped IDs and states without payloads or session tokens.
   const diagnostic=await evaluate(`(async()=>{
     const bound=session;
     if(!bound)return 'unbound';
     const state=await Promise.race([api('/api/state',undefined,bound),new Promise(r=>setTimeout(()=>r(null),1000))]);
     if(!state)return 'snapshot unavailable';
     if(session!==bound||state.businessId!==bound.businessId||state.subject!==bound.subject)return 'scope changed';
     return {businessId:state.businessId,subject:state.subject,pendingEffects:state.pendingEffects,
       inputs:state.inputs.map(({id,state})=>({id,state}))};
   })()`).catch(()=>'snapshot unavailable');
   throw Error('browser condition timed out: '+expression+' status='+status+' diagnostic='+JSON.stringify(diagnostic));
 };
 const send=value=>evaluate("document.getElementById('message').value="+JSON.stringify(value)+";document.getElementById('composer').requestSubmit();true");
 await until("document.getElementById('status')?.textContent.includes('Conectado')");
 const latest="document.querySelector('#messages .message:last-child')";
 const clickFirst=()=>evaluate("(()=>{const m="+latest+";const d=m.querySelector('details');if(d)d.open=true;m.querySelector('button:not([disabled])').click();return true;})()");
 await send('Hola, quiero una cita');await until(latest+"?.querySelectorAll('button:not([disabled])').length===3");await clickFirst();await until(latest+"?.textContent.includes('Tu cita está confirmada')");
 const originalEmployee=await evaluate(latest+".textContent.match(/con (Lucía|Sofía)/)[1]");
 await send('No podré asistir');await until(latest+"?.textContent.includes('¿Quieres reagendar o cancelar tu cita?')");assert.deepEqual(await evaluate("Array.from("+latest+".querySelectorAll('button:not([disabled])')).map(x=>x.textContent)"),['Reagendar mi cita','Cancelar mi cita']);await clickFirst();
 await until(latest+"?.textContent.includes('Selecciona la cita que deseas reagendar')");assert.equal(await evaluate(latest+".querySelectorAll('button:not([disabled])').length"),1);await clickFirst();await until(latest+"?.textContent.includes('Elige otro horario')");
 await send(' ELEGIR   FECHA ');await until(latest+"?.querySelector('summary')?.textContent==='Elegir fecha'");await clickFirst();await until(latest+"?.textContent.includes('¿Qué hora prefieres')");await clickFirst();await until(latest+"?.textContent.includes('Tu cita está reagendada')");assert.ok((await evaluate(latest+".textContent")).includes('Con '+originalEmployee+'.'));assert.equal(await evaluate("document.querySelectorAll('#calendar .appointment').length"),1);
 await send('Quiero cancelar mi cita y hacer otra');await until(latest+"?.textContent.includes('¿Qué quieres hacer primero?')");assert.deepEqual(await evaluate("Array.from("+latest+".querySelectorAll('button:not([disabled])')).map(x=>x.textContent)"),['Agendar una cita','Cancelar mi cita']);
 await evaluate(latest+".querySelectorAll('button:not([disabled])')[1].click();true");await until(latest+"?.textContent.includes('Se cancelará al seleccionarla')");await clickFirst();await until(latest+"?.textContent.includes('está cancelada')");await until("document.querySelectorAll('#calendar .appointment').length===0");
 await evaluate("document.getElementById('persona').value='new';document.getElementById('persona').dispatchEvent(new Event('change'));true");await until("document.querySelectorAll('#messages .message').length===0&&document.getElementById('status').textContent.includes('Conectado')");
 await send('Me puedes agendar?');await until(latest+"?.querySelectorAll('button:not([disabled])').length===3");await send('otra fecha');await until(latest+"?.querySelector('summary')?.textContent==='Elegir fecha'");await clickFirst();await until(latest+"?.textContent.includes('¿Qué hora prefieres')");await clickFirst();await until(latest+"?.textContent.includes('indícanos tu nombre completo')");assert.equal(await evaluate("document.querySelectorAll('#calendar .appointment').length"),0);
 await send('María Fernández');await until(latest+"?.textContent.includes('Tu cita está confirmada')");assert.equal(await evaluate("document.querySelectorAll('#calendar .appointment').length"),1);
 await send('humano');await until(latest+"?.textContent.includes('El bot ya no está activo')");assert.doesNotMatch(await evaluate(latest+".textContent"),/Tu cita actual|Tus próximas citas/);const assistantCount=await evaluate("document.querySelectorAll('#messages .message:not(.customer)').length");
 await send('Quiero sacar turno');await until("document.getElementById('status').textContent.includes('Conectado')");assert.equal(await evaluate("document.querySelectorAll('#messages .message:not(.customer)').length"),assistantCount);await send('menu');await until(latest+"?.textContent.includes('¿En qué podemos ayudarte?')");
 await call('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});await wait(100);assert.equal(await evaluate('document.documentElement.scrollWidth<=innerWidth'),true);
 // Hold browser fetch responses explicitly so each intermediate view can be asserted.
 await evaluate(`(()=>{
  const realFetch=window.fetch.bind(window);
  const gates=new Map(),calls=[],transitions=[],details=[];
  const originalChange=change,originalDetail=showDetail;
  change=(...args)=>{const result=originalChange(...args);transitions.push(result);return result;};
  showDetail=(...args)=>{const result=originalDetail(...args);details.push(result);return result;};
  window.switchProbe={
   calls,transitions,details,
   hold(id,url,business,subject){gates.set(id,{url,business,subject,hits:0,delivered:0,waiting:[]});},
   hits(id){return gates.get(id).hits;},
   delivered(id){return gates.get(id).delivered;},
   release(id,fail=false){
    const gate=gates.get(id);gate.released=true;
    for(const unblock of gate.waiting)unblock(fail);
   }
  };
  window.fetch=async(url,options)=>{
   const body=options?.body?JSON.parse(options.body):{};
   const token=options?.headers?.['x-local-session'];
   const scope=token?JSON.parse(atob(token.split('.')[0].replace(/-/g,'+').replace(/_/g,'/'))):body;
   const business=scope.businessId,subject=scope.subject??scope.persona;
   calls.push({url,business,subject,requestId:body.requestId,payload:body.payload});
   const gate=[...gates.values()].find(g=>!g.released&&g.url===url&&g.business===business&&(!g.subject||g.subject===subject));
   if(!gate)return realFetch(url,options);
   gate.hits++;
   // Failures are injected before any request is sent. Successful releases use the actual fixture.
   const fail=await new Promise(resolve=>gate.waiting.push(resolve));
   const response=fail?new Response(JSON.stringify({error:'switch_probe_failure'}),{status:503}):await realFetch(url,options);
   gate.delivered++;
   return response;
  };
  return true;
 })()`);
 const probe=(method,...args)=>evaluate('switchProbe.'+method+'('+args.map(x=>JSON.stringify(x)).join(',')+')');
 const hold=(id,url,business,subject)=>probe('hold',id,url,business,subject??null);
 const hit=id=>until('switchProbe.hits('+JSON.stringify(id)+')>0');
 const delivered=id=>until('switchProbe.delivered('+JSON.stringify(id)+')>0');
 const select=(control,value)=>evaluate(`(()=>{const e=document.getElementById(${JSON.stringify(control)});e.value=${JSON.stringify(value)};e.dispatchEvent(new Event('change'));return true;})()`);
 const readyFor=(business,subject)=>until(`session?.businessId===${JSON.stringify(business)}&&session.subject===${JSON.stringify(subject)}&&!document.getElementById('message').disabled`);
 const mutationCalls=()=>evaluate("switchProbe.calls.filter(c=>['/api/message','/api/appointment','/api/fault'].includes(c.url)).length");
 const cleared=async label=>{
  assert.deepEqual(await evaluate(`['messages','calendar','attention','appointment-detail','management-status'].map(id=>document.getElementById(id)?.textContent??'')`),['','','','',''],label);
  assert.equal(await evaluate("document.getElementById('appointment-detail').hidden&&document.getElementById('message').disabled&&document.querySelector('#composer button').disabled&&document.getElementById('failure').disabled"),true,label);
  assert.equal(await evaluate("document.getElementById('message').value"),'',label);
 };
 const attemptWhileBlocked=async()=>{
  const before=await mutationCalls();
  await evaluate(`(()=>{
   const message=document.getElementById('message');
   message.value='cita';
   document.getElementById('composer').dispatchEvent(new Event('submit',{cancelable:true}));
   document.getElementById('failure').dispatchEvent(new Event('change'));
   window.previousAppointment.click();
   window.previousChoice.click();
   message.value='';
   return true;
  })()`);
  assert.equal(await mutationCalls(),before,'blocked controls issue no session-bound requests');
 };
 await evaluate("window.previousAppointment=document.querySelector('#calendar .appointment');window.previousChoice=document.querySelector('#messages .message:last-child button');true");
 await evaluate("window.previousAppointment.click();true");
 await until("!document.getElementById('appointment-detail').hidden");
 await hold('old-detail','/api/appointment','synthetic-a');
 await evaluate("window.previousAppointment.click();true");
 await hit('old-detail');
 await hold('old-snapshot','/api/state','synthetic-a');
 await evaluate("window.oldSnapshot=refresh();true");
 await hit('old-snapshot');
 await hold('old-send-error','/api/message','synthetic-a');
 await send('menu');
 await hit('old-send-error');
 await hold('b-snapshot','/api/state','synthetic-b');
 await select('business','synthetic-b');
 await cleared('A to B immediately clears tenant content');
 assert.match(await evaluate("document.getElementById('status').textContent"),/Cargando/);
 await hit('b-snapshot');
 await attemptWhileBlocked();
 await probe('release','b-snapshot');
 await until("document.getElementById('business-name').textContent.includes('Bernard')&&document.getElementById('status').textContent.includes('Conectado')");
 assert.equal(await evaluate("document.querySelectorAll('#calendar .appointment').length"),0);
 const bView=await evaluate("document.getElementById('messages').textContent");
 await probe('release','old-detail');
 await probe('release','old-snapshot');
 await delivered('old-detail');
 await delivered('old-snapshot');
 await evaluate("Promise.all([window.oldSnapshot,switchProbe.details[1]])");
 await probe('release','old-send-error',true);
 await delivered('old-send-error');
 await until("inFlight.size===0");
 await until("document.getElementById('status').textContent.startsWith('Conectado')");
 assert.equal(await evaluate("document.getElementById('messages').textContent"),bView);
 assert.equal(await evaluate("document.getElementById('appointment-detail').hidden"),true);
 assert.equal(await evaluate("document.querySelectorAll('#calendar .appointment').length"),0);
 const emptyB=await evaluate("(async()=>{const state=await api('/api/state');return [state.inputs.length,state.calendar.length]})()");
 assert.deepEqual(emptyB,[0,0]);

 await hold('a-session','/api/session','synthetic-a');
 await select('business','synthetic-a');
 await hit('a-session');
 await cleared('B to A while session initialization is pending');
 await probe('release','a-session');
 await readyFor('synthetic-a','new-synthetic-a');
 assert.equal(await evaluate("document.querySelectorAll('#calendar .appointment').length"),1);
 assert.match(await evaluate("document.getElementById('messages').textContent"),/María Fernández/);
 await evaluate("document.getElementById('composer').dispatchEvent(new Event('submit',{cancelable:true}));true");
 await until("inFlight.size===0 && switchProbe.calls.filter(c=>c.url==='/api/message').length===2");
 const [original,retry]=await evaluate("switchProbe.calls.filter(c=>c.url==='/api/message')");
 assert.deepEqual(retry,original,'retry retains the original tenant, persona, payload and request ID');

 // A delayed failure from one generation cannot overwrite a later view, even after returning to the same session token.
 await hold('old-detail-error','/api/appointment','synthetic-a');
 await evaluate("document.querySelector('#calendar .appointment').click();true");
 await hit('old-detail-error');
 await hold('known-snapshot','/api/state','synthetic-a','customer-synthetic-a');
 await select('persona','known');
 await hit('known-snapshot');
 await cleared('persona switch clears chat and shared calendar before rendering');
 await select('persona','new');
 await readyFor('synthetic-a','new-synthetic-a');
 await probe('release','old-detail-error',true);
 await probe('release','known-snapshot',true);
 await delivered('old-detail-error');
 await delivered('known-snapshot');
 await evaluate('Promise.all([switchProbe.details[2],switchProbe.transitions[2]])');
 // HTTP 202 and an enabled composer may precede the worker's DONE snapshot.
 await until("document.getElementById('status').textContent.startsWith('Conectado')");
 assert.match(await evaluate("document.getElementById('messages').textContent"),/María Fernández/);
 await select('persona','known');
 await readyFor('synthetic-a','customer-synthetic-a');
 assert.doesNotMatch(await evaluate("document.getElementById('messages').textContent"),/María Fernández/);
 assert.equal(await evaluate("document.querySelectorAll('#calendar .appointment').length"),1,'business calendar is shared only after the selected persona renders');

 await hold('obsolete-session','/api/session','synthetic-b');
 await select('business','synthetic-b');
 await hit('obsolete-session');
 const obsoleteIndex=await evaluate('switchProbe.transitions.length-1');
 await select('business','synthetic-a');
 await readyFor('synthetic-a','customer-synthetic-a');
 await probe('release','obsolete-session');
 await delivered('obsolete-session');
 await evaluate('switchProbe.transitions['+obsoleteIndex+']');
 assert.match(await evaluate("session.businessId"),/^synthetic-a$/);

 await hold('failed-session','/api/session','synthetic-b');
 await select('business','synthetic-b');
 await hit('failed-session');
 await probe('release','failed-session',true);
 await until("document.getElementById('status').textContent.includes('No se pudo abrir')");
 await cleared('failed session initialization stays empty');
 await attemptWhileBlocked();
 await hold('failed-snapshot','/api/state','synthetic-b');
 await select('persona','new2');
 await hit('failed-snapshot');
 // Hold automatic retry until the failed snapshot state has been inspected.
 await hold('retry-snapshot','/api/state','synthetic-b');
 await probe('release','failed-snapshot',true);
 await until("document.getElementById('status').textContent.includes('Sin conexión')");
 await cleared('failed snapshot stays empty');
 await attemptWhileBlocked();
 await hit('retry-snapshot');
 await probe('release','retry-snapshot');
 await readyFor('synthetic-b','new2-synthetic-b');
 assert.equal(await evaluate("document.querySelectorAll('#calendar .appointment').length"),0);
 reportPass({r0ParityBrowser:'PASS',browser:'Chromium CDP',knownAndNew:'DIRECT_NO_EXTRA_CONFIRMATION',clarification:'RELEVANT_ONLY',reschedule:'EXACT_ORIGINAL_EMPLOYEE',typedDateNavigation:'BOOK_AND_MOVE',human:'QUIET_MENU_EXIT',mobile:'390px PASS',tenantSwitch:{directions:'A_TO_B_AND_B_TO_A',persona:'PASS',rapidSwitch:'LATEST_ONLY',delayedResponses:'SUCCESS_AND_ERROR_DISCARDED',sessionFailure:'CLEARED_AND_BLOCKED',snapshotFailure:'CLEARED_BLOCKED_AND_RECOVERED',transitionRequests:0},nativeWindows:process.platform==='win32'?'EXECUTED':'NOT_EXECUTED',realProviders:false});
});
