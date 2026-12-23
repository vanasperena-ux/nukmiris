import {DateTime} from 'luxon';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID,randomBytes} from 'node:crypto';
import pg from 'pg';
import {localFixture,httpClient} from './test-fixture.mjs';
import {stopWorker,start} from './runtime.mjs';
import {freeLoopbackPort} from './command-lock.mjs';
import {connection} from './fixture.mjs';
import {upgradeOwner,manageOwner} from './owner-admin.mjs';
import {authPassword,digest} from './owner-security.mjs';
import {inventory} from './owner-listener.mjs';
import {simulate} from './synthetic-identity.mjs';

const a='synthetic-a',b='synthetic-b',password=randomUUID();
const alice='owner-a@example.test',bob='owner-b@example.test',staff='staff@example.test';

function client(origin,initial={}){
  const cookies=new Map(initial.cookies);
  let csrf=initial.csrf;
  const snapshot=()=>({cookies:new Map(cookies),csrf});
  const ticket=()=>digest([...cookies].find(([key])=>key.startsWith('nm_app_'))[1]);
  async function call(path,body,status=200,extra={}){
    const headers={'Content-Type':'application/json',Origin:origin,
      Cookie:[...cookies].map(([k,v])=>k+'='+v).join('; '),...(csrf?{'x-app-csrf':csrf}:{}),...extra};
    const res=await fetch(origin+'/app/'+path,{method:body?'POST':'GET',headers,body:body?JSON.stringify(body):undefined});
    assert.equal(res.status,status,path+' expected '+status+' got '+res.status);
    assert.equal(res.headers.get('cache-control'),'no-store');
    assert.equal(res.headers.get('referrer-policy'),'no-referrer');
    const value=await res.json();
    if(status>=400)assert.deepEqual(value,{});
    for(const line of res.headers.getSetCookie()){
      const [k,v]=line.split(';')[0].split('=');
      if(v)cookies.set(k,v);else cookies.delete(k);
    }
    if(value.csrf)csrf=value.csrf;
    return value;
  }
  return {call,snapshot,ticket,clone:()=>client(origin,snapshot())};
}

async function setup(t,book=false){
  let db,auth;
  t.after(async()=>{await db?.end();await auth?.end();});
  const {s,running}=await localFixture(t);
  if(book){
    const h=await httpClient(s,running);
    await h.send({kind:'TEXT',value:'cita'});
    const offer=await h.until(v=>v.replies.at(-1)?.payload.outcome==='OFFER');
    await h.send({kind:'ACTION',value:offer.replies.at(-1).payload.choices[0].id});
    await h.until(v=>v.replies.at(-1)?.payload.outcome==='CONFIRMED');
  }
  const port=await freeLoopbackPort();
  await upgradeOwner(s,s.id,port);
  await manageOwner(s,'owner-add',a,alice,password);
  await manageOwner(s,'owner-add',b,bob,password);
  const fixture=await start(s,0);
  const origin='http://localhost:'+port;
  db=new pg.Client(connection(s));
  auth=new pg.Client({...connection(s),user:'wp1_auth',password:authPassword(s)});
  await db.connect();await auth.connect();
  const login=async(email,pass=password)=>{
    const c=client(origin);await c.call('login',{email,password:pass});return c;
  };
  return {s,db,auth,origin,login,fixture};
}

const team=async(c,id)=>(await c.call('team')).team.find(e=>e.employee===id);
const change=(c,employee,action,reference=null,status=200)=>c.call('team',{employee,action,reference},status);
const invite=async(c,id)=>(await change(c,id,'invite')).link.split('#join=')[1];
async function bind(owner,employee,user){
  const token=await invite(owner,employee);
  await user.call('join',{token});
  const pending=await team(owner,employee);
  assert.equal(pending.status,'PENDING');
  await change(owner,employee,'approve',pending.request);
  return (await team(owner,employee)).binding;
}

