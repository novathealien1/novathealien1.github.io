/* TALK.js - SETTINGS + CHARTS + AI VOICE + DICTIONARY + ENCYCLOPEDIA */
APP.settings=()=>{
  const s=APP.get,chk=k=>s(k)?'checked':'',sel=m=>s('mode')===m?'selected':'';
  return `
<h2>Settings</h2>
<label>Mode <select id="setMode" onchange="APP.set('mode',this.value)">
<option ${sel('dark')}>dark</option><option ${sel('light')}>light</option></select></label>
<label>Debug <input type="checkbox" ${chk('debug')} onchange="APP.set('debug',this.checked)"></label>
<label>Voice <input type="checkbox" id="voiceBox" ${chk('voice')} onchange="APP.set('voice',this.checked)"></label>`;
};

APP.chart=(id,vals)=>{
  const m=Math.max(...vals,1),w=100/vals.length;
  q(id).innerHTML=vals.map(v=>`<div style="height:${v/m*100}%;width:${w}%"></div>`).join('');
};

const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
const OFF="I can't reach the internet right now.";
const DEF=/^(?:define|definition of|what does (.+?) mean)\s*(.*)/i;
const WIKI=/^(?:who is|who was|what is|what are|tell me about|wiki)\s+(?:a |an |the )?(.+)/i;
const MORE=/^(?:more|tell me more|go on|continue)\W*$/i;
const SKIP=/\b(weather|time|date|today|tomorrow|tonight|news|score|my|your|it|this|that)\b/i;
const get=async u=>{try{const r=await fetch(u);return r.ok?{d:await r.json()}:{}}catch{return{off:1}}};

const AI=window.AI={
  key:APP.get('api')||'',
  last:null,
  say:t=>speechSynthesis.speak(new SpeechSynthesisUtterance(t)),
  hear(){
    if(!SR)return APP.log('speech recognition unsupported');
    const r=new SR();r.lang='en-US';
    r.onresult=e=>AI.think(e.results[0][0].transcript);
    r.onerror=e=>APP.log(e.error);
    r.start();
  },
  async define(w,n=2){
    const r=await get('https://api.dictionaryapi.dev/api/v2/entries/en/'+encodeURIComponent(w));
    if(r.off)return OFF;
    const defs=(r.d||[]).flatMap(e=>e.meanings||[])
      .flatMap(m=>(m.definitions||[]).slice(0,1).map(x=>`${m.partOfSpeech}: ${x.definition}`)).slice(0,n);
    return defs.length?`${w}. ${defs.join('. Also, ')}`:null;
  },
  async wiki(t,n=2){
    const r=await get('https://en.wikipedia.org/api/rest_v1/page/summary/'+encodeURIComponent(t.replace(/ /g,'_')));
    if(r.off)return OFF;
    const d=r.d;
    if(!d)return null;
    if(d.type==='disambiguation')return `${d.title} has several meanings. Try being more specific.`;
    return d.extract?d.extract.split(/(?<=[.!?])\s+/).slice(0,n).join(' '):null;
  },
  async think(t){
    t=t.trim();APP.log(t);
    let a,m,kind,term;
    if(MORE.test(t)&&AI.last){
      ({kind,term}=AI.last);
      a=await AI[kind](term,kind==='wiki'?6:5);
    }else if((m=t.match(DEF))&&(term=(m[1]||m[2]).trim())){
      kind='define';
      a=await AI.define(term)||`Sorry, I found no definition for ${term}.`;
    }else if((m=t.match(WIKI))&&!SKIP.test(m[1])){
      kind='wiki';term=m[1].trim();
      a=await AI.wiki(term)||`Sorry, I found nothing on ${term}.`;
    }else{
      a=APP.get('ai')==='loud'?`I heard: ${t}. Responding!`:'Got it.';
    }
    if(kind&&a!==OFF)AI.last={kind,term};
    AI.say(a);return a;
  }
};
