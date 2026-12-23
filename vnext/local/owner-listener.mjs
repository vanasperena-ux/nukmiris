import {validBusiness} from './business.mjs';
import http from 'node:http';
import {readFile} from 'node:fs/promises';
import {deliver,verifyGoogle} from './synthetic-identity.mjs';
import {randomUUID,createHmac} from 'node:crypto';
import pg from 'pg';
import {authPassword,proofPassword,hashPassword,normalize,secret,digest,passwordCandidate,lockCredentials} from './owner-security.mjs';

const assets=new Map([
  ['/','index.html'],['/fragment.js','fragment.js'],['/app.js','app.js'],['/access.js','access.js'],['/es.js','es.js'],['/style.css','style.css'],
  ['/views.js','../web/views.js'],['/base.css','../web/owner.css'],
  ['/manifest.webmanifest','manifest.webmanifest'],['/icon.svg','icon.svg'],['/192.png','192.png'],['/512.png','512.png']
]);
const types={html:'text/html',css:'text/css',js:'text/javascript',webmanifest:'application/manifest+json',svg:'image/svg+xml',png:'image/png'};
export const inventory={
  public:[...Array.from(assets.keys(),path=>'GET '+path),'POST /app/login','POST /app/register',
    'POST /app/recover','POST /app/reset-start','POST /app/reset','POST /app/google-start','POST /app/google-finish'],
  session:['GET /app/me','POST /app/logout','POST /app/join','GET /app/request-status'],
  bound:['POST /app/link-start','POST /app/link-finish','POST /app/unlink'],
  employee:['GET /app/assigned','POST /app/assigned'],
  owner:['GET /app/catalog','POST /app/save','GET /app/appointments','GET /app/consent','POST /app/consent',
    'GET /app/team','POST /app/team','GET /app/business','POST /app/business']
};
const routes=new Set(Object.values(inventory).flat());
const cookieValue=(req,name)=>{
  const all=(req.headers.cookie??'').split(';').map(s=>s.trim()).filter(s=>s.startsWith(name+'='));
  if(all.length>1)throw Error('ambiguous_cookie');
  const value=all[0]?.slice(name.length+1);
  return typeof value==='string'&&/^[a-f0-9]{64}$/.test(value)?value:null;
};
const csrf=t=>createHmac('sha256',t).update('owner-csrf').digest('hex');
const attrs='; Path=/app/; HttpOnly; SameSite=Strict; Max-Age=';
const validSecret=value=>typeof value==='string'&&/^[a-f0-9]{64}$/.test(value);
const validId=value=>typeof value==='string'&&/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(value);
const exact=(o,...fields)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===fields.length&&fields.every(f=>Object.hasOwn(o,f));
async function payload(req){
  const chunks=[];
  let bytes=0;
  for await(const chunk of req){
    bytes+=chunk.length;
    if(bytes>16384)throw Error('body_limit');
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString());
}