test('B-1 scoped invite, pending and employee isolation, rotation, revocation and suspension',{timeout:180000},async t=>{
  const {s,db,auth,origin,login,fixture}=await setup(t,true);
  const A=await login(alice),B=await login(bob);
  const employee=(await db.query('SELECT resource_id FROM core.appointment WHERE business_id=$1',[a])).rows[0].resource_id;
  const other=s.seed.ids[b].resource;
  await client(origin).call('register',{email:staff,password});
  const U=await login(staff);
  const unbound=await U.call('me');
  assert.equal(unbound.role,'UNBOUND');
  assert.ok(!unbound.businessId&&!unbound.title);
  await t.test('no tenant route or SQL authority before approval',async()=>{
    for(const route of [...inventory.owner,...inventory.employee,...inventory.bound]){
      const [method,path]=route.split(' ');
      await U.call(path.slice(5),method==='POST'?{}:null,403);
    }
    for(const name of ['assigned','team'])await assert.rejects(auth.query('SELECT auth.'+name+'($1)',[U.ticket()]));
    for(const table of ['core.staff_event','core.staff_invite','auth.challenge','auth.credential'])
      await assert.rejects(auth.query('SELECT * FROM '+table),/permission denied/);
    await assert.rejects(auth.query('SELECT auth.new_session(gen_random_uuid(),$1)',[randomBytes(32)]),/permission denied/);
    await change(B,employee,'invite',null,400);
    await U.call('join',{membership:(await A.call('me')).membership},400);
  });
  async function checkInventory(){
    const f=await httpClient(s,fixture);
    for(const path of ['/fixture/mailbox','/fixture/google','/fixture/google/decide','/test-google','/test-mailbox',
      '/app/%6dailbox','/app/google/decide','/app/test-mailbox','/app/test-google']){
      for(const base of [origin,f.origin])for(const method of ['GET','POST']){
        for(const who of [null,U,A,false]){
          const cookie=who===false?'':who?[...who.snapshot().cookies].map(([k,v])=>k+'='+v).join('; '):f.cookie;
          const r=await fetch(base+path,{method,headers:{origin:base,cookie,...(who===null?{'x-local-session':f.session.token}:{}),'Content-Type':'application/json'},redirect:'manual'});
          assert.ok([401,403,404].includes(r.status),path+' '+r.status);
          assert.equal(r.headers.has('location'),false);
        }
      }
    }
  }
  await t.test('B-3 no operator routes for anonymous, unbound, owner or fixture callers',checkInventory);
  await t.test('no-store and no-referrer on shell, assets, errors and invalid link targets',async()=>{
    for(const route of [...inventory.public.filter(r=>r.startsWith('GET ')).map(r=>r.slice(4)),
        '/?join=invalid','/app/reset/invalid','/not-a-route']){
      const response=await fetch(origin+route);
      assert.equal(response.status,inventory.public.includes('GET '+route)?200:404);
      assert.equal(response.headers.get('cache-control'),'no-store');
      assert.equal(response.headers.get('referrer-policy'),'no-referrer');
    }
  });
  await t.test('expiry, cancellation, denial, reassignment guard and single redemption',async()=>{
    const expired=await invite(A,employee);
    await db.query("UPDATE core.staff_invite SET expires=now() WHERE status='INVITED'");
    await U.call('join',{token:expired},400);
    const canceled=await invite(A,employee);
    await change(A,employee,'cancel',(await team(A,employee)).request);
    await U.call('join',{token:canceled},400);
    const token=await invite(A,employee);
    await U.call('join',{token});
    await U.call('join',{token},400);
    const {request,identity}=await team(A,employee);
    assert.equal(identity,staff);
    await change(B,other,'approve',request,400);
    await change(A,employee,'deny',request);
    assert.ok((await U.call('request-status')).requests.includes('DENIED'));
    await change(A,employee,'approve',request,400);
  });
  const first=await bind(A,employee,U);
  assert.equal((await U.call('me')).role,'UNBOUND');
  const second=await bind(B,other,U);
  const stale=U.clone();
  await U.call('join',{membership:first});
  await stale.call('me',null,401);
  await t.test('B-3 employee cannot access synthetic operator endpoints',checkInventory);
  await U.call('assigned',null,403,{'x-app-csrf':stale.snapshot().csrf});
  const rows=(await U.call('assigned')).appointments;
  assert.equal(rows.length,1);
  assert.deepEqual((await U.call('assigned',{page:1})).appointments,[]);
  await U.call('assigned',{page:-1},400);
  assert.equal(rows[0].customer,'Ana Ejemplo');
  assert.deepEqual(Object.keys(rows[0]).sort(),['customer','endAt','id','service','startAt','status','whatsapp']);
  for(const route of inventory.owner){
    const [method,path]=route.split(' ');
    await U.call(path.slice(5),method==='POST'?{}:null,403);
  }
  await t.test('two memberships, one winning selection, no tenant crossover, N-3 expiry',async()=>{
    const c=await login(staff);
    assert.equal((await c.call('me')).role,'UNBOUND');
    const prior=c.ticket();
    const original=(await db.query("UPDATE auth.session SET issued_at=now()-interval '29 days' WHERE digest=$1 RETURNING issued_at",[prior])).rows[0].issued_at;
    const race=await Promise.all([first,second].map(membership=>{
      const {cookies,csrf}=c.snapshot();
      return fetch(origin+'/app/join',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json',
        Cookie:[...cookies].map(([k,v])=>k+'='+v).join('; '),'x-app-csrf':csrf},body:JSON.stringify({membership})});
    }));
    assert.deepEqual(race.map(r=>r.status).sort(),[200,401]);
    const age=Number(/Max-Age=(\d+)/.exec(race.find(r=>r.ok).headers.get('set-cookie'))[1]);
    assert.ok(age>0&&age<=86400);
    const newTicket=race.find(r=>r.ok).headers.get('set-cookie').split(';')[0].split('=')[1];
    assert.deepEqual((await db.query('SELECT issued_at FROM auth.session WHERE digest=$1',[digest(newTicket)])).rows[0].issued_at,original);
    const old=U.clone();
    const before=(await db.query("UPDATE auth.session SET issued_at=$2 WHERE digest=$1 RETURNING issued_at",[U.ticket(),original])).rows[0].issued_at;
    await U.call('join',{membership:second});
    assert.equal((await U.call('me')).businessId,b);
    assert.equal((await U.call('assigned')).appointments.length,0);
    await old.call('me',null,401);
    assert.deepEqual((await db.query('SELECT issued_at FROM auth.session WHERE digest=$1',[U.ticket()])).rows[0].issued_at,before);
    assert.equal((await auth.query('SELECT * FROM auth.resolve($1)',[U.ticket()])).rowCount,1);
    await db.query("UPDATE auth.session SET issued_at=now()-interval '30 days' WHERE digest=$1",[U.ticket()]);
    await U.call('join',{membership:first},401);
    const idle=await login(staff);
    await db.query("UPDATE auth.session SET last_seen=now()-interval '14 days' WHERE digest=$1",[idle.ticket()]);
    await idle.call('me',null,401);
  });
  await t.test('same account is owner in A, employee in B and never inherits owner powers in B',async()=>{
    const card=(await B.call('team')).team.find(e=>e.employee!==other).employee;
    const employeeBinding=await bind(B,card,A);
    const mixed=await login(alice);
    const {choices,role}=await mixed.call('me');
    assert.equal(role,'UNBOUND');
    assert.equal(choices.length,2);
    await mixed.call('join',{membership:employeeBinding});
    assert.equal((await mixed.call('me')).role,'EMPLOYEE');
    await mixed.call('catalog',null,403);
    await mixed.call('team',null,403);
    await mixed.call('join',{membership:(await A.call('me')).membership});
    assert.equal((await mixed.call('catalog')).businessId,a);
    await change(B,card,'revoke',employeeBinding);
    assert.equal((await mixed.call('me')).businessId,a);
  });
  await t.test('revoking A leaves B intact, deactivation requires new approval',async()=>{
    const X=await login(staff),Y=await login(staff);
    await X.call('join',{membership:first});
    await Y.call('join',{membership:second});
    await change(A,employee,'revoke',first);
    await X.call('assigned',null,401);
    const replacement='next@example.test';
    await client(origin).call('register',{email:replacement,password});
    const N=await login(replacement);
    await N.call('join',{token:await invite(A,employee)});
    const old=(await team(A,employee)).request;
    await change(A,employee,'approve',old,400);
    await N.call('assigned',null,403);
    await change(A,employee,'deny',old);
    const newCard=(await A.call('team')).team.find(c=>c.employee!==employee).employee;
    await N.call('join',{membership:await bind(A,newCard,N)});
    assert.deepEqual((await N.call('assigned')).appointments,[]);
    assert.equal((await db.query('SELECT resource_id FROM core.appointment')).rows[0].resource_id,employee);
    await X.call('join',{membership:second},401);
    assert.equal((await Y.call('me')).businessId,b);
    const c=await httpClient(s,fixture);
    async function op(path,body,grant){
      const r=await fetch(c.origin+'/api/owner/'+path,{method:body?'POST':'GET',headers:{Cookie:c.cookie,
        Origin:c.origin,'Content-Type':'application/json',...(grant?{'x-owner-session':grant.token}:{})},
        body:body?JSON.stringify(body):undefined});
      assert.equal(r.status,200);return r.json();
    }
    const grant=await op('session',{businessId:b});
    const cat=await op('catalog',null,grant);
    const payload={requestId:randomUUID(),expected:cat.revision,kind:'employee',
      value:{...cat.employees.find(e=>e.id===other),active:false}};
    const saved=await op('save',payload,grant);
    assert.equal(saved.revision,cat.revision+1);
    assert.deepEqual(await op('save',payload,grant),saved);
    assert.equal((await op('catalog',null,grant)).employees.find(e=>e.id===other).active,false);
    await Y.call('me',null,401);
    await db.query('UPDATE core.employee SET active=true WHERE id=$1 AND business_id=$2',[other,b]);
    assert.equal((await login(staff).then(c=>c.call('me'))).role,'UNBOUND');
    assert.equal((await db.query('SELECT count(*)::int n FROM core.appointment')).rows[0].n,1);
    assert.ok((await db.query("SELECT FROM core.staff_event WHERE action='SUSPENDED'")).rowCount);
  });
});

