import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import vm from 'node:vm';
import {normalizedText} from '../src/domain/classification.js';
import {recognizeAppointmentIntent,acceptsNaturalIntent,typedDateNavigation} from '../src/domain/appointment-intent.js';

// Unmodified accepted v0.8.1 corpus. Production imports no legacy module/data.
const source=readFileSync(fileURLToPath(new URL('../../../backend/test/intent-recognition.test.cjs',import.meta.url)),'utf8');
const context=vm.createContext({require:(id:string)=>{
 if(id==='node:test')return {test:(name:string,fn:()=>void)=>test('G1 accepted intent corpus: '+name,fn)};
 if(id==='node:assert/strict')return assert;
 if(id==='../lib/intent-recognition')return {
  normalizeMessage:(value:unknown)=>normalizedText(String(value??'')),
  recognizeIntent:(value:unknown,options:{hasUpcomingAppointment?:boolean}={})=>vm.runInContext('JSON.parse('+JSON.stringify(JSON.stringify(recognizeAppointmentIntent(value,options)))+')',context),
 };
 throw Error('intent_parity_import_denied:'+id);
}});
new vm.Script(source,{filename:'accepted-v0.8.1-intent-tests.cjs'}).runInContext(context);

test('G1 allowed recognition boundaries exclude every active input and held view',()=>{
 for(const state of [undefined,null,'','MENU','BOOKING','INTENT_CLARIFICATION'])assert.equal(acceptsNaturalIntent(state),true,String(state));
 for(const state of ['NAME_REQUIRED','SERVICES','OFFER','DATES','MANAGE','APPOINTMENTS','MANAGEMENT_HELD','HUMAN_HANDOFF','UNKNOWN','SUBMISSION_ENTERED'])assert.equal(acceptsNaturalIntent(state),false,state);
});
test('G2 typed shortcuts are bounded to active date/time browsing and normalized without changing input',()=>{
 for(const state of ['OFFER','DATES'])for(const value of ['otra fecha','  OtRa   FeChA  ','elegir fecha','ELEGIR FECHA'])assert.equal(typedDateNavigation(value,state),true);
 for(const state of [undefined,'MENU','NAME_REQUIRED','SERVICES','MANAGE','APPOINTMENTS','BOOKING','HUMAN_HANDOFF','INTENT_CLARIFICATION'])assert.equal(typedDateNavigation('otra fecha',state),false,String(state));
 for(const value of ['otra fecha mañana','elegir fechax','31 feb','quiero otra cita'])assert.equal(typedDateNavigation(value,'OFFER'),false,value);
});
