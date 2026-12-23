// Synthetic sign-in, staff and operator boundaries. No persistent client credentials.
let activeLink=takeLink();
const accessMessage=text=>{$('access-result').textContent=text;};
function actionButton(text,work,id){
  const button=node('button',text);
  button.type='button';
  if(id)button.id=id;
  button.onclick=async()=>{
    button.disabled=true;
    accessMessage('');
    try{await work();}
    catch(e){accessMessage(e.message);}
    finally{button.disabled=false;}
  };
  return button;
}
function closeFlow(){
  $('access-flow').replaceChildren();
  $('access-flow').hidden=true;
  accessMessage('');
}
function formFlow(title,fields,label,work){
  closeFlow();
  const box=$('access-flow'),form=node('form');
  form.method='post';
  form.append(node('h2',title));
  const inputs={};
  for(const field of fields){
    const email=field==='email';
    const input=node('input');
    input.id='flow-'+field;
    input.type=email?'email':'password';
    input.autocomplete=email?'username':field==='newPassword'?'new-password':'current-password';
    input.required=true;
    if(!email)input.minLength=15;
    input.maxLength=email?254:256;
    const caption=node('label',email?'Correo electrónico':field==='newPassword'?'Nueva contraseña (15–256 caracteres)':'Contraseña actual');
    caption.append(input);form.append(caption);
    inputs[field]=input;
  }
  const submit=node('button',label);
  submit.type='submit';
  submit.id='flow-submit';
  form.append(submit,actionButton('Cancelar',()=>{activeLink=null;closeFlow();displayLink();}));
  form.onsubmit=async e=>{
    e.preventDefault();
    if(submit.disabled)return;
    submit.disabled=true;
    const body={};
    for(const [name,input] of Object.entries(inputs)){
      body[name==='newPassword'?'password':name]=input.value;
      if(input.type==='password')input.value='';
    }
    try{await work(body);}
    catch(e){accessMessage(e.message);}
    finally{submit.disabled=false;}
  };
  box.append(form);box.hidden=false;
  (form.querySelector('input')??submit).focus();
  box.scrollIntoView({block:'center'});
  return form;
}
function displayLink(){
  const box=$('capability');
  box.replaceChildren();
  box.hidden=!activeLink;
  if(!activeLink)return;
  if(activeLink.kind==='invalid'){box.textContent='El enlace no es válido.';return;}
  if(activeLink.kind==='reset'){
    box.append(actionButton('Cambiar mi contraseña',()=>{
      formFlow('Recuperar mi cuenta',['newPassword'],'Cambiar contraseña',async body=>{
        const {challenge}=await api('/app/reset-start',{},null);
        const token=activeLink?.token;
        activeLink=null;
        closeFlow();displayLink();
        await api('/app/reset',{...body,challenge,token},null);
        if(owner)location.replace('/');
        else accessMessage('Contraseña actualizada. Inicia sesión de nuevo.');
      });
    },'reset-open'));
  }else if(!owner){
    box.textContent='Inicia sesión o crea tu cuenta para solicitar acceso al equipo.';
  }else{
    box.append(actionButton('Solicitar acceso al equipo',async()=>{
      const token=activeLink.token;
      activeLink=null;
      displayLink();
      await api('/app/join',{token});
      await accessPanel($(owner.role==='OWNER'?'owner-access':'membership'));
      accessMessage('Solicitud enviada. Espera la aprobación del negocio.');
    },'join-request'));
  }
}
window.addEventListener('identity-link',()=>{closeFlow();activeLink=takeLink();displayLink();});
window.addEventListener('pagehide',()=>{activeLink=null;closeFlow();$('invitation').replaceChildren();});

$('register').onclick=()=>formFlow('Crear cuenta de empleado',['email','newPassword'],'Crear cuenta',async body=>{
  await api('/app/register',body,null);
  closeFlow();
  $('email').value=body.email;
  $('password').focus();
  accessMessage('Inicia sesión con tu contraseña. Para entrar al negocio necesitas una invitación y aprobación.');
});
$('recover').onclick=()=>formFlow('Recuperar contraseña',['email'],'Solicitar enlace',async body=>{
  await api('/app/recover',body,null);
  closeFlow();
  accessMessage('Si existe una cuenta con contraseña, el enlace estará en el buzón de prueba durante 15 minutos.');
});
async function google(link){
  const path=link?'/app/link-':'/app/google-',bound=link?owner:null;
  const {id}=await api(path+'start',{},bound);
  const form=formFlow('Google · Simulación local',link?['email','password']:[],'Completar verificación',async body=>{
    await api(path+'finish',{id,...body},bound);
    if(link)location.replace('/');
    else await enter();
  });
  const code=node('code',id);code.id='challenge-id';
  const description=node('p','Solicita la aprobación del operador local para esta solicitud. Caduca en 5 minutos.');
  description.append(node('br'),code);
  form.querySelector('h2').after(description);
}
$('google-login').onclick=()=>google(false).catch(e=>accessMessage(e.message));