test('B-2 recovery, N-1 synthetic identity and linking boundaries',{timeout:180000},async t=>{
  const {s,db,auth,origin,login}=await setup(t);
  const operator=(command,options)=>simulate(s,command,{'--confirm':s.id,...options});
  const mailbox=async email=>(await operator('test-mailbox',{'--email':email})).link?.split('#reset=')[1];
  const approve=(id,sub)=>operator('test-google',{'--request':id,'--subject':sub});
  await t.test('login role cannot write authorization proofs, choose reset tokens or use subject alone',async()=>{
    await assert.rejects(auth.query("SELECT auth.request_reset($1)",[alice]),/permission denied/);
    await assert.rejects(auth.query('SELECT auth.mailbox_token(gen_random_uuid())'),/permission denied/);
    await assert.rejects(auth.query('SELECT auth.stage_google(gen_random_uuid(),$1,$2,$3)',[randomBytes(32),'demo',randomBytes(32)]),/permission denied/);
    await assert.rejects(auth.query('SELECT auth.finish_google(gen_random_uuid(),$1,$2,NULL,NULL,$3)',[randomBytes(32),randomBytes(32),randomBytes(32)]));
    assert.equal((await db.query('SELECT FROM auth.session')).rowCount,0);
    await assert.rejects(simulate(s,'test-mailbox',{'--confirm':'foreign','--email':alice}));
  });
  await t.test('link requires both proofs, signed state, browser cookie and one-time consumption',async()=>{
    const owner=await login(alice);
    const challenge=await owner.call('link-start',{});
    await approve(challenge.id,'local-owner');
    const link={id:challenge.id,email:alice,password};
    await owner.call('link-finish',{...link,password:randomUUID()},400);
    await owner.call('link-finish',link,400);
    const {id}=await owner.call('link-start',{});
    await approve(id,'local-owner');
    const sibling=await login(alice);
    await sibling.call('link-finish',{...link,id},400);
    await owner.call('link-finish',{...link,id});
    await sibling.call('me',null,401);
    const google=client(origin),other=client(origin);
    const state=await google.call('google-start',{});
    await google.call('google-finish',state,400);
    await approve(state.id,'local-owner');
    await other.call('google-start',{});
    await other.call('google-finish',state,400);
    const replay=google.clone();
    await google.call('google-finish',state);
    assert.equal((await google.call('me')).businessId,a);
    await replay.call('google-finish',state,400);
    const foreign=await login(bob);
    const collision=await foreign.call('link-start',{});
    await approve(collision.id,'local-owner');
    await foreign.call('link-finish',{...collision,email:bob,password},400);
    await google.call('unlink',{email:alice,password});
    await google.call('me',null,401);
    const independent=client(origin);
    const newId=await independent.call('google-start',{});
    await approve(newId.id,'local-owner');
    await independent.call('google-finish',newId);
    assert.equal((await independent.call('me')).role,'UNBOUND');
    await independent.call('unlink',{email:alice,password},403);
    const manager=await login(alice);
    const card=(await manager.call('team')).team[0].employee;
    await independent.call('join',{membership:await bind(manager,card,independent)});
    await assert.rejects(auth.query('SELECT auth.unlink_google($1,$2)',[independent.ticket(),'invalid']),/reauth_required/);
    assert.equal((await independent.call('me')).role,'EMPLOYEE');
  });
  await t.test('reject altered signed assertions, wrong audience, nonce, expiry and cross-purpose',async()=>{
    for(const field of ['aud','iss','nonce','sub','exp','purpose','signature']){
      const c=client(origin);
      const challenge=await c.call('google-start',{});
      await approve(challenge.id,'new-staff');
      await db.query("UPDATE auth.challenge SET assertion=assertion||jsonb_build_object($2::text,'wrong'::text) WHERE id=$1",[challenge.id,field]);
      await c.call('google-finish',challenge,400);
    }
    assert.equal((await db.query("SELECT FROM auth.identity WHERE subject='new-staff'")).rowCount,0);
  });
  await t.test('uniform response, expired links, browser challenge, invalidation and recovery',async()=>{
    const c=client(origin),old=await login(alice),other=await login(bob);
    const unknown=await c.call('recover',{email:'absent@example.test'});
    assert.deepEqual(await c.call('recover',{email:alice}),unknown);
    assert.equal(await mailbox('absent@example.test'),undefined);
    const expired=await mailbox(alice);
    assert.ok(expired);
    const {challenge}=await c.call('reset-start',{});
    const next=randomUUID();
    await db.query("UPDATE auth.challenge SET expires=now() WHERE purpose='reset'");
    await c.call('reset',{challenge,token:expired,password:next},400);
    await c.call('recover',{email:alice});
    const canceled=await mailbox(alice);
    await operator('test-cancel-reset',{'--email':alice});
    await c.call('reset',{challenge,token:canceled,password:next},400);
    await c.call('recover',{email:alice});
    const token=await mailbox(alice);
    const reset={challenge,token,password:next};
    await client(origin).call('reset',reset,403);
    await c.call('reset',reset,403,{Origin:'https://example.invalid'});
    await old.call('join',{token},400);
    const replay=c.clone();
    const replies=await Promise.all([0,1].map(()=>{
      const {cookies}=c.snapshot();
      return fetch(origin+'/app/reset',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json',
        Cookie:[...cookies].map(([k,v])=>k+'='+v).join('; ')},body:JSON.stringify(reset)});
    }));
    assert.equal(replies.filter(r=>r.status===200).length,1);
    assert.ok([400,429].includes(replies.find(r=>!r.ok).status));
    await replay.call('reset',reset,400);
    await old.call('me',null,401);
    await c.call('login',{email:alice,password},401);
    assert.equal((await other.call('me')).businessId,b);
    assert.equal((await login(alice,next).then(user=>user.call('me'))).businessId,a);
    assert.equal(await mailbox(alice),undefined);
  });
});

