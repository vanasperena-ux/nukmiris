import {test} from 'node:test';
import assert from 'node:assert/strict';
const browser={closed:false};
test('Node test hook-order model (injected cleanup failure, no Edge)',t=>{
 t.after(()=>{
  console.log('fixture cleanup:',browser.closed?'browser closed':'browser still open');
  if(!browser.closed)throw Object.assign(Error('synthetic locked browser profile'),{code:'EBUSY'});
 });
 t.after(()=>{browser.closed=true;console.log('browser cleanup');});
 assert.equal(browser.closed,false);
 console.log('SCENARIO:PASS');
});
