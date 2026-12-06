import {test} from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {InteractiveBooking} from '../src/application/interactive-booking.js';
import {appointmentIntentContext} from '../src/application/appointment-management.js';
import {AvailabilityOracle} from '../src/application/availability-oracle.js';
import {whatsappPresentation} from '../src/domain/whatsapp-presentation.js';
import {object,text,type ObjectValue,type Faults} from '../src/domain/protocol.js';
import {FakeAvailabilityCalendar,l1Config} from './support/l1-calendar.js';
import {rc1Setup} from './support/rc1-fixture.js';
type Setup=Awaited<ReturnType<typeof rc1Setup>>;
async function book(s:Setup,day=2,who=s.subject){await s.send('cita',who);return s.choose(await s.send(day+' ene 2030',who),0,who);}
const count=async(s:Setup)=>(await s.f.rows('operation')).length;

for(const phrase of ['Hola, quiero una cita','Me puedes agendar?','Quiero sacar turno'])for(const known of [true,false])test('G1 natural BOOK direct flow '+phrase+' / '+known,async t=>{
 const s=await rc1Setup(t),who=known?s.subject:'new-intent-customer';
 const offer=await s.send(phrase,who);assert.equal(s.last(offer)['outcome'],'OFFER');assert.equal(await count(s),0);
 let state=await s.choose(offer,0,who);if(!known){assert.equal(s.last(state)['outcome'],'NAME_REQUIRED');assert.equal(await count(s),0);state=await s.send('María Fernández',who);}
 assert.equal(s.last(state)['outcome'],'CONFIRMED');assert.equal(await count(s),1);assert.equal((await s.f.rows('local_calendar')).length,1);
});

for(const phrase of ['Necesito cambiar mi cita','Puedo pasar mi cita al jueves?','Cancélame la cita por favor'])test('G1 natural management retains explicit source selection: '+phrase,async t=>{
 const s=await rc1Setup(t);await book(s);const before=(await s.f.rows('appointment'))[0]!,picker=await s.send(phrase);
 assert.equal(s.last(picker)['outcome'],'APPOINTMENTS');assert.equal(s.choices(picker).length,1);assert.equal(await count(s),1);
 let state=await s.choose(picker);if(phrase.startsWith('Canc'))assert.equal(s.last(state)['outcome'],'CANCELLED');
 else{assert.equal(s.last(state)['outcome'],'OFFER');assert.equal(await count(s),1);state=await s.choose(state);assert.equal(s.last(state)['outcome'],'RESCHEDULED');const moved=(await s.f.rows('appointment'))[0]!;for(const key of ['id','event_id','resource_id','buffer_minutes'])assert.equal(moved[key],before[key]);}
 assert.equal(await count(s),2);
});

for(const intent of ['Agendar una cita','Cancelar mi cita'])test('G1 combined request chooses only relevant workflow without mutation: '+intent,async t=>{
 const s=await rc1Setup(t);await book(s);const view=await s.send('Quiero cancelar mi cita y hacer otra');
 assert.equal(s.last(view)['outcome'],'INTENT_CLARIFICATION');assert.equal(s.last(view)['text'],'¿Qué quieres hacer primero?');
 assert.deepEqual(s.choices(view).map(c=>c['title']),['Agendar una cita','Cancelar mi cita']);
 for(const choice of s.choices(view))assert.match(text(choice['id']),/^[0-9a-f-]{36}$/);
 assert.equal(await count(s),1);const next=await s.choose(view,s.choices(view).findIndex(c=>c['title']===intent));
 assert.equal(s.last(next)['outcome'],intent==='Agendar una cita'?'OFFER':'APPOINTMENTS');assert.equal(await count(s),1);
});