test('Mi negocio scopes edits, preserves booked terms and resumes setup after worker restart',{timeout:120000},async t=>{
  const {s,login,db,auth}=await setup(t,true);
  const A=await login(alice),B=await login(bob);
  const before=await B.call('business'),p=await A.call('business');
  assert.equal(p.step,1);assert.equal(p.currency,'MXN');assert.equal(p.blocked,true);
  const terms=async()=>(await db.query('SELECT * FROM core.appointment_service')).rows;
  const snapshots=await terms();
  assert.ok(snapshots.length);
  await assert.rejects(auth.query('SELECT * FROM core.business_profile'),/permission denied/);
  const {services,blocked,...save}=p;
  save.details={name:'Salón A',category:'Uñas',phone:'5512345678',whatsapp:'5598765432',address:'Calle de prueba',
    email:'salon@example.test',website:'https://example.test',logo:'https://example.test/n.png',map:'https://maps.google.com/'};
  save.step=2;
  for(const patch of [{businessId:b},{currency:'USD'},{timeZone:'UTC'},{step:3},
    {details:{name:'Test',map:'javascript:void(0)'}},{hours:{1:[{start:'10:00',end:'09:00'}]}}])
    await A.call('business',{...save,...patch},400);
  const saved=await A.call('business',save);
  await A.call('business',save,409);
  assert.deepEqual(await B.call('business'),before);
  const {services:other,blocked:locked,...zone}=before;
  await B.call('business',{...zone,timeZone:'UTC',step:2});
  await stopWorker(s);await start(s,0);
  assert.equal((await B.call('me')).timeZone,'UTC');
  assert.deepEqual(await A.call('business'),saved);
  const complete=await A.call('business',{...save,version:saved.version,step:3});
  assert.equal(complete.step,3);
  assert.deepEqual(await terms(),snapshots);
});

