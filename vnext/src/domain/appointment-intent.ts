import {normalizedText} from './classification.js';

/** Accepted v0.8.1 bounded phrase contract. Comparison never edits stored input. */
export type AppointmentIntent='BOOK'|'RESCHEDULE'|'CANCEL';
export interface IntentRecognition {
 intent:AppointmentIntent|'AMBIGUOUS'|'UNKNOWN';matchedPhrase:string|null;
 options?:AppointmentIntent[];attendance?:boolean;needsAppointmentContext?:boolean;
}
type Phrase=string|{phrase:string;generic:true};
const appointment='(?:cita|turno|hora|horario|reserva|reservacion)';
const determiner='(?:(?:una|un|la|el|mi|mis|su|tu) )?(?:(?:nueva|nuevo|otra|otro) )?';
const phrases:Record<AppointmentIntent,readonly Phrase[]>={
 BOOK:[
  '(?:agendar|agendame|reservar|reservame)',
  `(?:hacer|sacar|pedir|programar|programame|apartar|apartame) ${determiner}${appointment}`,
  `(?:quiero|quisiera|necesito|deseo|busco) ${determiner}${appointment}`,
  {phrase:`(?:nueva|otra|nuevo|otro) ${appointment}`,generic:true},
  {phrase:`${appointment} (?:nueva|nuevo)`,generic:true},
  {phrase:'disponibilidad',generic:true},
  '(?:hay|tienen|tienes) (?:(?:un|algun|alguna) )?(?:espacio|lugar|disponibilidad|horarios?)',
 ],
 RESCHEDULE:[
  '(?:reagendar|reagendame|reprogramar|reprogramame)',
  `(?:cambiar|cambiame|mover|mueveme|posponer|adelantar|modificar|pasar) ${determiner}(?:${appointment}|fecha|dia)`,
 ],
 CANCEL:[
  '(?:cancelar|cancelame|cancela)',
  `(?:anular|anulame|eliminar|eliminame|quitar|quitame) ${determiner}${appointment}`,
  `dar de baja ${determiner}${appointment}`,
 ],
};
const rules=(Object.entries(phrases) as [AppointmentIntent,readonly Phrase[]][]).flatMap(([intent,list])=>list.map(rule=>({
 intent,generic:typeof rule!=='string'&&rule.generic,
 pattern:new RegExp(`(?:^| )(${typeof rule==='string'?rule:rule.phrase})(?= |$)`,'g'),
})));
const unavailable=[
 /\b(?:ya )?no (?:puedo|podre|voy a poder|voy a) (?:ir|asistir|venir)\b/,
 /\bno (?:asistire|ire)\b/,
 /\bno puedo (?:manana|hoy|el (?:lunes|martes|miercoles|jueves|viernes|sabado|domingo))\b/,
];
const alternative=/\b(?:mejor|prefiero|preferiria) (?:el )?(?:lunes|martes|miercoles|jueves|viernes|sabado|domingo|manana|otro dia|otra fecha|otro horario)\b/;
function negated(value:string,index:number):boolean{
 let prefix=value.slice(0,index).split(/\b(?:pero|sino|aunque)\b/).at(-1)!.trim();
 const desire=[...prefix.matchAll(/\b(?:quiero|quisiera|necesito|deseo|busco)\b/g)].at(-1);
 if(desire&&!/\b(?:no|nunca|jamas)(?: me)?$/.test(prefix.slice(0,desire.index).trim()))prefix=prefix.slice(desire.index);
 return /\b(?:no|nunca|jamas|sin)(?: [\p{L}\p{N}]+){0,6}$/u.test(prefix);
}
export function recognizeAppointmentIntent(message:unknown,{hasUpcomingAppointment}:{hasUpcomingAppointment?:boolean}={}):IntentRecognition{
 const value=normalizedText(String(message??'')),matches:{intent:AppointmentIntent;phrase:string;index:number;generic:boolean}[]=[];
 const result=(intent:IntentRecognition['intent'],matchedPhrase:string|null=null,extra:Partial<IntentRecognition>={}):IntentRecognition=>({intent,matchedPhrase,...extra});
 if(!value||/\b(?:informacion|informarme|informar|politica|politicas|explicame|explicar|significa|precio|costo)\b/.test(value))return result('UNKNOWN');
 for(const {intent,pattern,generic} of rules)for(const match of value.matchAll(pattern)){
  const index=match.index+(match[0].startsWith(' ')?1:0);
  if(!negated(value,index))matches.push({intent,phrase:match[1]!,index,generic});
 }
 const another=/\b(?:hacer|sacar|pedir) (?:otra|una nueva)\b/.exec(value);
 if(another&&matches.some(match=>match.intent!=='BOOK')&&!negated(value,another.index))matches.push({intent:'BOOK',phrase:another[0],index:another.index,generic:false});
 if(/^(?:cita|horarios)$/.test(value))matches.push({intent:'BOOK',phrase:value,index:0,generic:false});
 const explicitChange=matches.some(match=>match.intent!=='BOOK'),selected=matches.filter(match=>!explicitChange||!match.generic),intents=[...new Set(selected.map(match=>match.intent))];
 if(intents.length>1)return result('AMBIGUOUS',null,{options:intents});
 if(intents.length===1){const first=selected.sort((a,b)=>a.index-b.index)[0]!;return result(first.intent,first.phrase);}
 const attendance=unavailable.map(pattern=>value.match(pattern)).find(Boolean);
 if(attendance){
  if(hasUpcomingAppointment===undefined)return result('UNKNOWN',attendance[0],{needsAppointmentContext:true});
  if(hasUpcomingAppointment)return alternative.test(value)?result('RESCHEDULE',attendance[0]):result('AMBIGUOUS',attendance[0],{options:['RESCHEDULE','CANCEL'],attendance:true});
 }
 return result('UNKNOWN');
}
/** BOOKING is the persisted completed-result view. SQL local_claim/head_ready
 * must first admit this input; entered/UNKNOWN work cannot reach this boundary. */
export function acceptsNaturalIntent(outcome:unknown):boolean{
 return outcome===undefined||outcome===null||outcome===''||['MENU','BOOKING','INTENT_CLARIFICATION'].includes(String(outcome));
}
export const INTENT_TITLES:Readonly<Record<AppointmentIntent,string>>=Object.freeze({BOOK:'Agendar una cita',RESCHEDULE:'Reagendar mi cita',CANCEL:'Cancelar mi cita'});
export const INTENT_ORDER:readonly AppointmentIntent[]=Object.freeze(['BOOK','RESCHEDULE','CANCEL'] as const);
export function intentClarificationText(recognition:IntentRecognition):string{
 return recognition.attendance?'¿Quieres reagendar o cancelar tu cita?':recognition.intent==='AMBIGUOUS'?'¿Qué quieres hacer primero?':'No entendí qué necesitas. ¿En qué puedo ayudarte?';
}
export function typedDateNavigation(value:string,outcome:unknown):boolean{
 return ['OFFER','DATES'].includes(String(outcome))&&['otra fecha','elegir fecha'].includes(normalizedText(value));
}
