// Uses the R0 Chromium/Edge fixture and teardown. Device metrics are responsive evidence only.
import path from 'node:path';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {promises as fs} from 'node:fs';
import {browserFixture} from './browser-test-fixture.mjs';
import {freeLoopbackPort} from './command-lock.mjs';
import {httpClient} from './test-fixture.mjs';
import {upgradeOwner,manageOwner} from './owner-admin.mjs';
import {start} from './runtime.mjs';
const run=promisify(execFile);
const wait=ms=>new Promise(r=>setTimeout(r,ms));
test('owner PWA desktop and phone widths, real catalog, history, consent and sign-out',{timeout:180000},async t=>{
 const {s,running,launchBrowser,reportPass}=await browserFixture(t),port=await freeLoopbackPort();
 const fixture=await httpClient(s,running);
 await fixture.send({kind:'TEXT',value:'cita'});
 const offer=await fixture.until(v=>v.replies.at(-1)?.payload.outcome==='OFFER');
 await fixture.send({kind:'ACTION',value:offer.replies.at(-1).payload.choices[0].id});
 await fixture.until(v=>v.replies.at(-1)?.payload.outcome==='CONFIRMED');
 const password=randomUUID(),appPort=await freeLoopbackPort();
 await upgradeOwner(s,s.id,appPort);
 await manageOwner(s,'owner-add','synthetic-a','demo@example.test',password);
 await start(s,0);
 const url='http://localhost:'+appPort+'/';
 const browser=launchBrowser(port);
 let target;for(let i=0;i<100;i++){browser.assertRunning();try{target=await(await fetch('http://127.0.0.1:'+port+'/json/new?'+encodeURIComponent(url),{method:'PUT'})).json();break;}catch{await wait(50);}}assert.ok(target?.webSocketDebuggerUrl,'browser CDP endpoint');
 const ws=browser.openSocket(target.webSocketDebuggerUrl),pending=new Map();await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j;});let sequence=0;
 ws.onmessage=event=>{const m=JSON.parse(event.data);if(m.id){const p=pending.get(m.id);pending.delete(m.id);if(m.error)p.reject(Error(m.error.message));else p.resolve(m.result);}};
 const call=(method,params={})=>new Promise((resolve,reject)=>{const id=++sequence;pending.set(id,{resolve,reject});ws.send(JSON.stringify({id,method,params}));});
 await call('Emulation.setDeviceMetricsOverride',{width:1320,height:930,deviceScaleFactor:1,mobile:false});
 const evaluate=async expression=>{const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error('browser evaluation failed');return r.result?.value;};
 const until=async expression=>{for(let i=0;i<200;i++){try{if(await evaluate(expression))return;}catch{}await wait(50);}throw Error('browser condition timed out: '+expression+' status='+await evaluate("document.getElementById('notice')?.textContent"));};
 const click=id=>evaluate("document.getElementById('"+id+"').click()");
 const tab=name=>evaluate('document.querySelector("[data-tab='+name+']").click()');
 const size=async width=>{
   await call('Emulation.setDeviceMetricsOverride',{width,height:844,deviceScaleFactor:1,mobile:width<600});
   await wait(160);
   assert.ok(await evaluate('document.documentElement.scrollWidth<=innerWidth'),'overflow '+width);
 };
 async function capture(name){
   const image=await call('Page.captureScreenshot',{format:'png'});
   await fs.mkdir('evidence/runs/owner',{recursive:true});
   await fs.writeFile('evidence/runs/owner/'+name+'.png',Buffer.from(image.data,'base64'));
 }
 await until("document.getElementById('entry')?.hidden===false");
 await size(390);
 const signedOut=async()=>{
   await until("document.getElementById('entry')?.hidden===false");
   assert.equal(await evaluate("document.title"),'N – Iniciar sesión');
   assert.ok(await evaluate("!document.body.textContent.includes('Salón Primavera')&&!document.body.textContent.includes('Ana Ejemplo')"));
 };
 await signedOut();
 assert.ok(await evaluate("document.querySelector('link[rel=icon]').href.endsWith('/icon.svg') && !document.querySelector('header a')"));
 const signOut=async()=>{
   if(await evaluate("document.getElementById('workspace').hidden")){
     await evaluate("document.querySelector('#personal-more summary').click();document.querySelector('#personal-account summary').click()");
     await click('personal-logout');
   }else{
     await tab('more');await tab('identity');
     assert.ok(await evaluate("document.querySelector('#identity #logout').offsetWidth>0"));
     await click('logout');
   }
   await signedOut();
 };
 await capture('login');
 assert.equal(await evaluate("document.querySelector('link[rel=manifest]').href"),url+'manifest.webmanifest');
 const manifest=await call('Page.getAppManifest');
 assert.equal(JSON.parse(manifest.data).display,'standalone');
 assert.deepEqual(manifest.errors.filter(e=>e.critical),[]);
 for(const n of [192,512]){
   assert.ok(await evaluate(`(async()=>{const img=new Image();img.src='/${n}.png';await img.decode();return img.naturalWidth===${n}&&img.naturalHeight===${n};})()`));
 }
 assert.deepEqual((await call('Page.getInstallabilityErrors')).installabilityErrors,[]);
 await evaluate("document.getElementById('email').value='demo@example.test';document.getElementById('password').value="+JSON.stringify(password)+";document.getElementById('login').requestSubmit()");
 await until("document.getElementById('biz-save')");
 await click('biz-save');
 await until("document.getElementById('biz-whatsapp')");
 await call('Page.reload');
 await until("document.getElementById('biz-whatsapp') && document.readyState==='complete'");
 await evaluate("document.getElementById('biz-phone').value='5512345678';document.getElementById('biz-whatsapp').value='5598765432'");
 await click('biz-save');
 await until("document.querySelector('#next .card')&&document.querySelector('#summary strong')");
 assert.ok(await evaluate("document.body.innerText.includes('Ana Ejemplo')&&!document.body.innerText.includes('Bernard')"));
 const shell=async width=>{
   await size(width);
   assert.ok(await evaluate("Math.abs(document.getElementById('title').getBoundingClientRect().x+document.getElementById('title').offsetWidth/2-document.documentElement.clientWidth/2)<2"));
   assert.equal(await evaluate("document.title==='N – '+document.getElementById('title').textContent"),true);
   assert.equal(await evaluate("document.querySelectorAll('nav button svg[aria-hidden=true]').length"),4);
   assert.deepEqual(await evaluate("[...document.querySelectorAll('nav button')].map(b=>b.textContent)"),['Inicio','Agenda','Clientes','Más']);
   assert.ok(await evaluate("document.querySelector('nav [aria-current=page]') && !document.getElementById('logout').offsetWidth"));
 };
 await shell(390);await capture('inicio');
 // Shift+Tab from Agenda to the current Inicio button exercises keyboard modality.
 await evaluate("document.querySelector('nav button:nth-of-type(2)').focus()");
 for(const type of ['keyDown','keyUp'])await call('Input.dispatchKeyEvent',{type,key:'Tab',code:'Tab',windowsVirtualKeyCode:9,modifiers:8});
 assert.ok(await evaluate("document.activeElement.matches('nav [aria-current=page]:focus-visible')"));
 assert.match(await evaluate("getComputedStyle(document.activeElement).boxShadow"),/rgb\(255, 255, 255\).*3px inset/);
 await capture('focus');
 await tab('more');await tab('business');
 await until("document.getElementById('biz-save')?.textContent==='Guardar'");
 assert.ok(await evaluate("document.getElementById('biz-phone').value==='5512345678' && document.getElementById('biz-whatsapp').value==='5598765432'"));
 await size(360);await capture('business');
 await evaluate("document.getElementById('biz-name').value='Salón Primavera'");
 assert.ok(await evaluate("!document.title.includes('Primavera')"));
 // Keep the original intervals and validate the retry synchronously before the response.
 assert.deepEqual(await evaluate(`(()=>{
   const form=document.querySelector('#business form'),message=form.querySelector('[role=alert]');
   const input=form.querySelector('.intervals input'),start=input.value;
   input.value='23:59';
   form.requestSubmit();
   const invalid=message.matches('.error')&&message.textContent.includes('revisa el orden');
   input.value=start;
   const rows=[...form.querySelectorAll('.intervals')].map(box=>[box,[...box.children]]);
   for(const [box] of rows)box.replaceChildren();
   form.requestSubmit();
   const empty=message.matches('.error')&&message.textContent==='Agrega al menos un intervalo.';
   for(const [box,children] of rows)box.append(...children);
   form.requestSubmit();
   return [invalid,empty,message.className,message.textContent];
 })()`),[true,true,'','Guardando…']);
 await until("document.title==='N – Salón Primavera' && document.getElementById('notice').innerText.includes('guardados')");
 await tab('more');await capture('more');
 await tab('home');await until("document.querySelector('#summary strong')");
 await shell(1280);await capture('desktop');
 await size(360);
 await tab('appointments');await until("document.querySelector('#appointment-list article button')");
 await evaluate("document.querySelector('#appointment-list article button').click()");
 await until("document.querySelector('#appointment-history').innerText.includes('Cita creada')");
 await size(390);await capture('agenda');
 await tab('more');await tab('services');await until("document.querySelector('#service-list article')");
 assert.deepEqual(await evaluate("[...document.querySelectorAll('#new-service,#new-employee,#service-form button[type=submit],#employee-form button[type=submit]')].map(b=>b.textContent)"),['+ Agregar','Guardar','+ Agregar','Guardar']);
 await click('new-service');
 await evaluate("document.getElementById('service-name').value='Consulta';document.getElementById('service-form').requestSubmit()");
 await until("document.getElementById('service-list').innerText.includes('Consulta')");
 await until("document.getElementById('notice').textContent.startsWith('Guardado')");
 await size(390);await capture('servicios');
 await tab('more');await tab('employees');await until("document.querySelector('#employee-list button')");
 await evaluate("document.querySelector('#employee-list button').click()");
 await size(360);
 await evaluate("document.getElementById('employee-name').value='Sandra';document.getElementById('employee-form').requestSubmit()");
 await until("document.getElementById('employee-list').innerText.includes('Sandra')");
 await tab('clients');await until("document.querySelector('#contacts textarea')");
 await size(390);await capture('clientes');
 await evaluate("document.querySelector('#contacts textarea').value='En persona';document.querySelector('#contacts input').click();document.querySelector('#contacts button').click()");
 await until("document.getElementById('contacts').innerText.includes('Autorizado')");
 await call('Page.reload');
 await until("document.querySelector('#summary strong')");
 await until("document.title==='N – Salón Primavera'");
 await signOut();
 assert.equal(await evaluate("sessionStorage.length+localStorage.length"),0);
 // Only observe request targets and headers. Never write links, cookies or request bodies to test logs.
 const paths=[];
 ws.addEventListener('message',e=>{
   const msg=JSON.parse(e.data);
   if(msg.method==='Network.requestWillBeSent'){
     const r=msg.params.request;
     paths.push([r.method,r.url,r.headers.Referer??'']);
   }
 });
 await call('Network.enable');
 const type=(id,value)=>evaluate("document.getElementById('"+id+"').value="+JSON.stringify(value));
 const login=async(email,value)=>{
   await until("document.getElementById('entry')?.hidden===false");
   await type('email',email);await type('password',value);
   await evaluate("document.getElementById('login').requestSubmit()");
 };
 const leave=signOut;
 const operator=async(command,...args)=>{
   const result=await run(process.execPath,['local/cli.mjs',command,'--state-dir',s.directory,'--confirm',s.id,...args]);
   return JSON.parse(result.stdout);
 };
 await login('demo@example.test',password);
 await until("document.querySelector('#summary strong')");
 await tab('more');await tab('team');
 await until("document.querySelector('[data-action=invite]')");
 await evaluate("document.querySelector('[data-action=invite]').click()");
 await until("document.getElementById('join-link')");
 const invitation=await evaluate("document.getElementById('join-link').value");
 await leave();
 await call('Page.navigate',{url:invitation});
 await until("location.hash===''&&document.getElementById('capability')?.hidden===false");
 const staffEmail='demo-staff@example.test',staffPassword=randomUUID();
 await click('register');
 await type('flow-email',staffEmail);await type('flow-newPassword',staffPassword);
 await click('flow-submit');
 await until("document.getElementById('access-result').textContent.includes('Inicia sesión')");
 await login(staffEmail,staffPassword);
 await until("document.getElementById('join-request')");
 await click('join-request');
 await until("document.getElementById('membership').innerText.includes('Pendiente')");
 assert.equal(await evaluate("document.getElementById('workspace').hidden"),true);
 await leave();
 await login('demo@example.test',password);
 await until("document.querySelector('#summary strong')");
 await tab('more');await tab('team');
 await until("document.querySelector('[data-action=approve]')");
 assert.ok(await evaluate("document.getElementById('team-cards').innerText.includes('Correo no verificado (simulación)') && document.getElementById('team-cards').innerText.includes('Solicitud · ')"));
 await evaluate("window.confirm=m=>{window.approval=m;return true};document.querySelector('[data-action=approve]').click()");
 assert.ok(await evaluate("window.approval.includes('Correo no verificado (simulación)') && window.approval.includes('Solicitud · ')"));
 await until("document.querySelector('[data-action=revoke]')");
 await leave();
 await login(staffEmail,staffPassword);
 await until("document.getElementById('next-work')?.getAttribute('aria-pressed')==='true'");
 await click('past-work');
 await until("document.getElementById('past-work')?.getAttribute('aria-pressed')==='true'");
 await click('next-work');
 await until("document.getElementById('next-work')?.getAttribute('aria-pressed')==='true'");
 await size(360);
 assert.ok(await evaluate("!document.body.innerText.includes('Administrar')&&document.getElementById('workspace').hidden"));
 await leave();
 await click('recover');await type('flow-email',staffEmail);await click('flow-submit');
 await until("document.getElementById('access-result').textContent.includes('buzón')");
 const reset=(await operator('test-mailbox','--email',staffEmail)).link;
 assert.ok(reset?.includes('#reset='));
 await call('Page.navigate',{url:reset});
 await until("location.hash===''&&document.getElementById('reset-open')");
 await click('reset-open');
 const newPassword=randomUUID();
 await type('flow-newPassword',newPassword);await click('flow-submit');
 await until("document.getElementById('access-result').textContent.includes('actualizada')");
 await login(staffEmail,newPassword);
 await until("document.getElementById('staff-schedule')?.hidden===false");
 await leave();
 await click('google-login');
 await until("document.getElementById('challenge-id')");
 const id=await evaluate("document.getElementById('challenge-id').textContent");
 assert.ok((await operator('test-google','--subject','independent-persona','--request',id)).approved);
 await click('flow-submit');
 await until("document.querySelector('#membership button')");
 assert.equal(await evaluate("document.getElementById('staff-schedule').hidden"),true);
 await leave();
 // The operator displays links once. Only a fragment may carry the capability.
 await call('Page.navigate',{url:invitation+'&reset=invalid'});
 await until("location.hash===''&&document.getElementById('capability').textContent.includes('no es válido')");
 const log=await fs.readFile(path.join(s.directory,'worker.log'),'utf8');
 const links=[invitation,reset].map(x=>x.split('=').at(-1));
 assert.ok(links.every(v=>!log.includes(v)&&v.length===64&&!paths.some(([,target,ref])=>target.includes(v)||ref.includes(v))));
 for(const route of ['join','reset']){
   assert.ok(paths.some(([method,target])=>method==='POST'&&target===url+'app/'+route));
 }
 const history=await call('Page.getNavigationHistory');
 assert.ok(history.entries.every(row=>links.every(v=>!row.url.includes(v))));
 assert.equal(await evaluate("sessionStorage.length+localStorage.length"),0);
 reportPass({widths:[360,390,1280],presentation:true,keyboardFocus:true,validationRetry:true,employeeViews:true,manifest:true,setupResume:true,approvalWarning:true,staff:true,fragmentChecks:true,cliOnly:true,native:false});
});
