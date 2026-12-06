const $=id=>document.getElementById(id);let session,previous='',businesses=[],selectionRevision=0,ready=false;const pending=new Map(),inFlight=new Set(),faultModes=new Map();
const api=async(url,body,bound=session)=>{const r=await fetch(url,{method:body?'POST':'GET',credentials:'same-origin',headers:{...(body?{'Content-Type':'application/json'}:{}),...(bound?{'x-local-session':bound.token}:{})},...(body?{body:JSON.stringify(body)}:{})});const v=await r.json();if(!r.ok)throw Error(v.error||'Solicitud retenida');return v;};
const date=s=>new Intl.DateTimeFormat('es-MX',{timeZone:businesses.find(b=>b.id===session?.businessId)?.timeZone??'America/Mexico_City',weekday:'short',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}).format(new Date(s));
function node(tag,text,cls){const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e;}
function interactive(bound){return ready&&session===bound;}
function setReady(value){
 ready=value;
 for(const control of [$('message'),$('composer').querySelector('button'),$('failure')])control.disabled=!value;
}
function clearView(status){
 setReady(false);
 previous='';
 $('business-name').textContent='Tu cita';
 $('message').value='';
 for(const id of ['messages','calendar','attention','appointment-detail','management-status'])$(id)?.replaceChildren();
 $('appointment-detail').hidden=true;
 if($('management-status'))$('management-status').hidden=true;
 $('failure').value='NONE';
 $('failure').closest('details').open=false;
 $('status').textContent=status;
}
function storedPending(){
 try{return JSON.parse(sessionStorage.getItem('nukmiris-pending'));}catch{return null;}
}
async function send(bound,payload,requestId=crypto.randomUUID()){
 if(!interactive(bound))return;
 if(payload.kind==='TEXT'&&!payload.value.trim()){$('status').textContent='Escribe un mensaje para continuar.';return;}
 const existing=pending.get(bound.token);
 if(existing&&(existing.requestId!==requestId||inFlight.has(existing)))return;
 const record=existing??{payload,requestId};
 pending.set(bound.token,record);
 inFlight.add(record);
 sessionStorage.setItem('nukmiris-pending',JSON.stringify({session:{token:bound.token,businessId:bound.businessId,subject:bound.subject},...record}));
 $('status').textContent='Enviando…';
 try{
  await api('/api/message',record,bound);
  pending.delete(bound.token);
  const saved=storedPending();
  if(saved?.session?.token===bound.token&&saved.requestId===requestId)sessionStorage.removeItem('nukmiris-pending');
  if(interactive(bound)){$('message').value='';await refresh(bound);}
 }catch(e){
  if(interactive(bound))$('status').textContent='Solicitud pendiente: '+e.message+' · Reintenta Enviar para conservar su identidad.';
 }finally{inFlight.delete(record);}
}
function render(state,bound){
 const {serverNow,...stable}=state,signature=JSON.stringify(stable);if(signature===previous){for(const button of document.querySelectorAll('[data-expires]'))if(Date.parse(button.dataset.expires)<=Date.parse(serverNow))button.disabled=true;return;}previous=signature;const messages=$('messages'),atBottom=messages.scrollHeight-messages.scrollTop-messages.clientHeight<70;messages.replaceChildren();
 const replies=state.replies,allChoices=new Map(replies.flatMap(r=>(r.payload.choices||[]).map(c=>[c.id,c.title]))),current=state.currentRevision;
 for(const input of state.inputs){const value=input.payload.kind==='ACTION'?(allChoices.get(input.payload.value)||'Opción seleccionada'):input.payload.value,m=node('div',null,'message customer');m.append(node('small','CLIENTE'),node('div',value));messages.append(m);
  for(const reply of replies.filter(r=>Number(r.displaySequence??r.sequence)===Number(input.sequence))){const p=reply.payload;
   for(const text of p.precedingTexts||[]){const preceding=node('div',null,'message');preceding.append(node('small','ASISTENTE'),node('div',text));messages.append(preceding);}
   const bubble=node('div',null,'message'+(['CONFIRMED','RESCHEDULED','CANCELLED'].includes(p.outcome)?' confirmed':''));bubble.append(node('small',reply.reminder?'RECORDATORIO · SIMULADO (aceptado; entrega por separado)':'ASISTENTE'),node('div',p.text));
   if(p.choices?.length){const list=p.presentation==='LIST',choices=node(list?'details':'div',null,list?'whatsapp-list':'choices');if(list)choices.append(node('summary',p.outcome==='SERVICES'?'Elegir servicio':p.outcome==='APPOINTMENTS'?'Elegir cita':'Elegir fecha'));const rows=list?node('ul'):choices;
    for(const c of p.choices){const button=node('button',c.title);button.type='button';button.dataset.expires=reply.expiresAt;button.disabled=(reply.reminder?!reply.reminderCurrent:reply.revision!==current)||Date.parse(reply.expiresAt)<=Date.parse(state.serverNow);button.onclick=()=>{if(!interactive(bound)||!button.isConnected)return;button.disabled=true;void send(bound,{kind:'ACTION',value:c.id});};if(list){const row=node('li');row.append(button);rows.append(row);}else rows.append(button);}
    if(list)choices.append(rows);bubble.append(choices);
   }messages.append(bubble);
  }
 }
 if(!state.inputs.length){const welcome=node('div',null,'welcome');welcome.append(node('h2','Hola, ¿agendamos?'),node('p','Escribe cita para ver dos horarios, o menu para el menú principal.'));messages.append(welcome);}
 if(atBottom||state.inputs.length<3)messages.scrollTop=messages.scrollHeight;
 const calendar=$('calendar');calendar.replaceChildren();const names=new Map(businesses.find(b=>b.id===session.businessId).employees.map(e=>[e.id,e.name]));for(const event of state.calendar){const item=node('button',null,'appointment');item.type='button';item.onclick=()=>{if(item.isConnected)void showDetail(bound,event.id);};item.append(node('strong',date(event.start_at)),node('p',(event.service_name?event.service_name+' · ':'')+(event.employee_name||names.get(event.resource_id)||'Equipo')+' · '+Math.round((Date.parse(event.end_at)-Date.parse(event.start_at))/60000)+' min + '+event.buffer_minutes+' min de margen'));calendar.append(item);}if(!state.calendar.length)calendar.append(node('p','Todavía no hay citas. Elige un horario en el chat.'));
 const attention=$('attention');attention.replaceChildren();if(state.supportMessages)attention.append(node('p',state.supportMessages+' mensajes guardados para apoyo. La bandeja y las respuestas del personal aún no están disponibles.'));for(const d of state.diagnostics){attention.append(node('div',d.code+': '+(d.detail.reason||'Operación protegida; consulta su evidencia antes de actuar.'),'incident'));}if(!state.diagnostics.length)attention.append(node('p','Sin incidencias. Recuperación automática activa.'));
 let managementStatus=$('management-status');if(!managementStatus){managementStatus=node('p','','incident');managementStatus.id='management-status';managementStatus.setAttribute('role','status');$('messages').before(managementStatus);}managementStatus.textContent=state.managementNotice??'';managementStatus.hidden=!state.managementNotice;
 $('status').textContent=state.pendingEffects?'Hay una operación protegida o en proceso.':state.inputs.some(i=>i.state!=='DONE')?'Procesando tu mensaje…':'Conectado · solo datos sintéticos';
}
async function showDetail(bound,eventId){if(!interactive(bound))return;try{const d=await api('/api/appointment',{eventId},bound);if(!interactive(bound))return;const panel=$('appointment-detail');panel.replaceChildren(node('h3','Detalle de la cita'));const rows=[['Cliente',d.customerName??'No registrado'],['Contacto sintético',d.syntheticContact??'No registrado'],['WhatsApp',d.whatsappNumber??'Número no registrado'],['Servicio',d.serviceName??d.serviceId??'No registrado'],['Empleado',d.employee??'No registrado'],['Inicio',date(d.startAt)],['Fin',date(d.endAt)],['Duración',d.durationMinutes+' min'],['Margen',d.bufferMinutes+' min'],['Estado',d.status??'Sin vínculo de reserva'],['Origen',d.bookingSource??'No registrado']];for(const [label,value]of rows)panel.append(node('p',label+': '+value));const close=node('button','Cerrar detalle');close.type='button';close.onclick=()=>{panel.hidden=true;};panel.append(close);panel.hidden=false;}catch(e){if(interactive(bound))$('status').textContent='No se pudo consultar el detalle.';}}
async function refresh(bound=session){
 if(!bound||session!==bound)return;
 const request=++bound.snapshotRequest;
 try{
  const state=await api('/api/state',undefined,bound);
  if(session!==bound||request<bound.snapshotApplied)return;
  if(state.businessId!==bound.businessId||state.subject!==bound.subject)throw Error('session_scope_mismatch');
  bound.snapshotApplied=request;
  $('business-name').textContent=businesses.find(b=>b.id===bound.businessId).title;
  render(state,bound);
  if(!ready)$('failure').value=faultModes.get(bound.businessId)??'NONE';
  setReady(true);
  if(bound.recoverPending){
   bound.recoverPending=false;
   const retry=pending.get(bound.token);
   if(retry)void send(bound,retry.payload,retry.requestId);
  }
 }catch{
  if(session!==bound||request<bound.snapshotApplied)return;
  bound.snapshotApplied=request;
  clearView('Sin conexión. Reintentando…');
 }
}
async function change(recoverPending=false){
 const revision=++selectionRevision,businessId=$('business').value,persona=$('persona').value;
 session=undefined;
 clearView('Cargando conversación…');
 try{
  const created=await api('/api/session',{businessId,persona});
  if(revision!==selectionRevision)return;
  if(created.businessId!==businessId)throw Error('session_scope_mismatch');
  const saved=storedPending();
  if(saved?.session?.token===created.token&&!pending.has(created.token)){
   pending.set(created.token,{payload:saved.payload,requestId:saved.requestId});
  }
  const bound={...created,snapshotRequest:0,snapshotApplied:0,recoverPending};
  session=bound;
  sessionStorage.setItem('nukmiris-session',JSON.stringify({businessId,persona}));
  await refresh(bound);
 }catch{
  if(revision===selectionRevision)clearView('No se pudo abrir la conversación. Vuelve a elegir el negocio o la conversación.');
 }
}
$('composer').addEventListener('submit',e=>{
 e.preventDefault();
 const bound=session;
 if(!bound||!interactive(bound))return;
 const retry=pending.get(bound.token);
 void send(bound,retry?.payload??{kind:'TEXT',value:$('message').value},retry?.requestId);
});
$('business').onchange=()=>void change();
$('persona').onchange=()=>void change();
$('failure').onchange=async()=>{
 const bound=session;
 if(!bound||!interactive(bound))return;
 try{
  const {mode}=await api('/api/fault',{mode:$('failure').value},bound);
  faultModes.set(bound.businessId,mode);
 }
 catch(e){if(interactive(bound))$('status').textContent=e.message;}
};
(async()=>{
 setReady(false);
 try{
  const token=location.hash.slice(1);
  if(token){await api('/api/auth',{token});history.replaceState(null,'','/');}
  businesses=(await api('/api/businesses')).businesses;
  for(const b of businesses){const o=node('option',b.title);o.value=b.id;$('business').append(o);}
  try{
   const saved=JSON.parse(sessionStorage.getItem('nukmiris-session'));
   if(saved&&businesses.some(b=>b.id===saved.businessId)){$('business').value=saved.businessId;$('persona').value=saved.persona;}
  }catch{}
  await change(true);
  setInterval(()=>void refresh(),750);
 }catch(e){clearView('Abre la URL privada que imprime npm.cmd run demo:book. '+e.message);}
})();
