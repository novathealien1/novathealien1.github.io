/* ROUTES.js */
const R={
  home:{t:'Home',v:'home'},
  tube:{t:'Tube',v:'tube'},
  vault:{t:'Vault',v:'vault'},
  settings:{t:'Settings',v:'settings'}
};
APP.set=(k,v)=>{APP.theme[k]=v;APP.save('set_'+k,v);if(k==='mode')document.body.dataset.mode=v};
APP.get=k=>APP.load('set_'+k);
APP.log=m=>{if(APP.get('debug'))console.log(m)};
function route(){
  const raw=location.hash.slice(1),h=Object.hasOwn(R,raw)?raw:'home',p=R[h];
  document.title=p.t;APP.tab(p.v);history.replaceState(null,'',`#${h}`);
}
const api=async(url,cb)=>{
  try{const r=await fetch(url);if(!r.ok)throw new Error(r.status);cb(await r.json())}
  catch(e){APP.log(e)}
};
addEventListener('hashchange',route);
route();
