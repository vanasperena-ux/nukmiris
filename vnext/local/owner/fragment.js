// Run before other app scripts. Do not keep capabilities in URLs or storage.
const takeLink=(()=>{
  let link;
  function capture(){
    link=null;
    const raw=location.hash;
    if(!raw)return;
    history.replaceState(null,'','/');
    const match=/^#(join|reset)=([a-f0-9]{64})$/.exec(raw);
    link=match?{kind:match[1],token:match[2]}:{kind:'invalid'};
  }
  capture();
  window.addEventListener('hashchange',()=>{
    capture();
    window.dispatchEvent(new Event('identity-link'));
  });
  window.addEventListener('pagehide',()=>{link=null;});
  return ()=>{const value=link;link=null;return value;};
})();