async function accessPanel(container){
  const {choices,requests,linked}=await api('/app/request-status');
  const states={PENDING:'Pendiente de aprobación',APPROVED:'Aprobada',DENIED:'Denegada',REVOKED:'Revocada',SUSPENDED:'Suspendida'};
  container.replaceChildren();
  if(!choices.length&&!requests.length)container.append(node('p','Abre el enlace de invitación que te dio el negocio.'));
  for(const state of requests)container.append(node('p','Solicitud · '+states[state]));
  for(const id of choices){
    const label='Acceso '+id.slice(0,8);
    if(owner.membership===id)container.append(node('strong',label+' · Actual'));
    else container.append(actionButton('Entrar · '+label,async()=>{
      await api('/app/join',{membership:id});
      location.replace('/');
    }));
  }
  container.append(actionButton('Consultar solicitudes',()=>accessPanel(container),'check-requests'));
  if(owner.role==='UNBOUND')return;
  if(!linked)container.append(actionButton('Vincular Google de prueba',()=>google(true),'google-link'));
  else container.append(actionButton('Desvincular Google de prueba',()=>{
    formFlow('Confirma tu cuenta con contraseña',['email','password'],'Desvincular y cerrar sesiones',async body=>{
      await api('/app/unlink',body);
      location.replace('/');
    });
  },'google-unlink'));
}
let assignedRequest=0;
async function assigned(page=0,history=false){
  const current=++assignedRequest;
  const {appointments}=await api('/app/assigned',{page,history});
  if(current!==assignedRequest)return;
  const views=node('div');
  for(const [label,past] of [['Próximas',false],['Historial',true]]){
    const button=actionButton(label,()=>assigned(0,past),past?'past-work':'next-work');
    button.setAttribute('aria-pressed',String(past===history));
    views.append(button);
  }
  const fmt=new Intl.DateTimeFormat('es-MX',{timeZone:owner.timeZone,dateStyle:'medium',timeStyle:'short'});
  $('staff-schedule').hidden=false;
  $('assigned').replaceChildren(views,...appointments.map(a=>card(a.service??'Cita',[
    fmt.format(new Date(a.startAt))+' – '+fmt.format(new Date(a.endAt)),
    a.customer??'Sin nombre','WhatsApp de prueba · '+a.whatsapp,
    ({ACTIVE:'Confirmada',CANCELLED:'Cancelada',PLANNED:'En preparación'})[a.status]
  ])));
  if(page)$('assigned').append(actionButton('Anterior',()=>assigned(page-1,history)));
  if(appointments.length===25)$('assigned').append(actionButton('Siguiente',()=>assigned(page+1,history)));
  if(!appointments.length)$('assigned').append(node('p',history?'No hay citas anteriores en esta página.':'No hay citas próximas en esta página.'));
}
async function teamAccess(){
  const {team}=await api('/app/team');
  const cards=team.map(e=>{
    const details=[e.active?'Disponible':'Inactivo'];
    const identity=e.identity?(e.issuer==='local'?'Correo no verificado (simulación) · ':'Google de prueba · ')+e.identity:'';
    const when=e.requestedAt?'Solicitud · '+new Date(e.requestedAt).toLocaleString('es-MX',{timeZone:owner.timeZone})+' · '+owner.timeZone:'';
    if(identity)details.push(identity);
    if(when)details.push(when);
    if(e.role==='OWNER')details.push('Propietario');
    if(e.role==='EMPLOYEE')details.push('Acceso '+e.binding.slice(0,8));
    if(e.status==='PENDING')details.push('Acceso solicitado');
    if(e.status==='INVITED')details.push('Invitación vigente');
    const panel=card(e.name,details);
    function add(text,action,reference=null){
      const button=actionButton(text,async()=>{
        if(action!=='invite'&&!confirm((action==='approve'?'Confirma que es la misma persona de la ficha y de sus citas anteriores. ':'')+text+' · '+e.name+(identity?' · '+identity:'')+(when?' · '+when:'')+'?'))return;
        $('invitation').replaceChildren();
        const result=await api('/app/team',{employee:e.employee,action,reference});
        await teamAccess();
        if(result.link){
          const input=node('input');
          input.readOnly=true;input.value=result.link;input.id='join-link';
          const label=node('label','Enlace privado de un solo uso para '+e.name+' · 24 horas');
          label.append(input);
          $('invitation').append(label,actionButton('Seleccionar enlace',()=>{input.focus();input.select();}),
            actionButton('Ocultar',()=>$('invitation').replaceChildren()));
        }else notice('Acceso actualizado.');
      });
      button.dataset.action=action;
      if(['deny','revoke'].includes(action))button.className='danger';
      panel.append(button);
    }
    if(e.active&&e.role!=='OWNER'){
      if(e.role==='EMPLOYEE')add('Revocar acceso','revoke',e.binding);
      else if(e.status==='PENDING'){
        add('Aprobar','approve',e.request);add('Denegar','deny',e.request);
      }else if(e.status==='INVITED')add('Cancelar invitación','cancel',e.request);
      else add('Crear invitación','invite');
    }
    return panel;
  });
  $('team-cards').replaceChildren(...cards);
}
