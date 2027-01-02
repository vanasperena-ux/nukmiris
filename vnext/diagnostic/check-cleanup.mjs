// Linux-only validation. Fresh inert fixture, no booking or dispatch.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {connection} from '../local/fixture.mjs';
import {UnitOfWork} from '../dist/src/infrastructure/postgres/unit-of-work.js';
import {isolated} from './fixture.mjs';
import {snapshot} from './snapshot.mjs';

test('real scoped snapshot on empty fixture and cleanup after injected leaf error',async()=>{
  assert.equal(process.platform,'linux');
  const status={}, original=Error('synthetic_leaf_failure');
  let checked=false;
  await assert.rejects(isolated(async s=>{
    const reducer=new UnitOfWork(connection(s,'wp1_reducer'));
    try {
      const row=await snapshot(reducer,{businessId:'synthetic-a',attemptId:randomUUID(),ownerId:randomUUID()});
      assert.deepEqual(row,{found:false});
      checked=true;
    } finally {await reducer.close();}
    throw original;
  },status),e=>e===original);
  assert.ok(checked && status.clean);
});