test('staff competing approvals, revoke versus bind and card suspension',{timeout:120000},async t=>{
  const {db,login,origin}=await setup(t);
  const A=await login(alice),A2=await login(alice);
  await client(origin).call('register',{email:staff,password});
  const U=await login(staff);
  const cards=(await A.call('team')).team;
  const intents=[];
  for(const {employee} of cards){
    await U.call('join',{token:await invite(A,employee)});
    intents.push((await team(A,employee)).request);
  }
  const race=await Promise.allSettled(cards.map(({employee},i)=>change(i?A:A2,employee,'approve',intents[i])));
  assert.equal(race.filter(x=>x.status==='fulfilled').length,1);
  const linked=(await A.call('team')).team.find(e=>e.binding);
  const remaining=cards.find(c=>c.employee!==linked.employee);
  const [binding,revoke]=await Promise.allSettled([U.call('join',{membership:linked.binding}),change(A,linked.employee,'revoke',linked.binding)]);
  assert.equal(revoke.status,'fulfilled');
  assert.equal((await db.query('SELECT FROM auth.session WHERE membership_id=$1',[linked.binding])).rowCount,0);
  if(binding.status==='fulfilled')await U.call('me',null,401);
  const V=await login(staff),card=remaining.employee;
  await V.call('join',{token:await invite(A,card)});
  const {request}=await team(A,card);
  const [,disable]=await Promise.allSettled([change(A,card,'approve',request),
    db.query('UPDATE core.employee SET active=false WHERE business_id=$1 AND id=$2',[a,card])]);
  assert.equal(disable.status,'fulfilled');
  assert.equal((await db.query('SELECT FROM core.membership WHERE business_id=$1 AND employee_id=$2',[a,card])).rowCount,0);
});

