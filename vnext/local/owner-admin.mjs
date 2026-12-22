// Operator boundary. These commands never run on the application listener.
import path from 'node:path';
import pg from 'pg';
import {createHash,randomUUID} from 'node:crypto';
import {promises as fs} from 'node:fs';
import manifest from '../src/infrastructure/postgres/manifest.json' with {type:'json'};
import {connection,docker,owned,startDatabase} from './fixture.mjs';
import {backup,stopWorker} from './runtime.mjs';
import {verifyBundle} from './coherent-backup.mjs';
import {replaceState} from './interactive-profile.mjs';
import {proofPassword,authPassword,hashPassword,normalize,lockCredentials} from './owner-security.mjs';

const sha=data=>createHash('sha256').update(data).digest('hex');
// Normalized schema-only dump from the pinned R0 PostgreSQL 17.11 fixture.
// Includes function definitions, owners, RLS, grants, constraints and triggers.
const accepted='15038c5c9d325d3e47383e19bcee3d6a02341a3282cbe43c2adcb416bec3e1e2';
const bootstrap=manifest.findIndex(m=>m.name==='migrations/014-owner-access.sql');
async function files(){
  // roles.sql is the one unnumbered R0 entry, between 003 and 004.
  if(bootstrap!==14||!manifest.every(({name},i)=>i===3?name==='roles.sql':
    name.startsWith('migrations/'+String(i<3?i+1:i).padStart(3,'0')+'-')))throw Error('migration_manifest_order');
  return Promise.all(manifest.map(async entry=>{
    const sql=(await fs.readFile(new URL('../src/infrastructure/postgres/'+entry.name,import.meta.url),'utf8')).replaceAll('\r\n','\n');
    if(sha(sql)!==entry.sha256)throw Error('migration_file_mismatch');
    return sql;
  }));
}
// Ledger rows have no ordinal in 014. Only an exact, contiguous manifest
// prefix through at least 014 is a valid starting point for an upgrade.
async function appliedCount(db){
  const {rows}=await db.query('SELECT name,sha256 FROM core.schema_migration');
  const applied=new Map(rows.map(r=>[r.name,r.sha256]));
  if(rows.length<=bootstrap||rows.length>manifest.length||
    !manifest.slice(0,rows.length).every(m=>applied.get(m.name)===m.sha256)){
    throw Error('migration_ledger_mismatch');
  }
  return rows.length;
}
export async function checkLedger(db){
  if(await appliedCount(db)!==manifest.length)throw Error('owner_upgrade_required');
}
// Verify every persisted offer input and booked term on both sides of 017.
// Include all rows, excluding only the added employee mode marker.
async function bookingBasis(db){
  const basis=[];
  for(const name of ['catalog_head','employee','service','qualification','local_calendar','appointment',
    'appointment_service','protection','rm1_schedule','rm1_job','permission_head','permission_event']){
    const row=name==='employee'?"to_jsonb(t)-'customized'":'to_jsonb(t)';
    const result=await db.query('SELECT ('+row+')::text AS v FROM core.'+name+' t ORDER BY v');
    basis.push(sha(JSON.stringify(result.rows)));
  }
  return basis.join('/');
}

