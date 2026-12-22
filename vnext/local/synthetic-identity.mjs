// No OAuth endpoints. Only the operator CLI can supply a simulated assertion
// or view a synthetic recovery link. Neither control has an HTTP handler.
import pg from 'pg';
import {timingSafeEqual} from 'node:crypto';
import {connection,owned} from './fixture.mjs';
import {checkLedger} from './owner-admin.mjs';
import {digest,secret,normalize,localMac} from './owner-security.mjs';

const issuer='synthetic-google';
const subjectPattern=/^[a-zA-Z0-9_.-]{1,80}$/;
const signature=(s,a)=>localMac(s,'assertion',[a.iss,a.sub,a.aud,a.exp,a.state,a.nonce,a.purpose]);

export async function simulate(s,command,options){
  if(!s.application?.ownerPort||s.application.restored||s.capacityFixture||options['--confirm']!==s.id)
    throw Error('synthetic_profile_required');
  await owned(s);
  const db=new pg.Client(connection(s));
  await db.connect();
  try{
    await checkLedger(db);
    if(command==='test-cancel-reset'){
      await db.query(`DELETE FROM auth.challenge ch USING auth.identity i
        WHERE ch.account_id=i.account_id AND i.issuer='local' AND i.subject=$1 AND ch.purpose='reset'`,
        [normalize(options['--email'])]);
      return {synthetic:true,canceled:true};
    }
    if(command==='test-mailbox'){
      const {rows}=await db.query(`SELECT auth.mailbox_token(ch.id) token FROM auth.challenge ch JOIN auth.identity i USING(account_id)
        WHERE ch.purpose='reset' AND i.issuer='local' AND i.subject=$1 AND ch.expires>now()
        ORDER BY ch.expires DESC LIMIT 1`,[normalize(options['--email'])]);
      return {synthetic:true,link:rows.length?'http://localhost:'+s.application.ownerPort+'/#reset='+rows[0].token:null};
    }
    const sub=options['--subject'];
    if(command!=='test-google'||!sub||!subjectPattern.test(sub))throw Error('invalid_test_identity');
    const id=options['--request'];
    const ch=(await db.query(`SELECT purpose,browser,floor(extract(epoch FROM expires)*1000)::float8 AS expires FROM auth.challenge
      WHERE id=$1 AND purpose IN ('signin','link') AND expires>now() AND assertion IS NULL`,[id])).rows[0];
    if(!ch)throw Error('challenge_unavailable');
    const a={iss:issuer,sub,aud:s.id,exp:ch.expires,state:id,nonce:ch.browser.toString('hex'),purpose:ch.purpose};
    const updated=await db.query('UPDATE auth.challenge SET assertion=$2 WHERE id=$1 AND assertion IS NULL AND expires>now()',
      [id,{...a,signature:signature(s,a)}]);
    return {synthetic:true,approved:updated.rowCount===1,purpose:ch.purpose};
  }finally{await db.end();}
}

export async function deliver(proof,email){
  await proof.query('SELECT auth.request_reset($1)',[email]);
}

// A distinct login writes a one-use proof only after validating the local assertion.
// Both credentials live in this process. This separates SQL grants, not process trust.
export async function verifyGoogle(proof,s,id,browser,prior){
  const nonce=digest(browser);
  const a=(await proof.query('SELECT auth.assertion($1,$2,$3) a',[id,nonce,prior])).rows[0].a;
  if(!a||!a.sub||!subjectPattern.test(a.sub)||a.iss!==issuer||a.aud!==s.id||
     a.state!==id||a.nonce!==nonce.toString('hex')||a.purpose!==(prior?'link':'signin')||
     !Number.isSafeInteger(a.exp)||a.exp<=Date.now()||!/^[a-f0-9]{64}$/.test(a.signature)||
     !timingSafeEqual(Buffer.from(a.signature),Buffer.from(signature(s,a))))return null;
  const oneUse=digest(secret());
  const ok=(await proof.query('SELECT auth.stage_google($1,$2,$3,$4) ok',[id,nonce,a.sub,oneUse])).rows[0].ok;
  return ok?oneUse:null;
}