for(const value of ['No quiero cancelar mi cita','Necesito información sobre cancelaciones','Cancelarina García','solicita ayuda'])test('G1 denied/information/substrings never select an operation or human escalation: '+value,async t=>{
 const s=await rc1Setup(t);const state=await s.send(value);assert.equal(s.last(state)['outcome'],'MENU');assert.equal(await count(s),0);assert.equal((await s.f.rows('local_support_message')).length,0);
});
test('G1 explicit contrast starts rescheduling without cancelling or selecting a date',async t=>{
 const s=await rc1Setup(t);await book(s);const view=await s.send('No quiero cancelar, sino reagendar mi cita');assert.equal(s.last(view)['outcome'],'APPOINTMENTS');assert.equal(await count(s),1);assert.equal((await s.f.rows('appointment'))[0]!['state'],'ACTIVE');
});

for(const total of [0,1,2])test('G1 nonattendance needs only owned upcoming appointments: '+total,async t=>{
 const s=await rc1Setup(t);for(let i=0;i<total;i++)await book(s,2+i);const state=await s.send('No podré asistir');
 assert.equal(s.last(state)['outcome'],total?'INTENT_CLARIFICATION':'MENU');assert.equal(await count(s),total);
 if(total){assert.equal(s.last(state)['text'],'¿Quieres reagendar o cancelar tu cita?');assert.deepEqual(s.choices(state).map(c=>c['title']),['Reagendar mi cita','Cancelar mi cita']);const picker=await s.choose(state);assert.equal(s.last(picker)['outcome'],'APPOINTMENTS');assert.equal(s.choices(picker).length,total);assert.equal(await count(s),total);}
});
test('G1 contextual Thursday phrase opens source picker but never selects Thursday or mutates',async t=>{
 const s=await rc1Setup(t);await book(s);const state=await s.send('No puedo mañana, mejor el jueves');assert.equal(s.last(state)['outcome'],'APPOINTMENTS');assert.equal(await count(s),1);assert.equal((await s.f.rows('appointment'))[0]!['state'],'ACTIVE');
});
test('G1 context excludes other customers/tenants, cancelled and past appointments',async t=>{
 const s=await rc1Setup(t);await book(s,2,'other-person');await s.app.submit('synthetic-b','customer-synthetic-b',randomUUID(),{kind:'TEXT',value:'cita'});await s.tick();const foreign=await s.app.snapshot('synthetic-b','customer-synthetic-b');await s.app.submit('synthetic-b','customer-synthetic-b',randomUUID(),{kind:'ACTION',value:text((object((foreign['replies'] as ObjectValue[]).at(-1)!['payload'])['choices'] as ObjectValue[])[0]!['id'])});await s.tick();assert.equal((await s.f.rows('appointment','synthetic-b')).length,1);
 let state=await s.send('No podré asistir');assert.equal(s.last(state)['outcome'],'MENU');
 await book(s,3);await s.choose(await s.send('cancelar'));state=await s.send('No podré asistir');assert.equal(s.last(state)['outcome'],'MENU');
 await book(s,4);s.f.clock.instant=Date.parse('2030-01-05T12:00:00Z');state=await s.send('No podré asistir');assert.equal(s.last(state)['outcome'],'MENU');
 const context=await appointmentIntentContext(s.scopes[0]!.reducer,s.b,s.subject);assert.deepEqual(context,{hasUpcomingAppointment:false,held:false});
});

