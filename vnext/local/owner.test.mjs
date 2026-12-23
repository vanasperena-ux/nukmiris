import assert from 'node:assert/strict';
import {test} from 'node:test';
import {randomUUID,randomBytes} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import pg from 'pg';
import {localFixture,httpClient} from './test-fixture.mjs';
import {start,stopWorker,backup} from './runtime.mjs';
import {connection,destroy,readState} from './fixture.mjs';
import {freeLoopbackPort} from './command-lock.mjs';
import {restoreInteractive} from './coherent-backup.mjs';
import {upgradeOwner,manageOwner,checkLedger} from './owner-admin.mjs';
import {authPassword,passwordCandidate,digest} from './owner-security.mjs';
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
  assert.deepEqual(inventory.session,['GET /app/me','POST /app/logout','POST /app/join','GET /app/request-status']);
  assert.deepEqual(inventory.employee,['GET /app/assigned','POST /app/assigned']);
  assert.deepEqual(inventory.bound,['POST /app/link-start','POST /app/link-finish','POST /app/unlink']);
  assert.deepEqual(inventory.owner,['GET /app/catalog','POST /app/save',
    'GET /app/appointments','GET /app/consent','POST /app/consent','GET /app/team','POST /app/team','GET /app/business','POST /app/business']);
  assert.deepEqual(inventory.public,['GET /','GET /fragment.js','GET /app.js','GET /access.js','GET /es.js','GET /style.css','GET /views.js',
    'GET /base.css','GET /manifest.webmanifest','GET /icon.svg','GET /192.png','GET /512.png','POST /app/login',
    'POST /app/register','POST /app/recover','POST /app/reset-start','POST /app/reset',
    'POST /app/google-start','POST /app/google-finish']);
});

