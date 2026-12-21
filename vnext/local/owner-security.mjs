import {createHash,createHmac,randomBytes,scrypt,timingSafeEqual} from 'node:crypto';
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
export async function verify(password,stored){
  const salt=stored?.startsWith(prefix)?Buffer.from(stored.slice(prefix.length).split('$')[0],'base64'):randomBytes(16);
  const valid=typeof password==='string'&&password.length>=15&&password.length<=256;
  const candidate=await hashPassword(valid?password:'invalid synthetic password',salt);
  return valid&&!!stored&&stored.length===candidate.length&&timingSafeEqual(Buffer.from(stored),Buffer.from(candidate));
}

// Serialize the final credential recheck and session rotation with operator changes.
// Acquire before a separate statement so READ COMMITTED sees the winning verifier.
export async function lockCredentials(db){
  await db.query('SELECT pg_advisory_xact_lock(14001,1)');
}