test('G1 lookup failure reports safe assistance instead of pretending no appointment',async t=>{
 let fail=true;const faults:Faults={async hit(point){if(fail&&point==='intent.beforeContextLookup'){fail=false;throw Error('synthetic_lookup_unavailable');}}};
 const s=await rc1Setup(t,faults);await book(s);const state=await s.send('No podré asistir');assert.equal(s.last(state)['outcome'],'MANAGEMENT_HELD');assert.match(text(s.last(state)['text']),/No pude consultar tus citas/);assert.doesNotMatch(text(s.last(state)['text']),/No encontré citas/);assert.equal(await count(s),1);assert.ok((state['diagnostics'] as ObjectValue[]).some(d=>d['code']==='INTENT_CONTEXT_HELD'));
 assert.equal(s.choices(state).length,0);
 const retry=await s.send('No podré asistir');
 assert.equal(s.last(retry)['outcome'],'INTENT_CLARIFICATION');
 assert.equal(await count(s),1);
});
test('G1 UNKNOWN booking holds recognition and context detects protected pending appointment',async t=>{
 const s=await rc1Setup(t),offer=await s.send('cita');s.app.providers.get(s.b)!.failure='BEFORE_APPLY';await s.choose(offer);
 const context=await appointmentIntentContext(s.scopes[0]!.reducer,s.b,s.subject);assert.equal(context.held,true);
 const before=await s.app.snapshot(s.b,s.subject),attempts=await s.f.rows('attempt'),protections=await s.f.rows('protection');
 for(const value of ['No podré asistir','Quiero sacar turno','otra fecha'])await s.send(value);
 const restarted=new InteractiveBooking(s.scopes);t.after(()=>restarted.stop());await restarted.tick();const after=await restarted.snapshot(s.b,s.subject);
 assert.equal((after['replies'] as ObjectValue[]).length,(before['replies'] as ObjectValue[]).length);assert.equal(await count(s),1);
 assert.deepEqual(await s.f.rows('attempt'),attempts);assert.deepEqual(await s.f.rows('protection'),protections);assert.equal((await s.f.rows('local_calendar')).length,0);
});

test('G1 human mode owns natural phrases, Unicode text and date shortcuts until menu',async t=>{
 const s=await rc1Setup(t);await s.send('humano');const before=await s.app.snapshot(s.b,s.subject);
 for(const value of ['Quiero sacar turno','No podré asistir','otra fecha','Menu¹','menu ½'])await s.send(value);
 const after=await s.app.snapshot(s.b,s.subject);assert.equal((after['replies'] as ObjectValue[]).length,(before['replies'] as ObjectValue[]).length);assert.equal(await count(s),0);assert.equal((await s.f.rows('local_support_message')).length,6);
 await s.send('menu');assert.equal(s.last(await s.send('Quiero sacar turno'))['outcome'],'OFFER');
});
for(const name of ['Reprogramar García','Agendame García'])test('G1 valid name with a recognized intent word stays name: '+name,async t=>{
 const s=await rc1Setup(t),who='natural-word-name';await s.choose(await s.send('cita',who),0,who);const state=await s.send(name,who);assert.equal(s.last(state)['outcome'],'CONFIRMED');assert.equal(await count(s),1);assert.equal((await s.f.rows('local_customer')).find(c=>c['name']===name)!['name'],name);
});
test('G1 conversational/intent text during NAME_REQUIRED is not a name or flow switch',async t=>{
 const s=await rc1Setup(t),who='active-name';await s.choose(await s.send('cita',who),0,who);
 for(const value of ['Hola, quiero una cita','Necesito cambiar mi cita','otra fecha','Cita Reagendar García']){const state=await s.send(value,who);assert.equal(s.last(state)['outcome'],'NAME_REQUIRED');assert.equal(await count(s),0);}
 assert.equal((await s.f.rows('customer')).filter(c=>c['subject']===who).length,0);
});

for(const phase of ['date','source','service'])test('G1 active '+phase+' input is never hijacked into natural booking',async t=>{
 const s=await rc1Setup(t);if(phase==='service')await s.save('service',object(s.service()));
 if(phase==='source'){await book(s);await s.send('reagendar');}else await s.send('cita');
 const before=await count(s),state=await s.send('Quiero sacar turno');assert.notEqual(s.last(state)['outcome'],'BOOK_REQUEST');assert.equal(await count(s),before);
 if(phase!=='date')assert.notEqual(s.last(state)['outcome'],'OFFER');else assert.match(text(s.last(state)['text']),/fecha/);
});

