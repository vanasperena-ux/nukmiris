import {test} from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes,randomUUID} from 'node:crypto';
import {promises as fs} from 'node:fs';
import path from 'node:path';
import pg from 'pg';
import manifest from '../src/infrastructure/postgres/manifest.json' with {type:'json'};
import {localFixture} from './test-fixture.mjs';
import {connection,readState,destroy} from './fixture.mjs';
import {freeLoopbackPort} from './command-lock.mjs';
import {stopWorker,start} from './runtime.mjs';
import {replaceState} from './interactive-profile.mjs';
import {authPassword,hashPassword,passwordCandidate} from './owner-security.mjs';
import {upgradeOwner,checkLedger} from './owner-admin.mjs';
import {restoreInteractive,verifyBundle} from './coherent-backup.mjs';

const email='legacy@example.test';
const ledger=async db=>(await db.query('SELECT * FROM core.schema_migration ORDER BY name')).rows;
const count=async db=>(await db.query('SELECT count(*)::int n FROM auth.session')).rows[0].n;

// Construct the previously released profile using the immutable 014 script.
// Never relax the production loader to accept a target version or SQL input.
async function install014(db,s,password){
  const script=manifest[14];
  assert.equal(script.name,'migrations/014-owner-access.sql');
  await db.query(await fs.readFile(new URL('../src/infrastructure/postgres/'+script.name,import.meta.url),'utf8'));
  await db.query('ALTER ROLE wp1_auth PASSWORD '+pg.escapeLiteral(authPassword(s)));
  for(const m of manifest.slice(0,15)){
    await db.query('INSERT INTO core.schema_migration(name,sha256) VALUES($1,$2)',[m.name,m.sha256]);
  }
  const id=randomUUID();
  await db.query('INSERT INTO auth.account(id) VALUES($1)',[id]);
  await db.query("INSERT INTO auth.identity VALUES('local',$1,$2)",[email,id]);
  await db.query('INSERT INTO auth.credential VALUES($1,$2)',[id,await hashPassword(password)]);
  await db.query("INSERT INTO core.membership(business_id,account_id,role) VALUES('synthetic-a',$1,'OWNER')",[id]);
  await db.query('INSERT INTO auth.session(digest,account_id) VALUES($1,$2)',[randomBytes(32),id]);
  s.application.ownerPort=await freeLoopbackPort();
  await replaceState(s);
}