async function snapshot(db){
  const result={};
  for(const table of ['appointment','service','employee','qualification','appointment_service','protection','rc1_history',
    'local_calendar','permission_head','permission_event','rm1_schedule','rm1_job','attempt','mutation_guard','seal']){
    result[table]=(await db.query('SELECT to_jsonb(t) v FROM core.'+table+' t ORDER BY to_jsonb(t)::text')).rows;
  }
  for(const row of result.employee)delete row.v.customized;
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
  assert.equal((await control('ADVANCE',{at:new Date(Date.now()+60000).toISOString()})).status,200);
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

    await t.test('F-01 login role sees only salt and parameters and cannot issue using lookup output',async()=>{
      const client=new pg.Client({...connection(s),user:'wp1_auth',password:authPassword(s)});
      await client.connect();
      try{
        for(const table of ['auth.lookup_secret','auth.session','core.membership','core.schema_migration']){
          await assert.rejects(client.query('SELECT * FROM '+table),/permission denied/);
        }
        const lookup=async name=>(await client.query('SELECT auth.lookup($1) v',[name])).rows[0].v;
        const params=await lookup(email(b)),unknown=await lookup(email('missing'));
        const shape=/^\$scrypt\$ln=17,r=8,p=1\$[A-Za-z0-9+/]{22}==\$$/;
        assert.ok(shape.test(params)&&shape.test(unknown));
        assert.ok(unknown===await lookup(email('missing'))&&unknown!==await lookup(email('other')));
        const probe=randomBytes(32);
        for(const who of [email(a),email(b),email('missing')]){
          const result=await client.query('SELECT auth.issue($1,auth.lookup($1),$2) ok',[who,probe]);
          assert.equal(result.rows[0].ok,false);
        }
        const wrong=await passwordCandidate(randomUUID(),params);
        const foreign=await passwordCandidate(password,await lookup(email(a)));
        for(const value of [wrong,foreign,null]){
          assert.equal((await client.query('SELECT auth.issue($1,$2,$3) ok',[email(b),value,probe])).rows[0].ok,false);
        }
        assert.equal((await client.query('SELECT * FROM auth.resolve($1)',[probe])).rowCount,0);
        assert.equal((await db.query('SELECT 1 FROM auth.session')).rowCount,0);
        const limits=await client.query("SELECT current_setting('lock_timeout') l,current_setting('idle_in_transaction_session_timeout') i,current_setting('statement_timeout') s");
        assert.deepEqual(limits.rows[0],{l:'3s',i:'10s',s:'10s'});
      }finally{await client.end();}
    });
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
    for(const route of [...inventory.session,...inventory.owner,...inventory.employee,...inventory.bound]){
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
    await t.test('owner listener denies cross-site, duplicate, malformed, oversized and wrong-host requests',async()=>{
      assert.equal((await request('/app/me',null,{...alice,'sec-fetch-site':'cross-site'})).status,403);
      assert.equal((await request('/app/me',null,{cookie:alice.cookie+'; '+alice.cookie})).status,401);
      assert.equal((await request('/app/logout',{},{...alice,'content-type':'text/plain'})).status,403);
      const headers={origin,'content-type':'application/json',...alice};
      for(const body of ['{','"'+('x'.repeat(16384))+'"']){
        const res=await fetch(origin+'/app/logout',{method:'POST',headers,body});
        assert.ok([400,413].includes(res.status));
      }
      for(const route of Object.values(inventory).flat().filter(x=>x.startsWith('POST '))){
        const res=await fetch('http://127.0.0.1:'+port+route.slice(5),{method:'POST',headers,body:'{}'});
        assert.equal(res.status,403);
        for(const extra of [{'sec-fetch-site':'cross-site'},{origin:'https://foreign.invalid'},{'content-type':'text/plain'}]){
          const denied=await fetch(origin+route.slice(5),{method:'POST',headers:{...headers,...extra},body:'{}'});
          assert.equal(denied.status,403);
        }
      }
      assert.equal((await request('/app/me',null,alice)).status,200);
    });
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
    // Observe actual lock waiters instead of assuming a race after a sleep.
    async function waitForLock(condition,n=1){
      const until=Date.now()+2500;
      while(Date.now()<until){
        if((await db.query('SELECT 1 FROM pg_locks WHERE NOT granted AND '+condition)).rowCount>=n)return;
        await new Promise(resolve=>setTimeout(resolve,15));
      }
      throw Error('expected_lock_wait_missing');
    }
    await t.test('revocation waits for an admitted owner write, then denies reads and mutations',async()=>{
      const current=await read('catalog',alice);
      const pending={...save,requestId:randomUUID(),expected:current.revision,value:{...save.value,name:'Cambio'}};
      await db.query('BEGIN');
      let write,revoke;
      try{
        await db.query('LOCK TABLE core.service IN ACCESS EXCLUSIVE MODE');
        write=request('/app/save',pending,alice);
        await waitForLock("relation='core.service'::regclass");
        revoke=manageOwner(s,'owner-revoke',a,email(a));
        await waitForLock("locktype='transactionid'");
      }finally{await db.query('COMMIT');}
      assert.equal((await write).status,200);
      await revoke;
      assert.equal((await request('/app/catalog',null,alice)).status,401);
      assert.equal((await request('/app/save',pending,alice)).status,401);
    });
    await t.test('password rotation queued before in-flight login rejects the stale derivation',async()=>{
      const next=await login(a),replacement=randomUUID();
      assert.equal((await read('catalog',next)).services[0].name,'Cambio');
      const waiters="locktype='advisory' AND classid=14001 AND objid=1";
      let rotate,old;
      await db.query('BEGIN');
      try{
        await db.query('SELECT pg_advisory_xact_lock(14001,1)');
        rotate=manageOwner(s,'owner-password',a,email(a),replacement);
        await waitForLock(waiters);
        old=request('/app/login',{email:email(a),password});
        await waitForLock(waiters,2);
      }finally{await db.query('COMMIT');}
      await rotate;
      assert.equal((await old).status,401);
      assert.equal((await request('/app/me',null,next)).status,401);
      assert.equal((await request('/app/login',{email:email(a),password})).status,401);
      const fresh=await request('/app/login',{email:email(a),password:replacement});
      assert.equal(fresh.status,200);
      await manageOwner(s,'owner-revoke',a,email(a));
    });
    assert.equal((await request('/app/logout',{},bob)).status,200);
    assert.equal((await request('/app/me',null,bob)).status,401);
    const idle=await login(b);
    await db.query("UPDATE auth.session SET last_seen=now()-interval '15 days'");
    assert.equal((await request('/app/me',null,idle)).status,401);
    const aged=await login(b);
    assert.equal((await db.query('SELECT 1 FROM auth.session')).rowCount,1);
    await db.query("UPDATE auth.session SET issued_at=now()-interval '31 days'");
    assert.equal((await request('/app/me',null,aged)).status,401);
    const persistent=await login(b);
    await t.test('F-03 successful login prunes only that account’s expired sessions',async()=>{
      await db.query(`INSERT INTO auth.session(digest,account_id,issued_at)
        SELECT $1,account_id,now()-interval '31 days' FROM core.membership WHERE business_id=$2`,[randomBytes(32),a]);
      const sessions=async business=>(await db.query('SELECT 1 FROM auth.session JOIN core.membership USING(account_id) WHERE business_id=$1',[business])).rowCount;
      assert.equal(await sessions(b),1);
      assert.equal(await sessions(a),1);
      const second=await login(b);
      assert.equal(await sessions(b),2);
      assert.equal((await request('/app/me',null,persistent)).status,200);
      assert.equal((await request('/app/logout',{},second)).status,200);
    });
    await t.test('F-02 abandoned transaction releases the session before the operator timeout',async()=>{
      const stalled=new pg.Client({...connection(s),user:'wp1_auth',password:authPassword(s)});
      let timeout=false;
      stalled.on('error',error=>{if(error.code==='25P03')timeout=true;});
      await stalled.connect();
      try{
        await stalled.query('BEGIN');
        const ticket=digest(persistent.cookie.split('=')[1]);
        assert.equal((await stalled.query('SELECT * FROM auth.resolve($1)',[ticket])).rowCount,1);
        await manageOwner(s,'owner-revoke',b,email(b));
        assert.ok(timeout);
        assert.equal((await request('/app/me',null,persistent)).status,401);
      }finally{await stalled.end();}
    });
    const active=await login(b);
    await stopWorker(s);await start(s,0);
    assert.equal((await request('/app/me',null,active)).status,200);
    assert.equal((await request('/app/recover',{email:email(b)})).status,200);
    assert.equal((await db.query('SELECT FROM auth.challenge')).rowCount,1);
    for(let i=0;i<10;i++)await request('/app/login',{email:'invalid',password});
    assert.equal((await request('/app/login',{email:email(b),password})).status,429);
    const saved=await backup(s);
    const target=path.join(parent,'nukmiris-vnext-alpha-restore');
    await restoreInteractive(saved.directory,saved.manifestSha256,target,{port:0});
    const restored=await readState(target);
    try{
      await assert.rejects(start(restored),/inert/);
      const check=new pg.Client(connection(restored));await check.connect();
      try{
        assert.equal((await check.query('SELECT * FROM auth.session')).rowCount,0);
        assert.equal((await check.query('SELECT FROM auth.challenge')).rowCount,0);
        assert.equal((await check.query("SELECT rolcanlogin FROM pg_roles WHERE rolname='wp1_proof'")).rows[0].rolcanlogin,false);
      }
      finally{await check.end();}
    }finally{await destroy(restored);}
  }finally{await db.end();}
});