for(const point of ['intent.afterContextLookup','local-view.beforeCommit','local-view.afterCommit'])test('G1 clarification crash at '+point+' reuses durable view/actions on restart',async t=>{
 let cut=true;const faults:Faults={async hit(actual){if(cut&&actual===point){cut=false;throw Error('synthetic_cut');}}};
 const s=await rc1Setup(t);await book(s);const worker=new InteractiveBooking(s.scopes,faults);t.after(()=>worker.stop());
 const request=randomUUID();await worker.submit(s.b,s.subject,request,{kind:'TEXT',value:'No podré asistir'});await worker.tick();
 const next=new InteractiveBooking(s.scopes);t.after(()=>next.stop());for(let i=0;i<4;i++)await next.tick();const state=await next.snapshot(s.b,s.subject);assert.equal(s.last(state)['outcome'],'INTENT_CLARIFICATION');assert.equal(await count(s),1);
 const ids=s.choices(state).map(c=>c['id']);await next.submit(s.b,s.subject,request,{kind:'TEXT',value:'No podré asistir'});await next.tick();assert.deepEqual(s.choices(await next.snapshot(s.b,s.subject)).map(c=>c['id']),ids);
});
for(const mode of ['expired','menu','human','foreign-customer','foreign-tenant'])test('G1 stale/foreign clarification '+mode+' cannot mutate a booking',async t=>{
 const s=await rc1Setup(t);await book(s);const view=await s.send('Quiero cancelar mi cita y hacer otra'),id=text(s.choices(view)[1]!['id']);
 if(mode==='expired')s.f.clock.instant+=16*60000;if(mode==='menu')await s.send('menu');if(mode==='human')await s.send('humano');
 const before=await count(s);if(mode==='foreign-tenant'){await s.app.submit('synthetic-b','customer-synthetic-b',randomUUID(),{kind:'ACTION',value:id});await s.tick();}else await s.send(id,mode==='foreign-customer'?'foreign':s.subject,'ACTION');
 assert.equal(await count(s),before);assert.equal((await s.f.rows('appointment'))[0]!['state'],'ACTIVE');
});
test('G1 duplicate/concurrent clarification taps select only workflow and cannot create a mutation',async t=>{
 const s=await rc1Setup(t);await book(s);const view=await s.send('Quiero cancelar mi cita y hacer otra'),id=text(s.choices(view)[1]!['id']),request=randomUUID();
 await Promise.all([s.app.submit(s.b,s.subject,request,{kind:'ACTION',value:id}),s.app.submit(s.b,s.subject,request,{kind:'ACTION',value:id})]);await s.tick();const state=await s.app.snapshot(s.b,s.subject);assert.equal(s.last(state)['outcome'],'APPOINTMENTS');assert.equal(await count(s),1);
 await s.send(id,s.subject,'ACTION');assert.equal(await count(s),1);
});
test('G1 catalog edit between clarifier and selected workflow never redirects cancellation to booking',async t=>{
 const s=await rc1Setup(t);await book(s);const view=await s.send('Quiero cancelar mi cita y hacer otra');await s.save('service',object({...((await s.catalog.load()).services[0]!),priceMinor:12345}));
 const state=await s.choose(view,1);assert.equal(s.last(state)['outcome'],'APPOINTMENTS');assert.equal(await count(s),1);
});

