import assert from 'node:assert/strict';
import {test} from 'node:test';
import {pathToFileURL} from 'node:url';
import {setTimeout as sleep} from 'node:timers/promises';

const root=pathToFileURL(process.cwd()+'/');
const {browserFixture}=await import(new URL('local/browser-test-fixture.mjs',root));
const {freeLoopbackPort}=await import(new URL('local/command-lock.mjs',root));

test('intentional assertion failure after opening an owned browser connection',async t=>{
 const {launchBrowser}=await browserFixture(t);
 const port=await freeLoopbackPort(),browser=launchBrowser(port);
 let debuggerUrl;
 for(let i=0;i<100&&!debuggerUrl;i++){
  browser.assertRunning();
  try{debuggerUrl=(await (await fetch('http://127.0.0.1:'+port+'/json/version')).json()).webSocketDebuggerUrl;}
  catch{await sleep(50);}
 }
 assert.ok(debuggerUrl);
 const socket=browser.openSocket(debuggerUrl);
 await new Promise((resolve,reject)=>{socket.onopen=resolve;socket.onerror=reject;});
 assert.fail('intentional assertion failure after CDP connected');
});
