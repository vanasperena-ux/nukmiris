import {mkdtemp,rm,readdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {provision,destroy,docker} from '../local/fixture.mjs';
import {start,stop} from '../local/runtime.mjs';

async function inventory() {
  const result = (await readdir(tmpdir())).filter(n=>n.startsWith('nukmiris-wp1-tcp-smoke-') ||
    n.startsWith('nukmiris-vnext- salón space-'));
  for (const kind of ['container','network','volume']) {
    const {stdout} = await docker([kind,'ls',...(kind==='container'?['--all']:[]),
      '--filter','label=nukmiris.vnext.scope=synthetic','--quiet']);
    for (const id of stdout.trim().split(/\s+/)) if (id) result.push(kind+':'+id);
  }
  return JSON.stringify(result.sort());
}

// runtime.test.mjs:35–38, end of :76 and :78 only. No existing profile parameter.
export async function isolated(run,status) {
  const before = await inventory();
  const parent = await mkdtemp(path.join(tmpdir(),'nukmiris-vnext- salón space-'));
  let s;
  try {
    status.stage = 'provision';
    s = await provision(path.join(parent,'.local-demo'),{port:0});
    status.stage = 'start';
    await start(s,0);
    status.stage = 'leaf';
    await run(s);
  } finally {
    // As in t.after, attempt each cleanup even if another failed. Preserve the leaf error.
    let clean = true;
    if (s) {
      try { await stop(s); } catch { clean=false; }
      try { await destroy(s); } catch { clean=false; }
    }
    try { await rm(parent,{recursive:true,force:true}); } catch { clean=false; }
    try { status.clean = (await inventory())===before && clean; } catch { status.clean=false; }
  }
}