// The fixture router and its HMAC grants have no entry point here.
export async function listenOwner(s,{profile,app}){
  const port=s.application.ownerPort,host='localhost:'+port;
  const cookie='nm_app_'+s.id,flow='nm_flow_'+s.id;
  const createPool=(user,password)=>{
    const pool=new pg.Pool({host:'127.0.0.1',port:s.port,database:s.database,user,
      password,ssl:false,max:6,connectionTimeoutMillis:3000,statement_timeout:5000});
    const unavailable=()=>console.error('owner_database_unavailable');
    pool.on('connect',client=>client.on('error',unavailable));
    pool.on('error',unavailable);
    return pool;
  };
  const pool=createPool('wp1_auth',authPassword(s)),proof=createPool('wp1_proof',proofPassword(s));
  let attempts=[],busy=false;
  const buckets=new Map();
  function allow(key,limit){
    const now=Date.now();
    for(const [name,b] of buckets)if(b.until<=now)buckets.delete(name);
    if(!buckets.has(key))buckets.set(key,{until:now+60000,n:0});
    return ++buckets.get(key).n<=limit;
  }
  const server=http.createServer({requestTimeout:10000,headersTimeout:8000},(req,res)=>{
    res.setHeader('Cache-Control','no-store');
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('Referrer-Policy','no-referrer');
    res.setHeader('Cross-Origin-Resource-Policy','same-origin');
    res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; img-src 'self'; manifest-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
    const json=(status,body={})=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(body));};
    async function serve(){
      if(req.headers.host!==host)return json(403);
      const route=req.method+' '+req.url;
      if(!routes.has(route))return json(404);
      if(assets.has(req.url)){
        const file=assets.get(req.url);
        const data=await readFile(new URL('./owner/'+file,import.meta.url));
        res.writeHead(200,{'Content-Type':types[file.split('.').at(-1)]+'; charset=utf-8'});
        return res.end(data);
      }
      if(req.headers['x-local-session']||req.headers['x-owner-session']||req.headers['x-nukmiris-control'])return json(403);
      if(req.headers['sec-fetch-site']&&req.headers['sec-fetch-site']!=='same-origin')return json(403);
      if(req.method==='POST'&&(req.headers.origin!=='http://'+host||req.headers['content-type']!=='application/json'))return json(403);
      let token;
      try{token=cookieValue(req,cookie);}catch{return json(401);}
      const ticket=token?digest(token):null;
      const session=inventory.session.includes(route);
      const needsAuth=!inventory.public.includes(route);
      if(needsAuth&&!ticket)return json(401);
      if(needsAuth&&route!=='GET /app/me'&&req.headers['x-app-csrf']!==csrf(token))return json(403);
      const body=req.method==='POST'?await payload(req):null;
      const action=req.url.slice(5);
      const link=action.startsWith('link-');
      if(inventory.bound.includes(route)&&
         !(await pool.query('SELECT role FROM auth.resolve($1)',[ticket])).rowCount)return json(403);
      const limited=!needsAuth||link||action==='unlink'||action==='join';
      if(limited&&!allow('source:'+req.socket.remoteAddress,60))return json(429);
      const expensive=['login','register','reset','link-finish','unlink'].includes(action);
      if(expensive){
        attempts=attempts.filter(at=>at>Date.now()-60000);
        if(busy||attempts.length>=10)return json(429);
        attempts.push(Date.now());
        busy=true;
      }
      let db,committed=false;
      try{
        let candidate,oneUse,browser;
        if(action==='recover'){
          if(!exact(body,'email'))return json(400);
          const email=normalize(body.email);
          if(allow('recover:'+email,3))await deliver(proof,email);
          return json(200,{accepted:true});
        }
        if(action==='reset-start'){
          if(!exact(body))return json(400);
          const challenge=secret();
          res.setHeader('Set-Cookie',flow+'='+challenge+attrs+300);
          return json(200,{challenge:csrf(challenge)});
        }
        if(action==='reset'){
          browser=cookieValue(req,flow);
          if(!browser||!exact(body,'token','password','challenge')||!validSecret(body.token)||
             body.challenge!==csrf(browser))return json(403);
          candidate=await hashPassword(body.password);
        }
        if(action==='register'){
          if(!exact(body,'email','password'))return json(400);
          const encoded=await hashPassword(body.password);
          try{await pool.query('SELECT auth.register($1,$2)',[normalize(body.email),encoded]);}
          catch(e){if(e.code!=='23505')throw e;}
          attempts.pop();
          return json(200,{accepted:true});
        }
        if(action==='login'||action==='unlink'||action==='link-finish'){
          const fields=action==='link-finish'?['id','email','password']:['email','password'];
          if(!exact(body,...fields))return json(400);
          const parameters=(await pool.query('SELECT auth.lookup($1) v',[normalize(body.email)])).rows[0].v;
          candidate=await passwordCandidate(body.password,parameters);
          if(!candidate)return json(401);
        }
        if(action==='google-start'||action==='link-start'){
          if(!exact(body))return json(400);
          const id=randomUUID(),challenge=secret();
          await proof.query('SELECT auth.begin_google($1,$2,$3)',[id,digest(challenge),link?ticket:null]);
          res.setHeader('Set-Cookie',flow+'='+challenge+attrs+300);
          return json(200,{id});
        }
        if(action==='google-finish'||action==='link-finish'){
          browser=cookieValue(req,flow);
          if(!browser||(!link&&!exact(body,'id'))||!validId(body.id))return json(400);
          oneUse=await verifyGoogle(proof,s,body.id,browser,link?ticket:null);
          if(!oneUse)return json(400);
        }
        db=await pool.connect();
        await db.query('BEGIN');
        // Binding replaces a ticket. Serialize it with account-wide revocations
        // before taking the session lock so a replacement cannot escape a purge.
        if(expensive||oneUse||action==='join')await lockCredentials(db);
        const scalar=async(sql,params)=>(await db.query('SELECT auth.'+sql+' v',params)).rows[0].v;
        const fresh=secret(),cookies=[];
        const rotate=(seconds=2592000)=>{
          cookies.push(cookie+'='+fresh+attrs+seconds);
          return {csrf:csrf(fresh)};
        };
        let result,userBusiness;
        if(action==='login'||oneUse){
          const ok=oneUse?await scalar('finish_google($1,$2,$3,$4,$5,$6)',
            [body.id,digest(browser),oneUse,link?ticket:null,candidate??null,digest(fresh)]):
            await scalar('issue($1,$2,$3)',[normalize(body.email),candidate,digest(fresh)]);
          if(!ok)return json(401);
          if(ticket)await db.query('SELECT auth.revoke($1)',[ticket]);
          if(oneUse)cookies.push(flow+'='+attrs+0);
          if(link){cookies.push(cookie+'='+attrs+0);result={signedOut:true};}
          else result=rotate();
        }else if(action==='reset'){
          if(!await scalar('reset_password($1,$2)',[digest(body.token),candidate]))return json(400);
          cookies.push(flow+'='+attrs+0);
          result={reset:true};
        }else{
          // Keep the resolved session row locked through the scoped operation.
          const user=(await db.query('SELECT * FROM auth.current_session($1)',[ticket])).rows[0];
          if(!user)return json(401);
          const businessId=user.business;userBusiness=businessId;
          const p=profile.scopes.find(x=>x.businessId===businessId);
          if(user.role&&!p)return json(403);
          if(!session&&!user.role)return json(403);
          if(inventory.owner.includes(route)&&user.role!=='OWNER')return json(403);
          if(inventory.employee.includes(route)&&user.role!=='EMPLOYEE')return json(403);
          const catalog=user.role==='OWNER'?app.ownerCatalog(businessId):null;
          const reminders=user.role==='OWNER'?app.ownerReminders(businessId):null;
          switch(route){
            case 'GET /app/me':
              result={role:user.role??'UNBOUND',csrf:csrf(token),...await scalar('my_access($1)',[ticket])};
              if(p)Object.assign(result,{businessId,title:p.title,timeZone:p.config.timeZone,membership:user.membership});
              break;
            case 'POST /app/logout':
              await db.query('SELECT auth.revoke($1)',[ticket]);
              cookies.push(cookie+'='+attrs+0);
              result={signedOut:true};
              break;
            case 'GET /app/request-status':
              result=await scalar('my_access($1)',[ticket]);
              break;
            case 'POST /app/join':
              if(exact(body,'token')&&validSecret(body.token)){
                await scalar('redeem($1,$2)',[ticket,digest(body.token)]);
                result={pending:true};
              }else if(exact(body,'membership')&&validId(body.membership)){
                result=rotate(await scalar('bind($1,$2,$3)',[ticket,body.membership,digest(fresh)]));
              }else return json(400);
              break;
            case 'POST /app/unlink':
              await scalar('unlink_google($1,$2)',[ticket,candidate]);
              cookies.push(cookie+'='+attrs+0);
              result={signedOut:true};
              break;
            case 'GET /app/business':
            case 'POST /app/business': {
              if(req.method==='POST'&&!validBusiness(body))return json(400);
              result=await scalar('business($1,$2)',[ticket,body]);
              if(!result.details.name)result.details.name=p.title;
              break;
            }
            case 'POST /app/assigned':
              if(!(exact(body,'page')||(exact(body,'page','history')&&typeof body.history==='boolean'))||
                 !Number.isSafeInteger(body.page)||body.page<0)return json(400);
              result={appointments:await scalar('staff_page($1,$2,$3)',[ticket,body.page,body.history??false])};
              break;
            case 'GET /app/assigned':
              result={appointments:await scalar('assigned($1)',[ticket])};
              break;
            case 'GET /app/team':
              result={team:await scalar('team($1)',[ticket])};
              break;
            case 'POST /app/team': {
              if(!exact(body,'employee','action','reference')||!validId(body.employee))return json(400);
              const invite=body.action==='invite';
              if(invite?body.reference!==null:!validId(body.reference))return json(400);
              const code=invite?secret():null;
              await scalar('staff_change($1,$2,$3,$4,$5)',[ticket,body.employee,body.action,body.reference,code?digest(code):null]);
              result=invite?{link:'http://'+host+'/#join='+code}:{updated:true};
              break;
            }
            case 'GET /app/catalog':
              result={businessId,...await catalog.load()};
              break;
            case 'POST /app/save':
              if(!exact(body,'requestId','expected','kind','value'))return json(400);
              result={revision:await catalog.save(body.requestId,body.expected,body.kind,body.value)};
              break;
            case 'GET /app/appointments':
              result={businessId,appointments:await catalog.appointments(),now:await reminders.now()};
              break;
            case 'GET /app/consent':
              result={customers:(await reminders.activity()).customers};
              break;
            case 'POST /app/consent': {
              const grant=body?.action==='grant';
              if(!(grant?exact(body,'requestId','subject','action','affirmed','wording')&&body.affirmed===true&&typeof body.wording==='string':
                body?.action==='withdraw'&&exact(body,'requestId','subject','action')))return json(400);
              const {customers}=await reminders.activity();
              if(!customers.some(c=>c.subject===body.subject))return json(403);
              if(grant)await reminders.grant(body.requestId,body.subject,'SYNTHETIC_OWNER_EVIDENCE',body.wording);
              else await reminders.withdraw(body.requestId,body.subject);
              result={recorded:true};
              break;
            }
            default:return json(404);
          }
        }
        await db.query('COMMIT');
        if(route==='POST /app/business'){
          const scope=profile.scopes.find(x=>x.businessId===userBusiness);
          scope.config.timeZone=result.timeZone;
          scope.title=result.details.name;
        }
        committed=true;
        if(expensive)attempts.pop();
        if(cookies.length)res.setHeader('Set-Cookie',cookies);
        return json(200,result);
      }finally{
        if(expensive)busy=false;
        if(db)try{if(!committed)await db.query('ROLLBACK');db.release();}catch{db.release(true);}
      }
    }
    serve().catch(e=>{if(!res.headersSent)json(e.code==='P7601'?409:400);else res.end();});
  });
  try{await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(port,'127.0.0.1',resolve);});}
  catch(e){await Promise.all([pool.end(),proof.end()]);throw e;}
  return async()=>{await new Promise(resolve=>server.close(resolve));await Promise.all([pool.end(),proof.end()]);};
}