export async function upgradeOwner(s,confirmation,port=s.application?.ownerPort??3078){
  if(confirmation!==s.id||!s.application||s.application.restored||s.capacityFixture)throw Error('owner_upgrade_denied');
  if(!Number.isInteger(port)||port<1024||port>=49152||[s.port,s.commandPort,3077].includes(port))throw Error('invalid_application_port');
  await owned(s);
  await stopWorker(s);
  await startDatabase(s);
  const scripts=await files();
  const db=new pg.Client(connection(s));
  await db.connect();
  try{
    let saved;
    const adopting=!(await db.query("SELECT to_regclass('core.schema_migration') present")).rows[0].present;
    const first=adopting?bootstrap:await appliedCount(db);
    if(adopting){
      const {stdout}=await docker(['exec',s.container,'pg_dump','-U','postgres','--schema-only',s.database]);
      if(sha(stdout.replaceAll('\r\n','\n').replace(/^\\(?:un)?restrict .+$/gm,''))!==accepted)throw Error('unrecognized_R0_schema');
    }
    if(first<manifest.length){
      saved=await backup(s);
      const bundle=await verifyBundle(saved.directory,saved.manifestSha256);
      if(bundle.sourceInstance!==s.id||bundle.sourceDatabase!==s.database)throw Error('owner_backup_identity');
      await db.query('BEGIN');
      if(!adopting){
        await db.query('LOCK TABLE core.schema_migration IN EXCLUSIVE MODE');
        if(await appliedCount(db)!==first)throw Error('migration_ledger_changed');
      }
      const record=entry=>db.query('INSERT INTO core.schema_migration(name,sha256) VALUES($1,$2)',[entry.name,entry.sha256]);
      for(let i=first;i<manifest.length;i++){
        const business=manifest[i].name==='migrations/017-business.sql';
        let before;
        if(business){
          const profile=JSON.parse(await fs.readFile(path.join(s.directory,'application.json'),'utf8'));
          for(const scope of profile.scopes){
            const {rows}=await db.query('SELECT time_zone FROM core.catalog_head WHERE business_id=$1',[scope.businessId]);
            if(rows[0]?.time_zone!==scope.config.timeZone)throw Error('resolve_zone_conflict_'+scope.businessId);
            new Intl.DateTimeFormat('es',{timeZone:scope.config.timeZone});
          }
          before=await bookingBasis(db);
        }
        await db.query(scripts[i]);
        if(business&&before!==await bookingBasis(db))throw Error('offer_or_snapshot_changed');
        if(i===bootstrap){
          // The fingerprint proves the older R0 entries. Never replay them.
          await db.query('ALTER ROLE wp1_auth PASSWORD '+pg.escapeLiteral(authPassword(s)));
          for(const entry of manifest.slice(0,bootstrap))await record(entry);
        }
        if(manifest[i].name==='migrations/016-staff-access.sql'){
          await db.query('ALTER ROLE wp1_proof PASSWORD '+pg.escapeLiteral(proofPassword(s)));
        }
        await record(manifest[i]);
      }
      await checkLedger(db);
      await db.query('COMMIT');
    }
    // Failure between commit and state replacement is recoverable by repeating this command.
    s.application.ownerPort=port;
    await replaceState(s);
    return {upgraded:!!saved,backup:saved,stopped:true,port};
  }catch(e){await db.query('ROLLBACK').catch(()=>{});throw e;}
  finally{await db.end();}
}

export async function manageOwner(s,action,business,email,password){
  if(s.application?.restored||!s.application?.ownerPort||!['synthetic-a','synthetic-b'].includes(business))throw Error('owner_profile_required');
  const subject=normalize(email);
  if(!['owner-add','owner-password','owner-revoke'].includes(action))throw Error('invalid_action');
  const verifier=action==='owner-revoke'?null:await hashPassword(password);
  await startDatabase(s);
  const db=new pg.Client(connection(s));
  await db.connect();
  try{
    await checkLedger(db);
    await db.query('BEGIN');
    // Allow an abandoned auth transaction to hit its 10 s idle limit first.
    await db.query("SET LOCAL lock_timeout='12s'");
    await lockCredentials(db);
    if(action==='owner-add'){
      const id=randomUUID();
      await db.query('INSERT INTO auth.account(id) VALUES($1)',[id]);
      await db.query("INSERT INTO auth.identity VALUES('local',$1,$2)",[subject,id]);
      await db.query('INSERT INTO auth.credential VALUES($1,$2)',[id,verifier]);
      await db.query("INSERT INTO core.membership(business_id,account_id,role) VALUES($1,$2,'OWNER')",[business,id]);
    }else{
      const owner=(await db.query("SELECT i.account_id FROM auth.identity i JOIN core.membership m USING(account_id) WHERE i.issuer='local' AND i.subject=$1 AND m.business_id=$2 AND m.role='OWNER'",[subject,business])).rows[0];
      if(!owner)throw Error('owner_missing');
      if(verifier)await db.query('UPDATE auth.credential SET verifier=$1 WHERE account_id=$2',[verifier,owner.account_id]);
      await db.query('DELETE FROM auth.session WHERE account_id=$1',[owner.account_id]);
    }
    await db.query('COMMIT');
    return {business,action,success:true};
  }catch{await db.query('ROLLBACK');throw Error('owner_command_denied');}
  finally{await db.end();}
}