test('F-07 existing 014 upgrade rejects drift, rolls back 015 and keeps an inert recovery copy',{timeout:240000},async t=>{
  const {s,parent}=await localFixture(t);
  await stopWorker(s);
  const db=new pg.Client(connection(s));await db.connect();
  try{
    const password=randomUUID();
    await install014(db,s,password);
    const original=await ledger(db);
    await assert.rejects(checkLedger(db),/owner_upgrade_required/);
    const old=manifest[7];
    await db.query("UPDATE core.schema_migration SET sha256=repeat('0',64) WHERE name=$1",[old.name]);
    await assert.rejects(upgradeOwner(s,s.id),/ledger_mismatch/);
    await db.query('UPDATE core.schema_migration SET sha256=$1 WHERE name=$2',[old.sha256,old.name]);
    await db.query("UPDATE core.schema_migration SET name='unknown' WHERE name=$1",[old.name]);
    await assert.rejects(upgradeOwner(s,s.id),/ledger_mismatch/);
    await db.query("UPDATE core.schema_migration SET name=$1 WHERE name='unknown'",[old.name]);

    // Collision occurs after the session deletion and role changes in 015.
    await db.query('CREATE TABLE auth.lookup_secret(dummy int)');
    await assert.rejects(upgradeOwner(s,s.id),/already exists/);
    assert.equal(await count(db),1);
    assert.deepEqual(await ledger(db),original);
    assert.equal((await db.query("SELECT rolconfig IS NULL ok FROM pg_roles WHERE rolname='wp1_auth'")).rows[0].ok,true);
    await db.query('DROP TABLE auth.lookup_secret');

    const upgraded=await upgradeOwner(s,s.id);
    assert.ok(upgraded.upgraded&&upgraded.backup.coherent);
    assert.equal(upgraded.port,s.application.ownerPort);
    assert.equal((await verifyBundle(upgraded.backup.directory,upgraded.backup.manifestSha256)).sourceInstance,s.id);
    const current=await ledger(db);
    assert.equal(current.length,manifest.length);
    assert.deepEqual(current.filter(r=>original.some(o=>o.name===r.name)),original);
    assert.equal(await count(db),0);
    assert.equal((await upgradeOwner(s,s.id)).upgraded,false);
    assert.deepEqual(await ledger(db),current);
    const client=new pg.Client({...connection(s),user:'wp1_auth',password:authPassword(s)});
    await client.connect();
    try{
      const salt=(await client.query('SELECT auth.lookup($1) v',[email])).rows[0].v;
      const candidate=await passwordCandidate(password,salt);
      const ticket=randomBytes(32);
      assert.equal((await client.query('SELECT auth.issue($1,$2,$3) ok',[email,candidate,ticket])).rows[0].ok,true);
      assert.equal((await client.query('SELECT business FROM auth.resolve($1)',[ticket])).rows[0].business,'synthetic-a');
    }finally{await client.end();}

    const target=path.join(parent,'nukmiris-vnext-old-inert');
    await restoreInteractive(upgraded.backup.directory,upgraded.backup.manifestSha256,target,{port:0});
    const restored=await readState(target);
    try{
      await assert.rejects(start(restored),/inert/);
      const check=new pg.Client(connection(restored));await check.connect();
      try{
        assert.deepEqual(await ledger(check),original);
        assert.equal(await count(check),0);
        assert.equal((await check.query("SELECT rolcanlogin FROM pg_roles WHERE rolname='wp1_auth'")).rows[0].rolcanlogin,false);
      }finally{await check.end();}
    }finally{await destroy(restored);}
  }finally{await db.end();}
});

test('F-07 R0 adoption verifies files and backup, rejects partial application and recovers after commit',{timeout:240000},async t=>{
  const {s}=await localFixture(t);
  await stopWorker(s);
  const db=new pg.Client(connection(s));await db.connect();
  try{
    const port=await freeLoopbackPort();
    const read=fs.readFile;
    for(const [name,error] of [['015-owner-authentication.sql',/migration_file_mismatch/],['database.dump',/backup_file_digest_mismatch/]]){
      let reads=0;
      const mock=t.mock.method(fs,'readFile',async (file,...args)=>{
        if(String(file).endsWith(name)&&++reads===(name==='database.dump'?2:1))return name==='database.dump'?Buffer.from('simulated corruption'):'changed SQL';
        return read(file,...args);
      });
      try{await assert.rejects(upgradeOwner(s,s.id,port),error);}finally{mock.mock.restore();}
    }
    // Force the second pending script to fail. 014 and its grants must roll back too.
    const query=pg.Client.prototype.query;
    const fail=t.mock.method(pg.Client.prototype,'query',function(sql,...args){
      if(typeof sql==='string'&&sql.includes('CREATE TABLE auth.lookup_secret'))sql+='\nSELECT 1/0;';
      return query.call(this,sql,...args);
    });
    try{await assert.rejects(upgradeOwner(s,s.id,port),/division by zero/);}finally{fail.mock.restore();}
    assert.equal((await db.query("SELECT to_regclass('core.schema_migration') v")).rows[0].v,null);
    assert.equal((await db.query("SELECT 1 FROM pg_roles WHERE rolname='wp1_auth'")).rowCount,0);
    const rename=fs.rename;
    const mock=t.mock.method(fs,'rename',async (from,to)=>{
      if(to===path.join(s.directory,'state.json'))throw Error('interrupted_state_replace');
      return rename(from,to);
    });
    try{await assert.rejects(upgradeOwner(s,s.id,port),/interrupted_state_replace/);}finally{mock.mock.restore();}
    const stale=await readState(s.directory);
    assert.equal(stale.application.ownerPort,undefined);
    await checkLedger(db);
    const applied=await ledger(db);
    assert.equal((await upgradeOwner(stale,s.id,port)).upgraded,false);
    assert.deepEqual(await ledger(db),applied);
    assert.equal((await readState(s.directory)).application.ownerPort,port);
    await db.query('BEGIN');
    await db.query('DELETE FROM core.schema_migration WHERE name=$1',[manifest[6].name]);
    await assert.rejects(checkLedger(db),/ledger_mismatch/);
    await db.query('ROLLBACK');
  }finally{await db.end();}
});

