/* VOICE.js - CAPTIONS + VOICE */
APP.cc={show:false,box:null,rec:null,t:0};

APP.cc.render=()=>{
  let d=q('#cc');
  if(!d){
    d=document.createElement('div');d.id='cc';
    d.style.cssText='position:fixed;bottom:0;left:0;right:0;background:#000c;color:#0f0;padding:14px;font:600 20px monospace;text-align:center;z-index:99';
    document.body.append(d);
  }
  d.style.display=APP.cc.show?'':'none';
  return APP.cc.box=d;
};

APP.cc.set=(on,txt)=>{
  APP.cc.show=on;
  const d=APP.cc.render();
  if(txt!=null)d.textContent=txt;
};

APP.cc.say=txt=>{
  const u=new SpeechSynthesisUtterance(txt);
  u.onstart=()=>{clearTimeout(APP.cc.t);APP.cc.set(true,txt)};
  u.onend=()=>{APP.cc.t=setTimeout(()=>APP.cc.set(false),900)};
  speechSynthesis.speak(u);
};

APP.cc.hear=()=>{
  const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!SR)return APP.log('speech recognition unsupported');
  if(APP.cc.rec)return;
  const r=APP.cc.rec=new SR();
  let denied=false;
  r.lang='en-US';r.interimResults=true;
  r.onresult=e=>APP.cc.set(true,'You: '+[...e.results].map(x=>x[0].transcript).join(''));
  r.onerror=e=>{APP.log(e.error);if(/not-allowed|service-not-allowed/.test(e.error))denied=true};
  r.onend=()=>{
    if(denied||APP.cc.rec!==r){if(APP.cc.rec===r)APP.cc.rec=null;return}
    setTimeout(()=>{try{r.start()}catch(e){APP.log(e)}},250);
  };
  r.start();
};

APP.cc.stop=()=>{
  const r=APP.cc.rec;APP.cc.rec=null;
  r?.stop();APP.cc.set(false);
};

window.NOVA={say:APP.cc.say,hear:APP.cc.hear,stop:APP.cc.stop,cc:on=>APP.cc.set(on)};
