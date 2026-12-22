// Shared views keep a stable in-memory request ID on transport failure.
// No credentials or private form data in Web Storage.
function saveRetry(){}
let version=0;
async function api(route,body,bound=owner){
  const path=route.replace('/api/owner/','/app/');
  const r=await fetch(path,{
    method:body?'POST':'GET',credentials:'same-origin',
    headers:{...(body?{'Content-Type':'application/json'}:{}),...(bound?{'X-App-CSRF':bound.csrf}:{})},
    body:body?JSON.stringify(body):undefined
  }).catch(()=>{throw Error(es.offline);});
  if(!r.ok){
    if(bound&&[401,403].includes(r.status))location.reload();
    throw Object.assign(Error(r.status===429?es.limited:path==='/app/login'?es.login:es.invalid),{status:r.status});
  }
  return r.json();
}

async function overview(v){
  const data=await api('/app/appointments');
  if(v!==version)return;
  const date=new Intl.DateTimeFormat('es-MX',{timeZone:owner.timeZone,day:'numeric',month:'long',year:'numeric'});
  const now=new Date(data.now);
  $('today').textContent='Hoy · '+date.format(now);
  const active=data.appointments.filter(a=>a.status==='ACTIVE');
  const totals=[active.filter(a=>date.format(new Date(a.startAt))===date.format(now)).length,
    catalog.services.filter(s=>s.active).length,catalog.employees.filter(e=>e.active).length];
  $('summary').replaceChildren(...totals.map((n,i)=>{
    const item=node('div');
    item.append(node('strong',n),node('span',es.labels[i]));
    return item;
  }));
  const fmt=new Intl.DateTimeFormat('es-MX',{timeZone:owner.timeZone,dateStyle:'medium',timeStyle:'short'});
  const next=active.filter(a=>new Date(a.startAt)>now).slice(0,4);
  $('next').replaceChildren(...next.map(a=>card(a.service?.name??'Cita',[
    fmt.format(new Date(a.startAt)),a.customer??'Sin nombre',a.employee??'',
    a.pending?.length?'Cambio pendiente de verificación':''
  ])));
  if(!next.length)$('next').append(node('p',es.none));
}

async function contacts(v){
  const {customers}=await api('/app/consent');
  if(v!==version)return;
  $('contacts').replaceChildren(...customers.map(c=>{
    const panel=card(c.name,[c.subject,c.suppressed?(c.revision?'Permiso retirado':'Sin autorización'):'Autorizado']);
    const button=node('button',c.suppressed?'Registrar permiso':'Retirar permiso');
    const wording=node('textarea'),check=node('input');
    if(c.suppressed){
      const evidence=node('label','¿Cómo recibiste el permiso?');
      wording.maxLength=500;
      evidence.append(wording);
      const label=node('label');
      label.className='check';
      check.type='checkbox';
      label.append(check,node('span',es.consent));
      panel.append(evidence,label);
    }
    button.onclick=async()=>{
      if(c.suppressed&&(!check.checked||!wording.value.trim()))return notice(es.consent+' Describe cómo lo recibiste.',true);
      if(!c.suppressed&&!confirm('¿Retirar el permiso de '+c.name+'?'))return;
      button.disabled=true;
      try{
        await api('/app/consent',{requestId:crypto.randomUUID(),subject:c.subject,
          ...(c.suppressed?{action:'grant',affirmed:true,wording:wording.value.trim()}:{action:'withdraw'})});
        await contacts(v);
        notice(es.saved);
      }catch(e){notice(e.message,true);await contacts(v).catch(()=>{});}
    };
    panel.append(button);
    return panel;
  }));
  if(!customers.length)$('contacts').append(node('p',es.empty));
}

async function show(tab){
  const current=++version;
  $('invitation').replaceChildren();
  closeFlow();
  notice('');
  for(const section of document.querySelectorAll('#workspace > section'))section.hidden=section.id!==tab;
  const selected=['services','employees'].includes(tab)?'more':tab;
  for(const b of document.querySelectorAll('nav button')){
    b.classList.toggle('active',b.dataset.tab===selected);
    if(b.dataset.tab===selected)b.setAttribute('aria-current','page');
    else b.removeAttribute('aria-current');
  }
  scrollTo(0,0);
  try{
    if(tab==='home'){await refresh();await overview(current);}
    if(tab==='appointments')await appointments();
    if(tab==='team')await teamAccess();
    if(tab==='identity')await accessPanel($('owner-access'));
    if(tab==='clients')await contacts(current);
    if(tab==='services'||tab==='employees')await refresh();
  }catch(e){notice(e.message,true);}
}

async function enter(){
  const me=await api('/app/me',null,null);
  owner=me;
  $('entry').hidden=true;
  $('logout').hidden=false;
  $('title').textContent=me.title??'Mi cuenta';
  closeFlow();
  displayLink();
  if(me.role!=='OWNER'){
    $('personal').hidden=false;
    await accessPanel($('membership'));
    if(me.role==='EMPLOYEE')await assigned();
    return;
  }
  businesses=[{id:me.businessId,timeZone:me.timeZone}];
  $('workspace').hidden=false;
  await show('home');
}
$('login').onsubmit=async e=>{
  e.preventDefault();
  const button=e.currentTarget.querySelector('button');
  button.disabled=true;
  try{
    await api('/app/login',{email:$('email').value.trim(),password:$('password').value},null);
    await enter();
  }catch(error){$('problem').textContent=error.message;}
  finally{button.disabled=false;$('password').value='';}
};
$('logout').onclick=async()=>{
  try{await api('/app/logout',{});location.replace('/');}
  catch(e){notice(e.message,true);}
};
for(const b of document.querySelectorAll('[data-tab]'))b.onclick=()=>show(b.dataset.tab);
$('reload').onclick=()=>show('home');
for(const f of document.forms){
  if(f.id!=='login')new MutationObserver(()=>{
    if(!f.hidden)f.scrollIntoView({block:'start'});
  }).observe(f,{attributes:true,attributeFilter:['hidden']});
}
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload();});
document.addEventListener('visibilitychange',async()=>{
  if(owner&&!document.hidden){
    try{if((await api('/app/me')).csrf!==owner.csrf)location.reload();}
    catch{location.reload();}
  }
});
enter().catch(()=>{
  if(owner){$('access-result').textContent=es.offline;return;}
  $('entry').hidden=false;
  displayLink();
});