test('015 to 016 rolls back as a unit and preserves only proven owner bindings and session ages',{timeout:180000},async t=>{
  const {s}=await localFixture(t);
  await stopWorker(s);
  const db=new pg.Client(connection(s));await db.connect();
  try{
    await install014(db,s,randomUUID());
    const prior=manifest[15];
    await db.query(await fs.readFile(new URL('../src/infrastructure/postgres/'+prior.name,import.meta.url),'utf8'));
    await db.query('INSERT INTO core.schema_migration(name,sha256) VALUES($1,$2)',[prior.name,prior.sha256]);
    const original=await ledger(db);
    const owner=(await db.query("SELECT * FROM core.membership WHERE role='OWNER'")).rows[0];
    const orphan=(await db.query('INSERT INTO auth.account DEFAULT VALUES RETURNING id')).rows[0].id;
    const ticket=randomBytes(32);
    await db.query(`INSERT INTO auth.session(digest,account_id,issued_at,last_seen)
      VALUES ($1,$2,now()-interval '29 days',now()-interval '1 day'),($3,$4,now(),now())`,
      [ticket,owner.account_id,randomBytes(32),orphan]);
    const times=async()=>(await db.query('SELECT issued_at,last_seen FROM auth.session WHERE digest=$1',[ticket])).rows[0];
    const before=await times();
    await assert.rejects(checkLedger(db),/upgrade_required/);
    await db.query('CREATE TABLE auth.challenge(dummy int)');
    await assert.rejects(upgradeOwner(s,s.id),/already exists/);
    assert.deepEqual(await ledger(db),original);
    assert.equal(await count(db),2);
    assert.equal((await db.query("SELECT FROM pg_roles WHERE rolname='wp1_proof'")).rowCount,0);
    await db.query('DROP TABLE auth.challenge');
    const upgrade=await upgradeOwner(s,s.id);
    assert.ok(upgrade.backup.coherent&&upgrade.backup.private);
    assert.equal(await count(db),1);
    assert.deepEqual(await times(),before);
    assert.equal((await db.query('SELECT membership_id FROM auth.session')).rows[0].membership_id,owner.id);
    assert.equal((await db.query('SELECT business FROM auth.resolve($1)',[ticket])).rows[0].business,'synthetic-a');
    assert.equal((await upgradeOwner(s,s.id)).upgraded,false);
    assert.deepEqual((await ledger(db)).filter(row=>original.some(old=>old.name===row.name)),original);
    await assert.rejects(db.query('UPDATE auth.session SET account_id=$1',[orphan]),/foreign key/);
  }finally{await db.end();}
});

