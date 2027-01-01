// Shared views keep a stable in-memory request ID on transport failure.
// No credentials or private form data in Web Storage.
function saveRetry(){}
function businessTitle(name){
  $('title').textContent=name;
  document.title='N – '+name;
}
let version=0;
async function api(route,body,bound=owner){
  const path=route.replace('/api/owner/','/app/');
  if(body&&['/app/save','/app/consent'].includes(path))notice('Guardando…');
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
  const selected=['services','employees','team','identity','business'].includes(tab)?'more':tab;
  for(const b of document.querySelectorAll('nav button')){
    b.classList.toggle('active',b.dataset.tab===selected);
    if(b.dataset.tab===selected)b.setAttribute('aria-current','page');
    else b.removeAttribute('aria-current');
  }
  scrollTo(0,0);
  try{
    if(tab==='home'){await refresh();await overview(current);}
    if(tab==='appointments')await appointments();
    if(tab==='business')await businessForm(current);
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
  businessTitle(me.title??'Mi cuenta');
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
  const profile=await api('/app/business');
  owner.currency=profile.currency;
  await show(profile.step===3?'home':'business');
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
for(const button of [$('logout'),$('personal-logout')])button.onclick=async()=>{
  button.disabled=true;
  try{
    await api('/app/logout',{});
    ++version;
    owner=null;
    document.title='N – Iniciar sesión';
    document.body.replaceChildren();
    location.replace('/');
  }catch(e){
    button.disabled=false;
    $('access-result').textContent=e.message;
  }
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

// The persisted step belongs to the business. Leaving a form never saves it.
async function businessForm(current){
  const p=await api('/app/business');
  if(current!==version)return;
  const section=$('business'),form=node('form'),fields={},blocks=[];
  const heading=node('h1','Mi negocio');
  section.replaceChildren(heading,form);
  const input=(key,label,value='',type='text')=>{
    const box=node('label',label),field=node('input');
    field.id='biz-'+key;field.type=type;field.value=value;
    box.append(field);form.append(box);fields[key]=field;
    return field;
  };
  form.append(node('h2',p.step===3?'Datos del negocio':p.step===1?'1 de 2 · Datos del negocio':'2 de 2 · Revisa el horario'));
  input('name','Nombre comercial',p.details.name).required=true;
  const zone=input('zone','Zona horaria',p.timeZone);
  zone.required=true;zone.readOnly=p.blocked;
  const options=node('datalist');options.id='zones';zone.setAttribute('list','zones');
  for(const name of ['UTC',...Intl.supportedValuesOf('timeZone')])options.append(node('option',name));
  form.append(options);
  if(p.blocked)form.append(node('p','Hay citas pendientes. No puedes cambiar la zona horaria hasta que terminen o se cancelen.'));
  const currency=input('currency','Moneda (por ejemplo, MXN)',p.currency);
  currency.required=true;currency.maxLength=3;
  if(p.services.length)form.append(node('p','Moneda de los servicios activos: '+p.currency+'. Para cambiarla, desactiva primero los servicios incompatibles. No se convierten precios.'));
  if(p.step!==1){
    form.append(node('h2','Horario de atención'),node('p','Se aplicará a la disponibilidad en la próxima versión. Se conservan los horarios de cada empleado. Deja sin intervalos los días de cierre.'));
    for(const [i,name] of days.entries()){
      const box=node('div'),rows=node('div');
      box.className='day';rows.className='intervals';
      for(const w of p.hours[i+1]??[])interval(rows,w.start,w.end);
      box.append(node('strong',name),rows,actionButton('Agregar intervalo',()=>interval(rows)));
      form.append(box);blocks.push(rows);
    }
    form.append(node('h2','Información opcional'));
    for(const [key,label,type] of [['category','Categoría'],['logo','Logo (URL HTTPS)','url'],['address','Dirección'],
      ['map','Enlace de Google Maps','url'],['phone','Teléfono público','tel'],['email','Correo electrónico','email'],
      ['website','Sitio web','url'],['whatsapp','WhatsApp de integración (separado del teléfono público)','tel']]){
      input(key,label,p.details[key],type);
    }
    form.append(node('p','Usa de 7 a 15 dígitos en los teléfonos. Solo se guardan los datos. No se conecta ningún servicio.'));
  }
  const submit=node('button',['','Guardar y continuar','Finalizar configuración','Guardar'][p.step]);
  submit.type='submit';submit.id='biz-save';
  const message=node('p');message.setAttribute('role','alert');
  form.append(message,submit);
  if(p.step!==3)form.append(actionButton('Continuar después',()=>show('home')));
  form.onsubmit=async event=>{
    event.preventDefault();
    message.className='';
    message.textContent='';
    const details={...p.details};
    for(const [key,f] of Object.entries(fields))if(!['zone','currency'].includes(key))details[key]=f.value.trim();
    const hours=blocks.length?{}:p.hours;
    for(const [i,rows] of blocks.entries()){
      const list=[...rows.children].map(row=>{
        const [a,b]=row.querySelectorAll('input');return {start:a.value,end:b.value};
      });
      if(list.some((w,j)=>w.start>=w.end||(j&&w.start<list[j-1].end))){
        message.className='error';
        message.textContent=days[i]+': revisa el orden y evita que se superpongan los intervalos.';return;
      }
      if(list.length)hours[i+1]=list;
    }
    if(blocks.length&&!Object.keys(hours).length){
      message.className='error';
      message.textContent='Agrega al menos un intervalo.';return;
    }
    submit.disabled=true;message.textContent='Guardando…';
    try{
      const saved=await api('/app/business',{version:p.version,step:Math.min(3,p.step+1),
        details,hours,timeZone:zone.value.trim(),currency:currency.value.trim().toUpperCase()});
      if(!owner)return;
      owner.currency=saved.currency;owner.timeZone=businesses[0].timeZone=saved.timeZone;
      owner.title=saved.details.name;businessTitle(owner.title);
      if(current!==version)return;
      await show(p.step===2?'home':'business');
      notice('Datos guardados.');
    }catch(e){
      message.className='error';
      message.textContent=e.status===409?'Hay cambios recientes. Vuelve a abrir Mi negocio.':
        'No se pudo guardar. Revisa la zona, la moneda, los teléfonos y los enlaces HTTPS.';
    }finally{submit.disabled=false;}
  };
}
