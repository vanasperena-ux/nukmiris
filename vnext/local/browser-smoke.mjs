// Actual browser interaction through Chromium/Edge CDP. No external page/provider.
import {test} from 'node:test';
import {shortDate} from '../dist/src/domain/short-date.js';
import assert from 'node:assert/strict';
import {browserFixture} from './browser-test-fixture.mjs';
import {promises as fs} from 'node:fs';
import path from 'node:path';
import {freeLoopbackPort} from './command-lock.mjs';
const wait=ms=>new Promise(r=>setTimeout(r,ms));
test('L2 real browser: known/new customer direct booking, calendar and isolated business selector',{timeout:660000},async t=>{
 const {s,running,parent,launchBrowser,reportPass}=await browserFixture(t),port=await freeLoopbackPort();
 const browser=launchBrowser(port);
 let target;for(let i=0;i<100;i++){browser.assertRunning();try{target=await(await fetch('http://127.0.0.1:'+port+'/json/new?'+encodeURIComponent(running.url),{method:'PUT'})).json();break;}catch{await wait(50);}}assert.ok(target?.webSocketDebuggerUrl,'browser CDP endpoint');
 const ws=browser.openSocket(target.webSocketDebuggerUrl),pending=new Map();await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j;});let sequence=0;
 ws.onmessage=event=>{const m=JSON.parse(event.data);if(m.id){const p=pending.get(m.id);pending.delete(m.id);if(m.error)p.reject(Error(m.error.message));else p.resolve(m.result);}};
 const call=(method,params={})=>new Promise((resolve,reject)=>{const id=++sequence;pending.set(id,{resolve,reject});ws.send(JSON.stringify({id,method,params}));});
 await call('Emulation.setDeviceMetricsOverride',{width:1320,height:930,deviceScaleFactor:1,mobile:false});
 const evaluate=async expression=>{const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error('browser evaluation failed');return r.result?.value;};
 const until=async expression=>{for(let i=0;i<200;i++){try{if(await evaluate(expression))return;}catch{}await wait(50);}throw Error('browser condition timed out: '+expression+' status='+await evaluate("document.getElementById('status')?.textContent"));};
 const send=value=>evaluate("document.getElementById('message').value="+JSON.stringify(value)+";document.getElementById('composer').requestSubmit();true");
 await until("document.getElementById('status').textContent.includes('Conectado')");await send('cita');await until("document.querySelectorAll('.choices button:not(:disabled)').length===3");await evaluate("document.querySelector('.choices button:not(:disabled)').click();true");await until("document.querySelector('.confirmed') && document.querySelectorAll('.appointment').length===1");
 await evaluate("document.querySelector('.appointment').click();true");await until("!document.getElementById('appointment-detail').hidden && document.getElementById('appointment-detail').textContent.includes('Ana Ejemplo')");assert.equal(await evaluate("document.getElementById('appointment-detail').textContent.includes('Cita general')"),true);
 await send('menu');await until("Array.from(document.querySelectorAll('.choices button:not(:disabled)')).some(b=>b.textContent==='Agendar una cita')");assert.equal(await evaluate("Array.from(document.querySelectorAll('.choices button:not(:disabled)')).map(b=>b.textContent).join('|')"),'Agendar una cita|Reagendar / cancelar|Hablar con alguien');
 await evaluate("document.querySelector('.choices button:not(:disabled)').click();true");await until("Array.from(document.querySelectorAll('.choices button:not(:disabled)')).some(b=>b.textContent==='Más opciones')");await evaluate("Array.from(document.querySelectorAll('.choices button:not(:disabled)')).find(b=>b.textContent==='Más opciones').click();true");await until("Array.from(document.querySelectorAll('.choices button:not(:disabled)')).some(b=>b.textContent==='Elegir fecha')");await evaluate("Array.from(document.querySelectorAll('.choices button:not(:disabled)')).find(b=>b.textContent==='Elegir fecha').click();true");await until("document.querySelectorAll('.whatsapp-list li button:not(:disabled)').length>=4");assert.equal(await evaluate("document.querySelectorAll('.choices button:not(:disabled)').length"),0);
 // The booked day may have just one remaining start. Type a different offered day.
 const {serverNow,timeZone,starts,dates}=await evaluate(`(async()=>{
   const bound=session,state=await api('/api/state',undefined,bound);
   if(session!==bound||state.businessId!==bound.businessId||state.subject!==bound.subject)throw Error('scope');
   return {serverNow:state.serverNow,timeZone:businesses.find(b=>b.id===bound.businessId).timeZone,
     starts:state.appointments.map(a=>a.start_at),
     dates:[...document.querySelectorAll('.whatsapp-list li button:not(:disabled)')].map(b=>b.textContent)};
 })()`);
 assert.equal(starts.length,1);
 assert.equal(timeZone,'America/Mexico_City');
 const bookedDate=shortDate(starts[0],timeZone,false);
 const otherDate=dates.find(label=>label!==bookedDate&&label!=='Más fechas'&&label!=='Fechas anteriores');
 assert.ok(otherDate,'expected an offered date outside the booked day');
 assert.notEqual(otherDate,bookedDate);
 console.log(JSON.stringify({serverNow,timeZone,bookedStart:starts[0],bookedDate,dates,otherDate}));
 await send(otherDate);
 await until("document.querySelectorAll('.choices button:not(:disabled)').length===3");
 const offered=await evaluate("Array.from(document.querySelectorAll('.choices button:not(:disabled)'),b=>b.textContent)");
 assert.ok(offered.slice(0,2).every(label=>label.startsWith(otherDate+' ')),'both times belong to the typed date');
 await send('humano');await until("document.getElementById('messages').textContent.includes('Escribe tu mensaje.')");const botCount=await evaluate("document.querySelectorAll('.message:not(.customer)').length");await send('Necesito ayuda');await until("Array.from(document.querySelectorAll('.message.customer')).some(e=>e.textContent.includes('Necesito ayuda')) && document.getElementById('status').textContent.includes('Conectado')");assert.equal(await evaluate("document.querySelectorAll('.message:not(.customer)').length"),botCount);await send('menu ½');await until("Array.from(document.querySelectorAll('.message.customer')).some(e=>e.textContent.includes('menu ½')) && document.getElementById('status').textContent.includes('Conectado')");assert.equal(await evaluate("document.querySelectorAll('.message:not(.customer)').length"),botCount);await send('menu');await until("Array.from(document.querySelectorAll('.choices button:not(:disabled)')).some(b=>b.textContent==='Agendar una cita')");
 await evaluate("document.getElementById('persona').value='new';document.getElementById('persona').dispatchEvent(new Event('change'));true");await until("!document.querySelector('.message.customer') && !document.getElementById('message').disabled");await send('cita');await until("document.querySelectorAll('.choices button:not(:disabled)').length===3");await evaluate("document.querySelector('.choices button:not(:disabled)').click();true");await until("document.getElementById('messages').textContent.includes('nombre completo')");await send('gracias');await until("document.getElementById('messages').textContent.includes('ambos apellidos si los tienes')");assert.equal(await evaluate("document.querySelectorAll('.appointment').length"),1);assert.equal(await evaluate("!!document.querySelector('.confirmed')"),false);await send('Hola!');await until("Array.from(document.querySelectorAll('.choices button:not(:disabled)')).some(b=>b.textContent==='Agendar una cita')");await send('horarios');await until("Array.from(document.querySelectorAll('.choices button:not(:disabled)')).some(b=>b.textContent==='Más opciones')");await evaluate("document.querySelector('.choices button:not(:disabled)').click();true");await until("Array.from(document.querySelectorAll('.message:not(.customer)')).at(-1).textContent.includes('nombre completo')");await send('María Ejemplo');await until("document.querySelector('.confirmed') && document.querySelectorAll('.appointment').length===2");
 await evaluate("document.getElementById('messages').scrollTop=document.getElementById('messages').scrollHeight;true");await wait(200);
 assert.equal(await evaluate("document.getElementById('composer').getBoundingClientRect().bottom<=innerHeight"),true,'composer stays visible while chat history scrolls');
 const screenshot=await call('Page.captureScreenshot',{format:'png'});await fs.writeFile(process.argv[3]??path.join(parent,'browser.png'),Buffer.from(screenshot.data,'base64'));
 await evaluate("document.getElementById('business').value='synthetic-b';document.getElementById('business').dispatchEvent(new Event('change'));true");await until("document.getElementById('business-name').textContent.includes('Bernard') && document.querySelectorAll('.appointment').length===0");assert.equal(await evaluate("document.getElementById('messages').textContent.includes('María Ejemplo')"),false);
 reportPass({browser:'Chromium/Edge CDP',platform:process.platform,knownBooking:'PASS',newNameAfterSlot:'PASS',directSelection:'PASS',calendarBookings:2,businessIsolation:'PASS',loopbackOnly:true,postgres:s.observed.serverVersion,nativeWindows:process.platform==='win32'?'EXECUTED':'NOT RUN'});
});