test('β2-01 Mis citas splits ongoing and future work from paginated history and rechecks access',{timeout:120000},async t=>{
  const {db,origin,login,auth}=await setup(t,true);
  const A=await login(alice);
  const {resource_id:card,end_at:end}= (await db.query('SELECT * FROM core.appointment WHERE business_id=$1',[a])).rows[0];
  const other=(await A.call('team')).team.find(e=>e.employee!==card).employee;
  await client(origin).call('register',{email:staff,password});
  const U=await login(staff);
  const binding=await bind(A,card,U);
  await U.call('join',{membership:binding});
  // Freeze the synthetic clock beyond the original booking. Equal starts straddle a page boundary.
  const at=new Date(Date.parse(end)+86400000);
  await db.query('INSERT INTO core.rm1_clock VALUES(true,$1) ON CONFLICT(singleton) DO UPDATE SET at_time=excluded.at_time',[at]);
  const add=async(employee,minutes)=>{
    const {rows}=await db.query(`INSERT INTO core.appointment
      (business_id,id,calendar_id,customer_id,resource_id,event_id,origin,state,start_at,end_at,buffer_minutes)
      SELECT business_id,gen_random_uuid(),calendar_id,customer_id,$2,gen_random_uuid()::text,origin,'ACTIVE',
       $3::timestamptz+n*interval '1 minute',$3::timestamptz+(n+10)*interval '1 minute',0
      FROM (SELECT * FROM core.appointment WHERE business_id=$1 LIMIT 1) src,unnest($4::int[]) n
      RETURNING id,start_at,end_at`,[a,employee,at,minutes]);
    return rows;
  };
  await add(other,[-35,15]);
  await add(card,[...Array.from({length:30},(_,i)=>-20-20*Math.floor(i/2)),-10,-5,30,20,20]);
  const expected=(await db.query('SELECT * FROM core.appointment WHERE business_id=$1 AND resource_id=$2 ORDER BY start_at,id',[a,card])).rows;
  const ids=rows=>rows.map(r=>r.id);
  const future=ids(expected.filter(r=>Date.parse(r.end_at)>=at)),past=ids(expected.filter(r=>Date.parse(r.end_at)<at).reverse());
  assert.equal(future.length,5);assert.equal(past.length,31);
  const read=async body=>ids((await U.call('assigned',body)).appointments);
  for(const query of [null,{page:0},{page:0,history:false}])assert.deepEqual(await read(query),future);
  assert.deepEqual(await read({page:1}),[]);
  const first=await read({page:0,history:true}),second=await read({page:1,history:true});
  assert.equal(first.length,25);assert.deepEqual([...first,...second],past);
  assert.equal(new Set([...first,...second,...future]).size,36);
  assert.deepEqual(await read({page:2,history:true}),[]);
  await U.call('assigned',{page:0,history:'true'},400);
  await U.call('assigned',{page:0,history:true,employee:other},400);
  await assert.rejects(auth.query('SELECT auth.staff_page($1,0,true)',[A.ticket()]),/staff_required/);
  await change(A,card,'revoke',binding);
  await U.call('assigned',{page:1,history:true},401);
});