test('016 to 017 rejects currency drift, preserves split shifts and derives daily envelopes',{timeout:180000},async t=>{
  const {s}=await localFixture(t);
  await stopWorker(s);
  const db=new pg.Client(connection(s));await db.connect();
  try{
    await install014(db,s,randomUUID());
    for(const m of manifest.slice(15,17)){
      await db.query(await fs.readFile(new URL('../src/infrastructure/postgres/'+m.name,import.meta.url),'utf8'));
      await db.query('INSERT INTO core.schema_migration(name,sha256) VALUES($1,$2)',[m.name,m.sha256]);
    }
    const prefix=await ledger(db);
    const split={1:[{start:'08:30',end:'12:00'},{start:'14:30',end:'18:00'}]};
    await db.query("UPDATE core.employee SET hours=$1 WHERE business_id='synthetic-a'",[split]);
    await db.query("UPDATE core.service SET currency='USD' WHERE business_id='synthetic-a'");
    await db.query("INSERT INTO core.service VALUES('synthetic-a','mixed','Test','',15,0,0,'MXN',true)");
    await assert.rejects(upgradeOwner(s,s.id),/mixed active currencies/);
    assert.deepEqual(await ledger(db),prefix);
    assert.equal((await db.query("SELECT to_regclass('core.business_profile') v")).rows[0].v,null);
    await db.query("UPDATE core.service SET active=false WHERE id='mixed'");
    await db.query(`INSERT INTO core.staff_event(business_id,employee_id,applicant,action)
      SELECT 'synthetic-a',$1,id,'approve' FROM auth.account`,[s.seed.ids['synthetic-a'].resource]);
    await db.query(`WITH extra AS (INSERT INTO auth.account DEFAULT VALUES RETURNING id)
      INSERT INTO core.staff_event(business_id,employee_id,applicant,action)
      SELECT 'synthetic-a',$1,id,'approve' FROM extra`,[s.seed.ids['synthetic-a'].resource]);
    await assert.rejects(upgradeOwner(s,s.id),/ambiguous employee identity/);
    assert.deepEqual(await ledger(db),prefix);
    // Discard only this fixture's fabricated conflict.
    await db.query("DELETE FROM core.staff_event WHERE action='approve'");
    const upgrade=await upgradeOwner(s,s.id);
    assert.ok(upgrade.backup.coherent&&upgrade.backup.private);
    const {rows}=await db.query("SELECT hours,customized FROM core.employee WHERE business_id='synthetic-a'");
    assert.ok(rows.length);
    for(const row of rows){assert.equal(row.customized,true);assert.deepEqual(row.hours,split);}
    const profile=(await db.query("SELECT * FROM core.business_profile WHERE business_id='synthetic-a'")).rows[0];
    assert.equal(profile.currency,'USD');
    assert.deepEqual(profile.hours,{1:[{start:'08:30',end:'18:00'}]});
    await assert.rejects(db.query("UPDATE core.service SET active=true WHERE id='mixed'"),/incompatible_currency/);
    assert.deepEqual((await ledger(db)).filter(row=>prefix.some(old=>old.name===row.name)),prefix);
    assert.equal((await upgradeOwner(s,s.id)).upgraded,false);
  }finally{await db.end();}
});

test('017 to 018 applies once and preserves prior ledger, profile and page permissions',{timeout:180000},async t=>{
  const {s}=await localFixture(t);
  await stopWorker(s);
  const db=new pg.Client(connection(s));await db.connect();
  try{
    await install014(db,s,randomUUID());
    for(const m of manifest.slice(15,18)){
      await db.query(await fs.readFile(new URL('../src/infrastructure/postgres/'+m.name,import.meta.url),'utf8'));
      await db.query('INSERT INTO core.schema_migration(name,sha256) VALUES($1,$2)',[m.name,m.sha256]);
    }
    const profile=async()=>(await db.query('SELECT * FROM core.business_profile ORDER BY business_id')).rows;
    const before=await profile(),prefix=await ledger(db);
    assert.equal(prefix.length,18);
    const result=await upgradeOwner(s,s.id);
    assert.ok(result.backup.coherent&&result.backup.private);
    assert.equal((await upgradeOwner(s,s.id)).upgraded,false);
    assert.deepEqual(await profile(),before);
    const rows=await ledger(db);
    assert.deepEqual(rows.filter(r=>r.name!==manifest[18].name),prefix);
    assert.equal(rows.find(r=>r.name===manifest[18].name).sha256,manifest[18].sha256);
    for(const signature of ['auth.staff_page(bytea,integer)','auth.staff_page(bytea,integer,boolean)']){
      const {rows:[grants]}=await db.query(`SELECT has_function_privilege('wp1_auth',$1,'EXECUTE') AS app,
        has_function_privilege('wp1_proof',$1,'EXECUTE') AS proof,
        has_function_privilege('wp1_tenant_a',$1,'EXECUTE') AS tenant`,[signature]);
      assert.deepEqual(grants,{app:true,proof:false,tenant:false});
    }
  }finally{await db.end();}
});
