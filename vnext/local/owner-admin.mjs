// Operator boundary. These commands never run on the application listener.
import pg from 'pg';
import {createHash,randomUUID} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import manifest from '../src/infrastructure/postgres/manifest.json' with {type:'json'};
import {connection,docker,owned,startDatabase} from './fixture.mjs';
import {backup,stopWorker} from './runtime.mjs';
import {verifyBundle} from './coherent-backup.mjs';
import {replaceState} from './interactive-profile.mjs';
import {authPassword,hashPassword,normalize,lockCredentials} from './owner-security.mjs';

const sha=data=>createHash('sha256').update(data).digest('hex');
// Normalized schema-only dump from the pinned R0 PostgreSQL 17.11 fixture.
// Includes function definitions, owners, RLS, grants, constraints and triggers.
const accepted='15038c5c9d325d3e47383e19bcee3d6a02341a3282cbe43c2adcb416bec3e1e2';
async function files(){
  return Promise.all(manifest.map(async entry=>{
    const sql=(await readFile(new URL('../src/infrastructure/postgres/'+entry.name,import.meta.url),'utf8')).replaceAll('\r\n','\n');
    if(sha(sql)!==entry.sha256)throw Error('migration_file_mismatch');
    return sql;
  }));
}
export async function checkLedger(db){
  const {rows}=await db.query('SELECT name,sha256 FROM core.schema_migration');
  if(rows.length!==manifest.length||!manifest.every(m=>rows.some(r=>r.name===m.name&&r.sha256===m.sha256)))throw Error('migration_ledger_mismatch');
}
export async function upgradeOwner(s,confirmation,port=3078){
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
    if(!(await db.query("SELECT to_regclass('core.schema_migration') present")).rows[0].present){
      const {stdout}=await docker(['exec',s.container,'pg_dump','-U','postgres','--schema-only',s.database]);
      if(sha(stdout.replaceAll('\r\n','\n').replace(/^\\(?:un)?restrict .+$/gm,''))!==accepted)throw Error('unrecognized_R0_schema');
      saved=await backup(s);
      const bundle=await verifyBundle(saved.directory,saved.manifestSha256);
      if(bundle.sourceInstance!==s.id||bundle.sourceDatabase!==s.database)throw Error('owner_backup_identity');
      await db.query('BEGIN');
      await db.query(scripts.at(-1));
      await db.query('ALTER ROLE wp1_auth PASSWORD '+pg.escapeLiteral(authPassword(s)));
      for(const m of manifest)await db.query('INSERT INTO core.schema_migration(name,sha256) VALUES($1,$2)',[m.name,m.sha256]);
      await checkLedger(db);
      await db.query('COMMIT');
    }else await checkLedger(db);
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