test('β2-02 rename reaches a new greeting, confirmation and synthetic reminder without restart',{timeout:120000},async t=>{
  const {s,login,fixture}=await setup(t);
  const A=await login(alice),B=await login(bob);
  const c=await httpClient(s,fixture);
  const grant=await c.call('/api/owner/session',{businessId:a});
  async function action(action,value){
    const r=await fetch(c.origin+'/api/owner/reminders',{method:'POST',headers:{Cookie:c.cookie,
      'x-owner-session':grant.token,Origin:c.origin,'Content-Type':'application/json'},
      body:JSON.stringify({requestId:randomUUID(),action,value})});
    assert.equal(r.status,200);
  }
  const name='Salón Renombrado',other=(await B.call('me')).title;
  const {services,blocked,...save}=await A.call('business');
  const original=save.details.name;
  await A.call('business',{...save,details:{name},step:2});
  assert.equal((await B.call('me')).title,other);
  const verify=payload=>{
    assert.ok(payload.text.includes(name),payload.outcome);
    assert.ok(!payload.text.includes(original));
  };
  await c.send({kind:'TEXT',value:'menu'});
  verify((await c.until(v=>v.replies.at(-1)?.payload.outcome==='MENU')).replies.at(-1).payload);
  await action('ENABLE',{enabled:true});
  await action('PERMISSION',{subject:c.session.subject,wording:'Evidencia sintética explícita, negocio y cliente de esta prueba.',affirmed:true});
  await c.send({kind:'TEXT',value:'cita'});
  await c.until(v=>v.replies.at(-1)?.payload.outcome==='OFFER');
  let day=DateTime.fromISO((await c.state()).serverNow).setZone(save.timeZone).plus({days:10}).setLocale('es');
  if(day.weekday===7)day=day.plus({days:1});
  await c.send({kind:'TEXT',value:day.toFormat('d LLL yyyy')});
  const offer=await c.until(v=>v.replies.at(-1)?.payload.choices?.[0]?.title.includes(day.toFormat('d LLL')));
  await c.send({kind:'ACTION',value:offer.replies.at(-1).payload.choices[0].id});
  verify((await c.until(v=>v.replies.at(-1)?.payload.outcome==='CONFIRMED')).replies.at(-1).payload);
  const {jobs}=await (await fetch(c.origin+'/api/owner/reminders',{headers:{Cookie:c.cookie,
    'x-owner-session':grant.token}})).json();
  const job=jobs.find(j=>j.kind==='seven_day');
  await action('ADVANCE',{at:job.dueAt});
  verify((await c.until(v=>v.replies.some(r=>r.payload.jobId===job.id))).replies.find(r=>r.payload.jobId===job.id).payload);
});

