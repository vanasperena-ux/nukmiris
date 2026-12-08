import {execFile,spawn} from 'node:child_process';
import path from 'node:path';
import {promisify} from 'node:util';
import {localFixture} from './test-fixture.mjs';

const exec=promisify(execFile);

async function within(done,ms){
 let timer;
 try{return await Promise.race([done,new Promise(resolve=>{timer=setTimeout(()=>resolve(false),ms);})]);}
 finally{clearTimeout(timer);}
}

function socketClosed(socket){
 if(socket.readyState===WebSocket.CLOSED)return Promise.resolve(true);
 return new Promise(resolve=>socket.addEventListener('close',()=>resolve(true),{once:true}));
}

export async function browserFixture(t,fixture=localFixture){
 let stopBrowser,passed;
 const state=await fixture(t,{beforeRemove:()=>stopBrowser?.(),afterRemove:()=>{
  if(passed)console.log(JSON.stringify(passed));
 }});
 return {...state,reportPass(result){passed=result;},launchBrowser(port){
  const executable=(process.argv[2]??'chromium').replace(/^"([^"]+)"$/,'$1');
  const browser=spawn(executable,['--headless=new','--no-sandbox','--disable-gpu','--disable-background-networking','--disable-component-update','--disable-extensions','--disable-default-apps','--no-first-run','--remote-debugging-address=127.0.0.1','--remote-debugging-port='+port,'--user-data-dir='+path.join(state.parent,'browser'),'about:blank'],{stdio:['ignore','ignore','inherit'],windowsHide:true,detached:process.platform!=='win32'});
  let spawnError,exited=false;
  const closed=new Promise(resolve=>{
   browser.once('error',error=>{spawnError=error;if(!browser.pid)resolve(true);});
   browser.once('exit',()=>{exited=true;resolve(true);});
  });
  const sockets=new Set();
  function openSocket(url){
   const socket=new WebSocket(url);
   sockets.add(socket);
   return socket;
  }
  function assertRunning(){
   if(spawnError)throw spawnError;
   if(exited)throw Error('fixture_browser_exited_before_cdp_ready');
  }
  stopBrowser=async()=>{
   if(!browser.pid)return;
   const pageClosed=[...sockets].map(socket=>{
    const done=socketClosed(socket);
    socket.close();
    return done;
   });
   await within(Promise.all(pageClosed),1000);
   try{
    if(!exited){
     // Browser.close lets Chromium shut down its own renderer and utility processes.
     try{
      const response=await fetch('http://127.0.0.1:'+port+'/json/version',{signal:AbortSignal.timeout(1000)});
      const info=await response.json();
      const control=openSocket(info.webSocketDebuggerUrl);
      const opened=new Promise(resolve=>{
       control.addEventListener('open',()=>{control.send(JSON.stringify({id:1,method:'Browser.close'}));resolve(true);},{once:true});
       control.addEventListener('error',()=>resolve(false),{once:true});
      });
      await within(opened,1000);
     }catch{/* The fixture-owned process fallback below still has to succeed. */}
     if(!await within(closed,4000)){
      try{
       if(process.platform==='win32')await exec('taskkill.exe',['/PID',String(browser.pid),'/T','/F'],{windowsHide:true,timeout:4000});
       else process.kill(-browser.pid,'SIGKILL');
      }catch(error){if(!exited&&error.code!=='ESRCH')throw error;}
      if(!await within(closed,4000))throw Error('fixture_browser_exit_not_observed');
     }
    }
   }finally{
    if(!exited)browser.unref();
    const allClosed=[...sockets].map(socket=>{
     const done=socketClosed(socket);
     socket.close();
     return done;
    });
    if(!await within(Promise.all(allClosed),2000))throw Error('fixture_cdp_close_not_observed');
   }
  };
  return {assertRunning,openSocket};
 }};
}
