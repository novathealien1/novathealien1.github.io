/* CORE.js */
const APP={theme:{},user:{},vault:{}};
const q=s=>document.querySelector(s);
const $=(s,v)=>{q(s).value=v};
const on=(s,e,f)=>q(s).addEventListener(e,f);
APP.save=(k,v)=>{APP.vault[k]=v;localStorage.setItem(k,JSON.stringify(v))};
APP.load=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}};
APP.tab=id=>document.querySelectorAll('.tab').forEach(t=>t.classList.toggle('on',t.id===id));
APP.view=n=>{APP.save('views',n);q('#views').textContent=n.toLocaleString()};
APP.hash=async s=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)))].map(x=>x.toString(16).padStart(2,'0')).join('');
APP.unlock=async p=>{
  const h=await APP.hash(p),s=APP.load('pass');
  if(!s)APP.save('pass',h);else if(s!==h)return false;
  q('#door').style.display='none';q('#vaultBody').hidden=false;return true;
};
APP.guard=(el,tag)=>{
  const tags=(el.dataset.tags||'').split(',').map(s=>s.trim());
  el.style.display=tags.includes(tag)?'':'none';
};
