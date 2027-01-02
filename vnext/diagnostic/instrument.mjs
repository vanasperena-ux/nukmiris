// A standalone process only. Never write transformed sources to disk or a build.
import {registerHooks} from 'node:module';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';

const dispatch = new URL('../dist/src/application/dispatch-once.js', import.meta.url);
const smoke = new URL('../local/smoke.mjs', import.meta.url);
const observer = new URL('./observer.mjs', import.meta.url).href;

function pinned(file, hash) {
  const text = readFileSync(file,'utf8').replaceAll('\r\n','\n');
  if (createHash('sha256').update(text).digest('hex') !== hash) throw Error('diagnostic_source_drift');
  return text;
}

export function sources() {
  const code = pinned(dispatch,'99c1cec4f068ec9bb3ea7a206c1a7a90073ee0e91036199c01d3d34fc2714f81');
  const harness = pinned(smoke,'f2da506d5e4b0bba01d66885cf0690f7d80797eb91693ee009b1f9dd49421e04');
  // Only fixed in-memory assignments in the original decision path. In particular,
  // sample the original clock expression once and leave the permit continuation alone.
  const marked = code
    .replace('if (!a?.arm_seal)', 'm.attempt = !!a; m.seal = !!a?.arm_seal; if (!a?.arm_seal)')
    .replace('const originalArm =', "m.step = 'lookup'; const originalArm =")
    .replace('if (!originalArm ||', 'm.arm = !!originalArm; if (!originalArm ||')
    .replace('await archive.verify(originalArm);', "m.step = 'verify'; await archive.verify(originalArm);")
    .replace('const entered = await', "m.step = 'entry'; const entered = await")
    .replace('clock.now().toISOString()', '(m.caller = clock.now().toISOString())')
    .replace('async (db) => (await db.query(\'SELECT core.enter_submission', "async (db) => m.returned = (await db.query('SELECT core.enter_submission")
    .replace('if (!entered)', 'm.ack = true; if (!entered)')
    .replace('return provider.submitOnce', 'm.submits++; return provider.submitOnce');
  const sites = [
    "m.site = a ? 'seal_missing' : 'attempt_missing';",
    "m.site = originalArm ? 'owner_mismatch' : 'arm_missing';",
    "m.site = 'archive_transient'; try { m.code = e.code; m.detail = e.reason ?? e.phase; } catch {}",
    "m.site = 'gate_false';"
  ];
  const instrumented = marked.replaceAll("return { state: 'HELD' };",
    original => '{ ' + sites.shift() + ' ' + original + ' }');
  if (sites.length) throw Error('diagnostic_marker_drift');
  // Catch outside send. Nothing is awaited between authorization and submission.
  const observed = harness
    .replace('const send=async p=>{const common=', 'const send=async p=>{begin();const common=')
    .replace('if(!await armAttempt(common))', 'try{if(!(m.armed=await armAttempt(common)))')
    .replace("if(r.state!=='APPLIED')", "m.outcome=r.state;if(r.state!=='APPLIED')")
    .replace('archive:store});};\n  const superseded=', 'archive:store});}catch(error){await failure(reducer,common,server);throw error;}};\n  const superseded=')
    .replace("return {result:'PASS'", "success();return {result:'PASS'");
  return new Map([
    [dispatch.href, 'import {m} from '+JSON.stringify(observer)+';\n'+instrumented],
    [smoke.href, 'import {m,begin,failure,success} from '+JSON.stringify(observer)+';\n'+observed]
  ]);
}

export async function loadObserved() {
  const modules = sources();
  const hook = registerHooks({load(url,context,next) {
    if (!modules.has(url)) return next(url,context);
    const source = modules.get(url);
    modules.delete(url);
    return {format:'module',source,shortCircuit:true};
  }});
  try {
    const harness = await import(smoke.href);
    if (modules.size) throw Error('diagnostic_preloaded_module');
    return harness;
  } finally { hook.deregister(); }
}
