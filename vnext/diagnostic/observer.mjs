import {writeSync} from 'node:fs';
import {snapshot} from './snapshot.mjs';

// One sequential smoke in a dedicated process. Never stringify the marker bag,
// exception, SQL row or provider records. Only fixed fields leave this module.
export let m;
let phase = 0, previous = 0;
export let delivered = false;
export function begin() {
  previous = m?.submits ?? 0;
  m = {phase:++phase, started:performance.now(), armed:null, submits:0, ack:false};
}
const sites = ['attempt_missing','seal_missing','arm_missing','owner_mismatch','archive_transient','gate_false'];
const details = ['INSTANCE_QUEUE_FULL','INSTANCE_ACTIVE','SQLITE_BUSY','SQLITE_LOCKED',
  'CHECKPOINT_MISMATCH','QUEUE','WITNESS_READ','WITNESS_ADVANCE','WITNESS_FINISH','CALLER'];
const codes = ['ARCHIVE_BUSY','ARCHIVE_PENDING_CONFIRMATION','ARCHIVE_DEADLINE','ARCHIVE_HELD'];
const flag = value => typeof value==='boolean' ? value : null;
const allowed = (values,value) => values.includes(value) ? value : null;
const count = x => Number.isSafeInteger(x) && x>=0 ? x : null;
export function emit(record) {
  const text = JSON.stringify(record)+'\n';
  return writeSync(1,text) === Buffer.byteLength(text);
}
function summary() {
  return {phase:m.phase===1?'booking':'output', armed:flag(m.armed),
    outcome:allowed(['HELD','UNKNOWN','APPLIED'],m.outcome) ?? 'exception',
    site:allowed(sites,m.site), step:allowed(['lookup','verify','entry'],m.step),
    attempt:flag(m.attempt), seal:flag(m.seal), arm:flag(m.arm),
    archiveOwnerMatch:m.site==='owner_mismatch' ? false : ['verify','entry'].includes(m.step) ? true : null,
    category:allowed(codes,m.code), detail:allowed(details,m.detail),
    gateAttempted:m.caller!==undefined, gateReturned:flag(m.returned), entryCommitAcknowledged:m.ack,
    invocationCount:count(m.submits), previousInvocations:count(previous),
    elapsedMs:count(Math.round(performance.now()-m.started))};
}
export async function failure(reducer,common,server,sink=emit) {
  try {
    const report = summary();
    if (m.outcome==='HELD' && sites.includes(m.site) && !m.submits &&
        (m.caller===undefined || (m.ack && m.returned===false))) {
      try { report.postEventMs = await snapshot(reducer,common,m.caller); }
      catch { report.postEventMs = null; }
      try { report.totalFakeCalls = count((await server.calls()).length); }
      catch { report.totalFakeCalls = null; }
    }
    delivered = sink(report)===true;
  } catch { delivered=false; } // Never replace the smoke error.
}
export function success() {
  // The original smoke has already checked the two fake calls and appointment counts.
  try { delivered = emit({...summary(),totalFakeCalls:2}) && phase===2 && previous===1 && m.submits===1; }
  catch { delivered=false; }
}
