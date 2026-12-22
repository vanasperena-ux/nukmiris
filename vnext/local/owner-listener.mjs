import http from 'node:http';
import {readFile} from 'node:fs/promises';
import {createHmac} from 'node:crypto';
import pg from 'pg';
import {authPassword,normalize,secret,digest,passwordCandidate,lockCredentials} from './owner-security.mjs';

const assets=new Map([
  ['/','index.html'],['/app.js','app.js'],['/es.js','es.js'],['/style.css','style.css'],
  ['/views.js','../web/views.js'],['/base.css','../web/owner.css'],
  ['/manifest.webmanifest','manifest.webmanifest'],['/icon.svg','icon.svg'],['/192.png','192.png'],['/512.png','512.png']
]);
const types={html:'text/html',css:'text/css',js:'text/javascript',webmanifest:'application/manifest+json',svg:'image/svg+xml',png:'image/png'};
export const inventory={
  public:[...Array.from(assets.keys(),path=>'GET '+path),'POST /app/login'],
  owner:['GET /app/me','POST /app/logout','GET /app/catalog','POST /app/save','GET /app/appointments','GET /app/consent','POST /app/consent']
};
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
  const cookie='nm_app_'+s.id,attrs='; Path=/app/; HttpOnly; SameSite=Strict; Max-Age=2592000';
  const pool=new pg.Pool({host:'127.0.0.1',port:s.port,database:s.database,user:'wp1_auth',
    password:authPassword(s),ssl:false,max:6,connectionTimeoutMillis:3000,statement_timeout:5000});
  // Idle transaction expiry can also disconnect a checked-out client
  // while tenant work is running. Its next query will reject.
  const unavailable=()=>console.error('owner_database_unavailable');
  pool.on('connect',client=>client.on('error',unavailable));
  pool.on('error',unavailable);
  // Only loopback clients. Bound the global work queue and failed attempts per minute.
  let attempts=[],busy=false;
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
      if(!inventory.owner.includes(route)&&!inventory.public.includes(route))return json(404);
      if(assets.has(req.url)){
        const file=assets.get(req.url);
        const data=await readFile(new URL('./owner/'+file,import.meta.url));
        res.writeHead(200,{'Content-Type':types[file.split('.').at(-1)]+'; charset=utf-8'});
        return res.end(data);
      }
      if(req.headers['x-local-session']||req.headers['x-owner-session']||req.headers['x-nukmiris-control'])return json(403);
      if(req.headers['sec-fetch-site']&&req.headers['sec-fetch-site']!=='same-origin')return json(403);
      if(req.method==='POST'&&(req.headers.origin!=='http://'+host||req.headers['content-type']!=='application/json'))return json(403);
      const raw=(req.headers.cookie??'').split(';').map(x=>x.trim()).filter(x=>x.startsWith(cookie+'='));
      const token=raw.length===1?raw[0].slice(cookie.length+1):'';
      const ticket=/^[a-f0-9]{64}$/.test(token)?digest(token):null;
      const csrf=t=>createHmac('sha256',t).update('owner-csrf').digest('hex');
      if(route==='POST /app/login'){
        const body=await payload(req);
        if(!exact(body,'email','password'))return json(400);
        attempts=attempts.filter(at=>at>Date.now()-60000);
        if(busy||attempts.length>=10)return json(429);
        attempts.push(Date.now());
        busy=true;
        try{
          const email=normalize(body.email);
          const parameters=(await pool.query('SELECT auth.lookup($1) v',[email])).rows[0].v;
          const candidate=await passwordCandidate(body.password,parameters);
          if(!candidate)return json(401);
          const fresh=secret();
          const db=await pool.connect();
          try{
            await db.query('BEGIN');
            await lockCredentials(db);
            const issued=(await db.query('SELECT auth.issue($1,$2,$3) ok',[email,candidate,digest(fresh)])).rows[0].ok;
            if(!issued){await db.query('ROLLBACK');return json(401);}
            if(ticket)await db.query('SELECT auth.revoke($1)',[ticket]);
            await db.query('COMMIT');
          }catch(e){await db.query('ROLLBACK');throw e;}
          finally{db.release();}
          attempts.pop();
          res.setHeader('Set-Cookie',cookie+'='+fresh+attrs);
          return json(200,{csrf:csrf(fresh)});
        }finally{busy=false;}
      }
      if(!ticket)return json(401);
      // Bind all operations to the current page session, even across account changes in other tabs.
      if(route!=='GET /app/me'&&req.headers['x-app-csrf']!==csrf(token))return json(403);
      const body=req.method==='POST'?await payload(req):null;
      const db=await pool.connect();
      let committed=false;
      try{
        await db.query('BEGIN');
        // Lock this session until the scoped operation finishes. Revocation waits for prior work.
        const user=(await db.query('SELECT * FROM auth.resolve($1)',[ticket])).rows[0];
        if(user?.role!=='OWNER')return json(401);
        const businessId=user.business;
        const p=profile.scopes.find(x=>x.businessId===businessId);
        if(!p)return json(403);
        const catalog=app.ownerCatalog(businessId),reminders=app.ownerReminders(businessId);
        let result;
        switch(route){
          case 'GET /app/me':
            result={businessId,title:p.title,timeZone:p.config.timeZone,csrf:csrf(token)};
            break;
          case 'POST /app/logout':
            await db.query('SELECT auth.revoke($1)',[ticket]);
            res.setHeader('Set-Cookie',cookie+'=; Path=/app/; HttpOnly; SameSite=Strict; Max-Age=0');
            result={signedOut:true};
            break;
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
        await db.query('COMMIT');
        committed=true;
        return json(200,result);
      }finally{
        try{if(!committed)await db.query('ROLLBACK');db.release();}catch{db.release(true);}
      }
    }
    serve().catch(e=>{if(!res.headersSent)json(e.code==='P7601'?409:400);else res.end();});
  });
  try{await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(port,'127.0.0.1',resolve);});}
  catch(e){await pool.end();throw e;}
  return async()=>{await new Promise(resolve=>server.close(resolve));await pool.end();};
}