for(const shortcut of ['otra fecha','  OtRa   FeChA  ','elegir fecha','ELEGIR FECHA'])for(const move of [false,true])test('G2 '+shortcut+' opens fresh dates in '+(move?'MOVE':'booking')+' without mutation',async t=>{
 const s=await rc1Setup(t);if(move){await book(s);await s.choose(await s.send('reagendar'));}else await s.send('cita');
 const before=await count(s),appointments=await s.f.rows('appointment'),state=await s.send(shortcut);
 assert.equal(s.last(state)['outcome'],'DATES');assert.equal(s.last(state)['presentation'],'LIST');assert.ok(s.choices(state).length>=3);assert.equal(await count(s),before);assert.deepEqual(await s.f.rows('appointment'),appointments);
 if(move){const times=await s.choose(state);const done=await s.choose(times);assert.equal(s.last(done)['outcome'],'RESCHEDULED');const after=(await s.f.rows('appointment'))[0]!;for(const key of ['id','event_id','resource_id','buffer_minutes'])assert.equal(after[key],appointments[0]![key]);}
});
test('G2 direct shortcut shares button navigation and keeps date/time pages plus typed date errors',async t=>{
 const s=await rc1Setup(t),offer=await s.send('cita'),old=text(s.choices(offer)[0]!['id']);let state=await s.choose(offer,2);state=await s.send('elegir fecha');assert.equal(s.last(state)['outcome'],'DATES');
 state=await s.choose(state,s.choices(state).findIndex(c=>c['title']==='Más fechas'));state=await s.send('otra fecha');assert.equal(s.last(state)['outcome'],'DATES');state=await s.choose(state);assert.equal(s.last(state)['outcome'],'OFFER');
 for(const value of ['31 feb 2030','ayer','en 366 días']){const invalid=await s.send(value);assert.equal(s.last(invalid)['outcome'],'OFFER');assert.equal(await count(s),0);}
 await s.send(old,s.subject,'ACTION');assert.equal(await count(s),0);
});
for(const days of [0,1,3])test('G2 '+days+' available dates use valid TEXT/list presentation',async t=>{
 const s=await rc1Setup(t);if(days===0)s.scopes[0]!.config={...s.scopes[0]!.config,hours:{}};if(days===1)s.scopes[0]!.config={...s.scopes[0]!.config,maxBookingHorizonDays:1};
 await s.send('cita');const state=await s.send('otra fecha'),payload=s.last(state);assert.equal(payload['outcome'],'DATES');assert.ok(whatsappPresentation(payload as unknown as Parameters<typeof whatsappPresentation>[0]));
 const dates=s.choices(state).filter(c=>!['Más fechas','Fechas anteriores'].includes(text(c['title'])));assert.equal(dates.length,days);assert.equal(payload['presentation'],days?'LIST':'TEXT');assert.equal(await count(s),0);
});
test('G2 idle/name/service/human states do not gain date navigation',async t=>{
 const s=await rc1Setup(t);assert.equal(s.last(await s.send('otra fecha'))['outcome'],'MENU');await s.choose(await s.send('cita','new-date-name'),0,'new-date-name');assert.equal(s.last(await s.send('otra fecha','new-date-name'))['outcome'],'NAME_REQUIRED');
 await s.send('humano');
 const before=await s.app.snapshot(s.b,s.subject),after=await s.send('elegir fecha');
 assert.equal(BigInt(text(after['currentRevision'])),BigInt(text(before['currentRevision']))+1n);
 assert.deepEqual(after['replies'],before['replies']);
 assert.equal(s.last(after)['outcome'],'HUMAN_HANDOFF');
 assert.equal(Number(after['supportMessages']),Number(before['supportMessages'])+1);
 assert.equal(await count(s),0);
 await s.save('service',object(s.service()));
 assert.equal(s.last(await s.send('cita','service-navigation'))['outcome'],'SERVICES');
 assert.equal(s.last(await s.send('otra fecha','service-navigation'))['outcome'],'SERVICES');
 assert.equal(await count(s),0);
});
test('G2 expired text navigation refuses old flow instead of publishing dates',async t=>{
 const s=await rc1Setup(t);await s.send('cita');s.f.clock.instant+=16*60000;const state=await s.send('otra fecha');assert.notEqual(s.last(state)['outcome'],'DATES');assert.match(text(s.last(state)['text']),/venció/);assert.equal(await count(s),0);
});
test('G2 duplicate text request and application restart reuse the displayed view identities',async t=>{
 const s=await rc1Setup(t);await s.send('cita');const request=randomUUID();await s.app.submit(s.b,s.subject,request,{kind:'TEXT',value:'otra fecha'});await s.tick();const before=await s.app.snapshot(s.b,s.subject),ids=s.choices(before).map(c=>c['id']);
 const next=new InteractiveBooking(s.scopes);t.after(()=>next.stop());await next.submit(s.b,s.subject,request,{kind:'TEXT',value:'otra fecha'});await next.tick();const after=await next.snapshot(s.b,s.subject);assert.deepEqual(s.choices(after).map(c=>c['id']),ids);assert.equal(await count(s),0);
});
test('G2 incomplete/failing calendar read cannot publish a false empty date list',async()=>{
 const calendar=new FakeAvailabilityCalendar(),oracle=new AvailabilityOracle(l1Config('UTC'),calendar,()=> '2030-01-01T09:00:00Z');await oracle.open();calendar.read=async()=>{throw Error('synthetic_calendar_unavailable');};await assert.rejects(oracle.openDateSelection(),/READ_FAILED/);
});