test('β2 timezone validation and queued zone edit versus customer booking',{timeout:120000},async t=>{
  const {s,db,login,fixture}=await setup(t);
  const A=await login(alice),c=await httpClient(s,fixture);
  const {services,blocked,...save}=await A.call('business');
  const zones=new Set((await db.query('SELECT name FROM pg_timezone_names')).rows.map(r=>r.name));
  const icu=z=>{try{new Intl.DateTimeFormat('es',{timeZone:z});return true;}catch{return false;}};
  const dbOnly=[...zones].find(z=>z.includes('/')&&!icu(z))??'Factory';
  const icuOnly=['SystemV/EST5','US/Pacific-New','Canada/East-Saskatchewan','america/mexico_city']
    .find(z=>icu(z)&&!zones.has(z));
  assert.ok(zones.has(dbOnly)&&!icu(dbOnly)&&icuOnly);
  t.diagnostic('DB only '+dbOnly+', ICU only '+icuOnly);
  for(const timeZone of [dbOnly,icuOnly])await A.call('business',{...save,timeZone},400);
  assert.equal((await A.call('business')).version,save.version);
  await c.send({kind:'TEXT',value:'cita'});
  const offer=await c.until(v=>v.replies.at(-1)?.payload.outcome==='OFFER');
  const rev=async()=>Number((await db.query('SELECT revision FROM core.catalog_head WHERE business_id=$1',[a])).rows[0].revision);
  const before=await rev();
  // Force both real requests to queue behind an independent catalog lock, zone edit first.
  await db.query('BEGIN');
  await db.query('SELECT FROM core.catalog_head WHERE business_id=$1 FOR UPDATE',[a]);
  const editing=A.call('business',{...save,timeZone:'UTC'});
  const waiting=async count=>{
    for(let i=0;i<120;i++){
      const {rowCount}=await db.query(`SELECT pid FROM pg_locks WHERE relation='core.catalog_head'::regclass
        AND pid<>pg_backend_pid() AND cardinality(pg_blocking_pids(pid))>0 GROUP BY pid`);
      if(rowCount>=count)return;
      await new Promise(resolve=>setTimeout(resolve,10));
    }
    assert.fail('catalog waiters expected: '+count);
  };
  try{
    await waiting(1);
    await c.send({kind:'ACTION',value:offer.replies.at(-1).payload.choices[0].id});
    await waiting(2);
  }finally{
    await db.query('ROLLBACK');
    assert.equal((await editing).timeZone,'UTC');
  }
  assert.equal(await rev(),before+1);
  const refreshed=await c.until(v=>v.replies.length>offer.replies.length);
  assert.equal(refreshed.replies.at(-1).payload.outcome,'OFFER');
  assert.equal((await db.query('SELECT FROM core.appointment WHERE business_id=$1',[a])).rowCount,0);
  await c.send({kind:'ACTION',value:refreshed.replies.at(-1).payload.choices[0].id});
  await c.until(v=>v.replies.at(-1)?.payload.outcome==='CONFIRMED');
  await A.call('business',{...save,version:save.version+1},400);
  assert.equal((await A.call('business')).timeZone,'UTC');
});
