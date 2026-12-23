/* VAULT.js - MEMORY VAULT LOCKER GRID */
APP.vault.list=APP.load('vault')||[];
APP.vault.save=()=>APP.save('vault',APP.vault.list);
APP.vault.draw=()=>{const b=q('#vaultGrid');if(!b)return;
b.innerHTML=APP.vault.list.map((m,i)=>`
<div class="locker" onclick="APP.vault.open(${i})">
<div class="lid">🔒 #${i+1}</div>
<div class="inner">${m.title}</div></div>`).join('')};
APP.vault.open=i=>{const m=APP.vault.list[i];
const d=q('#view');if(!d)return;d.style.display='';
d.innerHTML=`<h3>${m.title}</h3><p>${m.body}</p>
<button onclick="APP.vault.del(${i})">Delete</button>
<button onclick="APP.vault.close()">Close</button>`};
APP.vault.close=()=>{const d=q('#view');if(d)d.style.display='none'};
APP.vault.del=i=>{APP.vault.list.splice(i,1);APP.vault.save();APP.vault.draw()};
APP.vault.add=(title,body)=>{APP.vault.list.push({title,body});
APP.vault.save();APP.vault.draw()};
/* NEW MEMORY FORM */
APP.vault.form=()=>{const t=prompt('Memory title:')||'';
const b=prompt('Memory body:')||'';if(t||b)APP.vault.add(t,b)};
/* LOCK - CHECK THE DOOR PASS */
APP.vault.lock=pass=>{if(APP.load('pass')===pass){APP.vault.draw();
q('#door').style.display='none'}};
/* BOOT */
if(q('#vaultGrid'))APP.vault.draw();
