import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {setTimeout as sleep} from 'node:timers/promises';

const root=pathToFileURL(process.cwd()+'/');
const {searchAvailability}=await import(new URL('dist/src/domain/availability.js',root));
const {FakeAvailabilityCalendar,l1Config}=await import(new URL('dist/test/support/l1-calendar.js',root));
const now='2030-01-01T00:00:00.000Z';
const baseline=l1Config('UTC');
const days=(a,b)=>(Date.parse(b)-Date.parse(a))/86400000;
async function measure(name,config,reader,expected) {
 const start=performance.now();
 const values=await searchAvailability(config,reader,now);
 assert.equal(new Set(values.map(s=>s.startAt.slice(0,10))).size,expected);
 console.log(JSON.stringify({name,elapsedMs:+(performance.now()-start).toFixed(2),reads:reader.reads.length,dates:[...new Set(values.map(s=>s.startAt.slice(0,10)))],firstDays:days(now,reader.reads[0].end),extensionDays:reader.reads.slice(1,-1).map((r,i)=>days(reader.reads[i].end,r.end)),lastDays:days(now,reader.reads.at(-1).end)}));
}
await measure('normal',baseline,new FakeAvailabilityCalendar(),3);
const sparse={...baseline,employees:baseline.employees.map(e=>({...e,absences:[{start:now,end:'2030-02-05T00:00:00.000Z'}]}))};
await measure('extension',sparse,new FakeAvailabilityCalendar(),3);
const partial={...sparse,employees:sparse.employees.map(e=>({...e,absences:[{start:now,end:'2030-01-30T00:00:00.000Z'}]}))};
const initialOnly=await searchAvailability(partial,new FakeAvailabilityCalendar(),now,{date:'2030-01-30'});
assert.ok(initialOnly.length>0);
await measure('365-day empty', {...baseline,hours:{}},new FakeAvailabilityCalendar(),0);
for (const budget of [1000,120]) {
 const reader=new FakeAvailabilityCalendar(),read=reader.read.bind(reader);
 reader.read=async(...args)=>{if(reader.reads.length)await sleep(budget+100);return read(...args);};
 const start=performance.now();
 await assert.rejects(searchAvailability(partial,reader,now,{},budget),e=>e.reason==='READ_DEADLINE');
 console.log(JSON.stringify({name:'late extension rejects partial result',budgetMs:budget,elapsedMs:+(performance.now()-start).toFixed(2),reason:'READ_DEADLINE'}));
 const recovered=new FakeAvailabilityCalendar();
 await measure('retry after reader recovers',partial,recovered,3);
}
