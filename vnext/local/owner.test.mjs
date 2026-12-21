import assert from 'node:assert/strict';
import {test} from 'node:test';
import {randomUUID} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import pg from 'pg';
import {localFixture,httpClient} from './test-fixture.mjs';
import {start,stopWorker,backup} from './runtime.mjs';
import {connection,destroy,readState} from './fixture.mjs';
import {freeLoopbackPort} from './command-lock.mjs';
import {restoreInteractive} from './coherent-backup.mjs';
import {upgradeOwner,manageOwner,checkLedger} from './owner-admin.mjs';
import {authPassword} from './owner-security.mjs';
import {inventory} from './owner-listener.mjs';

const a='synthetic-a',b='synthetic-b';
const email=business=>business+'@example.test';
const fixturePaths=['/','/app.js','/app.css','/owner','/owner.js','/owner.css','/views.js',
  '/api/auth','/api/businesses','/api/session','/api/appointment','/api/capacity','/api/fault','/api/message',
  '/api/state','/api/owner/appointments','/api/owner/catalog','/api/owner/session','/api/owner/save',
  '/api/owner/reminders','/health','/stop','/crash'];

test('both listener inventories are explicit, with separate authority',async()=>{
  const code=await readFile(new URL('./booking-worker.mjs',import.meta.url),'utf8');
  const paths=new Set([...code.matchAll(/'(\/[^']*)'/g)].map(m=>m[1]).filter(x=>x!=='/api/owner/'));
  assert.deepEqual(paths,new Set(fixturePaths));
  assert.deepEqual(inventory.owner,['GET /app/me','POST /app/logout','GET /app/catalog','POST /app/save',
    'GET /app/appointments','GET /app/consent','POST /app/consent']);
  assert.deepEqual(inventory.public,['GET /','GET /app.js','GET /es.js','GET /style.css','GET /views.js',
    'GET /base.css','GET /manifest.webmanifest','GET /icon.svg','GET /192.png','GET /512.png','POST /app/login']);
});

async function snapshot(db){
  const result={};
  for(const table of ['appointment','service','employee','qualification','appointment_service','protection','rc1_history',
    'local_calendar','permission_head','permission_event','rm1_schedule','rm1_job','attempt','mutation_guard','seal']){
    result[table]=(await db.query('SELECT to_jsonb(t) v FROM core.'+table+' t ORDER BY to_jsonb(t)::text')).rows;
  }
  return result;
}

test('accepted R0 to owner alpha, isolation, rotation, consent, restart and inert restore',{timeout:240000},async t=>{
  const {s,running,parent}=await localFixture(t);
  const fixture=await httpClient(s,running);
  const old=await fixture.call('/api/owner/session',{businessId:a});
  const oldHeaders={cookie:fixture.cookie,'x-owner-session':old.token};
  const control=async(action,value)=>fetch(fixture.origin+'/api/owner/reminders',{method:'POST',
    headers:{...oldHeaders,origin:fixture.origin,'Content-Type':'application/json'},
    body:JSON.stringify({requestId:randomUUID(),action,value})});
  assert.equal((await control('ENABLE',{enabled:true})).status,200);
  const last=v=>v.replies.at(-1)?.payload;
  async function send(kind,value){
    const input=await fixture.send({kind,value});
    return fixture.until(v=>v.inputs.some(i=>i.id===input.inputId&&i.state==='DONE')&&
      v.replies.some(r=>r.sequence===v.inputs.find(i=>i.id===input.inputId)?.sequence));
  }
  const initial=await send('TEXT','cita');
  await send('ACTION',last(initial).choices[0].id);
  await fixture.until(v=>last(v)?.outcome==='CONFIRMED');
  const offers=async client=>{
    const {inputId}=await client.send({kind:'TEXT',value:'cita'});
    const result=await client.until(v=>v.inputs.some(i=>i.id===inputId&&i.state==='DONE')&&last(v)?.outcome==='OFFER');
    return last(result).choices.map(x=>x.title);
  };
  const beforeOffers=await offers(fixture);
  await stopWorker(s);
  const db=new pg.Client(connection(s));await db.connect();
  try{
    const before=await snapshot(db);
    assert.ok(before.appointment.length&&before.rm1_job.length);
    const port=await freeLoopbackPort();
    await db.query('CREATE TABLE core.unexpected(x int)');
    await assert.rejects(upgradeOwner(s,s.id,port),/unrecognized_R0/);
    await db.query('DROP TABLE core.unexpected');
    // Force DDL failure after migration starts. Neither ledger nor roles may be left behind.
    await db.query('CREATE ROLE wp1_auth NOLOGIN');
    await assert.rejects(upgradeOwner(s,s.id,port),/already exists/);
    assert.equal((await db.query("SELECT to_regclass('core.schema_migration') v")).rows[0].v,null);
    await db.query('DROP ROLE wp1_auth');
    const upgraded=await upgradeOwner(s,s.id,port);
    assert.ok(upgraded.backup.coherent);
    assert.equal((await upgradeOwner(s,s.id,port)).upgraded,false);
    assert.deepEqual(await snapshot(db),before);
    await db.query('BEGIN');
    await db.query("UPDATE core.schema_migration SET sha256=repeat('0',64)");
    await assert.rejects(checkLedger(db),/ledger_mismatch/);
    await db.query('ROLLBACK');
    const password=randomUUID();
    for(const business of [a,b])await manageOwner(s,'owner-add',business,email(business),password);
    await assert.rejects(manageOwner(s,'owner-add',a,'other@example.test',password));
    await assert.rejects(db.query('DELETE FROM core.membership'),/owner_membership_protected/);
    await db.query("UPDATE core.membership SET employee_id=(SELECT id FROM core.employee WHERE business_id='synthetic-a' LIMIT 1) WHERE business_id='synthetic-a'");
    await assert.rejects(db.query("INSERT INTO core.membership(business_id,account_id,employee_id,role) SELECT $1,account_id,$2,'OWNER' FROM core.membership WHERE business_id=$3",[a,(await db.query("SELECT employee_id FROM core.membership WHERE business_id='synthetic-a'")).rows[0].employee_id,b]),/unique constraint/);
    for(const user of ['wp1_auth','wp1_operator','wp1_tenant_a','wp1_reducer']){
      const client=new pg.Client(user==='wp1_auth'?{...connection(s),user,password:authPassword(s)}:connection(s,user));
      await client.connect();
      try{
        await assert.rejects(client.query('SELECT * FROM auth.credential'),/permission denied/);
        if(user!=='wp1_auth')await assert.rejects(client.query("SELECT auth.lookup('x')"),/permission denied/);
        else await assert.rejects(client.query('SELECT * FROM core.business'),/permission denied/);
      }finally{await client.end();}
    }

    const restarted=await start(s,0);
    const harness=await httpClient(s,restarted);
    assert.deepEqual(await offers(harness),beforeOffers);
    const origin='http://localhost:'+port;
    const request=(url,data,headers={})=>fetch(origin+url,{
      method:data?'POST':'GET',headers:{origin,'content-type':'application/json',...headers},
      body:data?JSON.stringify(data):undefined});
    const login=async(business,prior={})=>{
      const r=await request('/app/login',{email:email(business),password},prior);
      assert.equal(r.status,200);
      const cookie=r.headers.get('set-cookie');
      assert.match(cookie,/HttpOnly; SameSite=Strict; Max-Age=2592000/);
      return {cookie:cookie.split(';')[0],'x-app-csrf':(await r.json()).csrf};
    };
    for(const route of inventory.owner){
      const [method,url]=route.split(' ');
      for(const credentials of [{},{cookie:fixture.cookie},{'x-owner-session':old.token},oldHeaders]){
        const r=await request(url,method==='POST'?{}:null,credentials);
        assert.ok([401,403].includes(r.status));assert.deepEqual(await r.json(),{});
      }
      assert.ok(!(await fetch(harness.origin+url,{headers:oldHeaders})).ok);
    }
    const unknown=await request('/app/login',{email:email('none'),password});
    const bad=await request('/app/login',{email:email(a),password:randomUUID()});
    assert.equal(unknown.status,401);assert.equal(bad.status,401);assert.equal(await bad.text(),await unknown.text());
    const prior=await login(a),alice=await login(a,prior),bob=await login(b);
    assert.notEqual(alice.cookie,prior.cookie);
    assert.equal((await request('/app/me',null,prior)).status,401);
    assert.equal((await request('/app/me',null,alice)).status,200);
    assert.equal((await fetch('http://127.0.0.1:'+port+'/app/me',{headers:alice})).status,403);
    assert.equal((await fetch(harness.origin+'/api/owner/catalog',{headers:alice})).status,401);
    assert.equal((await request('/app/catalog',null,{...alice,'x-app-csrf':bob['x-app-csrf']})).status,403);
    assert.equal((await request('/app/me',null,{...alice,'x-local-session':'fixture'})).status,403);
    assert.equal((await request('/app/me',null,{...alice,'x-nukmiris-control':s.controlToken})).status,403);
    for(const url of fixturePaths.filter(x=>!inventory.public.includes('GET '+x))){
      for(const body of [null,{}])assert.equal((await request(url,body,alice)).status,404);
    }
    const read=async(name,h)=>(await request('/app/'+name,null,h)).json();
    assert.equal((await read('catalog',alice)).businessId,a);
    assert.equal((await read('catalog',bob)).businessId,b);
    assert.equal((await read('appointments',alice)).appointments.length,1);
    assert.equal((await read('appointments',bob)).appointments.length,0);
    const grant={action:'grant',subject:'customer-'+a,requestId:randomUUID(),affirmed:true,wording:'Permiso de prueba en persona'};
    assert.equal((await request('/app/consent',grant,bob)).status,403);
    assert.equal((await request('/app/consent',grant,{...alice,origin:harness.origin})).status,403);
    assert.equal((await request('/app/consent',grant,{cookie:alice.cookie})).status,403);
    assert.equal((await request('/app/consent',{...grant,action:'ADVANCE'},alice)).status,400);
    assert.equal((await request('/app/consent',grant,alice)).status,200);
    assert.equal((await read('consent',alice)).customers[0].suppressed,false);
    assert.equal((await request('/app/consent',{action:'withdraw',subject:grant.subject,requestId:randomUUID()},alice)).status,200);
    assert.equal((await read('consent',alice)).customers[0].suppressed,true);
    const cat=await read('catalog',alice);
    const save={kind:'service',requestId:randomUUID(),expected:cat.revision,value:{...cat.services[0],name:'Nuevo'}};
    assert.equal((await request('/app/save',{...save,businessId:b},alice)).status,400);
    assert.equal((await request('/app/save',save,alice)).status,200);
    assert.equal((await read('catalog',alice)).services[0].name,'Nuevo');
    assert.notEqual((await read('catalog',bob)).services[0].name,'Nuevo');
    await db.query("UPDATE core.business SET status='SUSPENDED' WHERE business_id=$1",[a]);
    assert.equal((await request('/app/catalog',null,alice)).status,401);
    await db.query("UPDATE core.business SET status='ACTIVE' WHERE business_id=$1",[a]);
    await db.query("UPDATE auth.account SET enabled=false WHERE id=(SELECT account_id FROM core.membership WHERE business_id=$1)",[a]);
    assert.equal((await request('/app/catalog',null,alice)).status,401);
    assert.equal((await request('/app/save',save,alice)).status,401);
    await db.query("UPDATE auth.account SET enabled=true");
    await manageOwner(s,'owner-revoke',a,email(a));
    assert.equal((await request('/app/catalog',null,alice)).status,401);
    assert.equal((await request('/app/save',save,alice)).status,401);
    const next=await login(a);
    await manageOwner(s,'owner-password',a,email(a),randomUUID());
    assert.equal((await request('/app/me',null,next)).status,401);
    assert.equal((await request('/app/login',{email:email(a),password})).status,401);
    assert.equal((await request('/app/logout',{},bob)).status,200);
    assert.equal((await request('/app/me',null,bob)).status,401);
    const idle=await login(b);
    await db.query("UPDATE auth.session SET last_seen=now()-interval '15 days'");
    assert.equal((await request('/app/me',null,idle)).status,401);
    const aged=await login(b);
    await db.query("UPDATE auth.session SET issued_at=now()-interval '31 days'");
    assert.equal((await request('/app/me',null,aged)).status,401);
    const persistent=await login(b);
    await stopWorker(s);await start(s,0);
    assert.equal((await request('/app/me',null,persistent)).status,200);
    for(let i=0;i<10;i++)await request('/app/login',{email:'invalid',password});
    assert.equal((await request('/app/login',{email:email(b),password})).status,429);
    const saved=await backup(s);
    const target=path.join(parent,'nukmiris-vnext-alpha-restore');
    await restoreInteractive(saved.directory,saved.manifestSha256,target,{port:0});
    const restored=await readState(target);
    try{
      await assert.rejects(start(restored),/inert/);
      const check=new pg.Client(connection(restored));await check.connect();
      try{assert.equal((await check.query('SELECT * FROM auth.session')).rowCount,0);}
      finally{await check.end();}
    }finally{await destroy(restored);}
  }finally{await db.end();}
});
