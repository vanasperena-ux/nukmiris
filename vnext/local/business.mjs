// Data only. Never fetch contact links or load provider assets.
export function validBusiness(body){
  const keys=['version','details','timeZone','hours','currency','step'];
  if(!body||Object.keys(body).length!==keys.length||!keys.every(k=>Object.hasOwn(body,k)))return false;
  const {version,details,timeZone,hours,currency,step}=body;
  if(!Number.isSafeInteger(version)||!Number.isInteger(step)||typeof timeZone!=='string'||
     !/^(UTC|[A-Za-z_+-]+\/[A-Za-z0-9_+/-]+)$/.test(timeZone)||
     !Intl.supportedValuesOf('currency').includes(currency)||!hours||typeof hours!=='object'||Array.isArray(hours))return false;
  new Intl.DateTimeFormat('es',{timeZone});
  const limits={name:120,category:100,address:350,logo:500,map:500,website:500,phone:30,whatsapp:30,email:254};
  if(!details||typeof details.name!=='string'||!details.name.trim())return false;
  for(const [key,v] of Object.entries(details)){
    if(!Object.hasOwn(limits,key)||typeof v!=='string'||v.length>limits[key]||v!==v.trim()||/[\x00-\x1f]/.test(v))return false;
    if(!v)continue;
    if(['map','logo','website'].includes(key)){
      const u=new URL(v);
      if(u.protocol!=='https:'||u.username||u.password)return false;
      if(key==='map'&&!/^(?:(?:maps|www)\.)?google\.com(?:\.mx)?$|^maps\.app\.goo\.gl$/.test(u.hostname))return false;
    }
    if(key==='email'&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v))return false;
    if(['phone','whatsapp'].includes(key)&&!/^\+?\d{7,15}$/.test(v))return false;
  }
  return true;
}