test('G1/G2 preserve exact reminder actions, generic attendance precedence and current uncertainty rules',async t=>{
 const s=await rc1Setup(t);for(const scope of s.scopes)scope.operator=s.f.role('operator');const reminders=s.app.ownerReminders(s.b)!;await reminders.configure(randomUUID(),{action:'ENABLE',enabled:true});await reminders.grant(randomUUID(),s.subject,'SYNTHETIC_OWNER_EVIDENCE','Permiso sintético explícito para este negocio.');
 await book(s,10);let jobs=(await reminders.activity())['jobs'] as ObjectValue[];const request=jobs.find(j=>j['kind']==='confirmation')!;s.f.clock.instant=Date.parse(text(request['dueAt']));await s.tick();
 const state=await s.app.snapshot(s.b,s.subject),message=(state['replies'] as ObjectValue[]).find(r=>object(r['payload'])['jobId']===request['id'])!;const buttons=object(message['payload'])['choices'] as ObjectValue[];
 await s.send(text(buttons[0]!['id']),s.subject,'ACTION');jobs=(await reminders.activity())['jobs'] as ObjectValue[];assert.ok(jobs.every(j=>j['attendance']==='CONFIRMED'));assert.equal(await count(s),1);
 const picker=await s.send('Necesito cambiar mi cita');
 assert.equal(s.last(picker)['outcome'],'APPOINTMENTS');
 const preserved=await s.send('Quiero sacar turno');
 assert.equal(s.last(preserved)['outcome'],'APPOINTMENTS');
 assert.deepEqual(s.choices(preserved).map(c=>c['title']),s.choices(picker).map(c=>c['title']));
 await s.send('menu');await s.send('otra fecha');const next=await s.app.snapshot(s.b,s.subject);assert.notEqual(s.last(next)['outcome'],'DATES');assert.equal(await count(s),1);
});

