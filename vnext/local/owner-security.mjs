import {createHash,createHmac,randomBytes,scrypt} from 'node:crypto';
import {promisify} from 'node:util';
const derive=promisify(scrypt);
const params={N:131072,r:8,p:1,maxmem:192*1024*1024};
const prefix='$scrypt$ln=17,r=8,p=1$';
export const secret=()=>randomBytes(32).toString('hex');
export const digest=ticket=>createHash('sha256').update(ticket).digest();
export const authPassword=s=>createHmac('sha256',s.adminPassword).update('wp1_auth/'+s.id).digest('hex');
export function normalize(email){
  if(typeof email!=='string'||email.length>254||!/^\S+@[^\s@]+\.[^\s@]+$/.test(email)||email.includes('\0'))throw Error('invalid_email');
  return email.toLowerCase();
}
export async function hashPassword(password,salt=randomBytes(16)){
  if(typeof password!=='string'||password.length<15||password.length>256)throw Error('password_length_15_to_256');
  const result=await derive(password,salt,32,params);
  return prefix+salt.toString('base64')+'$'+result.toString('base64');
}
// The database supplies public scrypt parameters only. Never select a
// verifier into the login service or pass a lookup result to auth.issue.
export async function passwordCandidate(password,parameters){
  if(typeof parameters!=='string'||!parameters.startsWith(prefix))throw Error('invalid_scrypt_parameters');
  const salt=Buffer.from(parameters.slice(prefix.length,-1),'base64');
  if(salt.length!==16||parameters!==prefix+salt.toString('base64')+'$')throw Error('invalid_scrypt_parameters');
  const valid=typeof password==='string'&&password.length>=15&&password.length<=256;
  const candidate=await hashPassword(valid?password:'invalid synthetic password',salt);
  return valid?candidate:null;
}

// Serialize the final credential recheck and session rotation with operator changes.
// Acquire before a separate statement so READ COMMITTED sees the winning verifier.
export async function lockCredentials(db){
  await db.query('SELECT pg_advisory_xact_lock(14001,1)');
}

export const localMac=(s,purpose,data)=>createHmac('sha256',s.adminPassword)
  .update(JSON.stringify([s.id,purpose,data])).digest('hex');
export const proofPassword=s=>localMac(s,'wp1_proof','local');