for(const first of ['selection','menu'])test('G1 clarification selection/menu race order '+first+' cannot reserve or cancel',async t=>{
 const s=await rc1Setup(t);await book(s);const clarifier=await s.send('Quiero cancelar mi cita y hacer otra'),id=text(s.choices(clarifier)[1]!['id']);
 const selection={kind:'ACTION' as const,value:id},menu={kind:'TEXT' as const,value:'menu'};
 await s.app.submit(s.b,s.subject,randomUUID(),first==='selection'?selection:menu);await s.app.submit(s.b,s.subject,randomUUID(),first==='selection'?menu:selection);
 const other=new InteractiveBooking(s.scopes);t.after(()=>other.stop());await Promise.all([s.app.tick(),other.tick()]);await s.tick();assert.equal(await count(s),1);assert.equal((await s.f.rows('appointment'))[0]!['state'],'ACTIVE');
});
test('G1 concurrent customers using natural booking preserve per-employee capacity and customer ownership',async t=>{
 const s=await rc1Setup(t),otherSubject='parallel-natural';const customerId=randomUUID();await s.f.admin.query('INSERT INTO core.customer VALUES($1,$2,$3)',[s.b,customerId,otherSubject]);await s.f.admin.query('INSERT INTO core.local_customer VALUES($1,$2,$3)',[s.b,customerId,'Otra Persona']);
 const one=await s.send('Me puedes agendar?'),two=await s.send('Quiero sacar turno',otherSubject);const before=await count(s);assert.equal(before,0);
 await Promise.all([s.app.submit(s.b,s.subject,randomUUID(),{kind:'ACTION',value:text(s.choices(one)[0]!['id'])}),s.app.submit(s.b,otherSubject,randomUUID(),{kind:'ACTION',value:text(s.choices(two)[0]!['id'])})]);
 const worker=new InteractiveBooking(s.scopes);t.after(()=>worker.stop());await Promise.all([s.app.tick(),worker.tick()]);await s.tick();const appointments=await s.f.rows('appointment'),events=await s.f.rows('local_calendar');assert.ok(appointments.length>=1&&appointments.length<=2);assert.equal(events.length,appointments.filter(a=>a['state']==='ACTIVE').length);
 for(let i=0;i<events.length;i++)for(let j=i+1;j<events.length;j++)if(events[i]!['resource_id']===events[j]!['resource_id'])assert.ok(Date.parse(text(events[i]!['end_at']))+Number(events[i]!['buffer_minutes'])*60000<=Date.parse(text(events[j]!['start_at']))||Date.parse(text(events[j]!['end_at']))+Number(events[j]!['buffer_minutes'])*60000<=Date.parse(text(events[i]!['start_at'])));
});

test('G1 N1 permission acknowledgement and withdrawal reopen natural intent after idle replies',async t=>{
 const s=await rc1Setup(t);
 for(const scope of s.scopes)scope.operator=s.f.role('operator');
 for(const value of ['da mi permiso','no quiero recordatorios']){
  await s.send('menu');
  const acknowledgement=await s.send(value);
  assert.equal(s.last(acknowledgement)['outcome'],'MANAGE');
  assert.equal(s.choices(acknowledgement).length,0);
  const next=await s.send('Quiero sacar turno');
  assert.equal(s.last(next)['outcome'],'OFFER');
  assert.equal(await count(s),0);
 }
 const acknowledgement=await s.send('da mi permiso');
 assert.equal(s.choices(acknowledgement).length,0);
 const blocked=await s.send('Quiero sacar turno');
 assert.notEqual(s.last(blocked)['outcome'],'OFFER');
 assert.equal(await count(s),0);
});

test('G1 N1 expiry acknowledgement reopens intent without another operation',async t=>{
 const s=await rc1Setup(t);
 for(const scope of s.scopes)scope.operator=s.f.role('operator');
 const reminders=s.app.ownerReminders(s.b)!;
 await reminders.configure(randomUUID(),{action:'ENABLE',enabled:true});
 await reminders.grant(randomUUID(),s.subject,'SYNTHETIC_OWNER_EVIDENCE','Permiso sintético explícito para este negocio.');
 await book(s,10);
 const request=((await reminders.activity())['jobs'] as ObjectValue[]).find(j=>j['kind']==='confirmation')!;
 s.f.clock.instant=Date.parse(text(request['dueAt']));
 await s.tick();
 const before=await s.app.snapshot(s.b,s.subject);
 const reminder=(before['replies'] as ObjectValue[]).map(r=>object(r['payload'])).find(r=>r['jobId']===request['id'])!;
 const choice=(reminder['choices'] as ObjectValue[])[0]!;
 s.f.clock.instant=Date.parse(text(request['dueAt']))+25*60*60*1000;
 const expired=await s.send(text(choice['id']),s.subject,'ACTION');
 assert.match(text(s.last(expired)['text']),/ya no está vigente/);
 assert.equal(s.choices(expired).length,0);
 const next=await s.send('Quiero sacar turno');
 assert.equal(s.last(next)['outcome'],'OFFER');
 assert.equal(await count(s),1);
});
