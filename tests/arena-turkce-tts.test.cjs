const test=require("node:test"), assert=require("node:assert/strict"), fs=require("node:fs"),vm=require("node:vm");
const src=fs.readFileSync("tts-bridge.js","utf8");
function harness({native=true,reply,voices=[],webVoices=[]}={}){
 const calls=[],web=[],dom=[],elements=[];
 function element(){return {style:{},dataset:{},children:[],setAttribute(){},append(...q){q.forEach(x=>this.appendChild(x))},appendChild(x){this.children.push(x);x.parentNode=this;dom.push(x);return x},removeChild(x){this.children=this.children.filter(y=>y!==x);x.parentNode=null},set textContent(s){this.text=s},get textContent(){return this.text||""},querySelector(){return this.children.find(c=>c.dataset&&"ttsStatus" in c.dataset)||null}}}
 const document={visibilityState:"visible",addEventListener(){},body:element(),createElement(){const e=element();elements.push(e);return e}};
 const p={sesler:async()=>({sesler:voices}),konus:async x=>{calls.push(x);return reply?reply(x):{tamam:true}},dur:async()=>{}};
 const window={addEventListener(){},Capacitor:{isNativePlatform:()=>native,Plugins:{ArenaSes:p}},speechSynthesis:{getVoices:()=>webVoices,speak:u=>{web.push(u);u.onend()},cancel(){}},SpeechSynthesisUtterance:function(t){this.text=t}};
 const ctx={window,document,setTimeout:(f,ms)=>ms===1500?1:setTimeout(f,0),clearTimeout,Promise,Set};vm.runInNewContext(src,ctx);
 return {tts:window.ArenaTTS,calls,web,dom,elements,p};
}
test("native strict Turkish success uses only ArenaSes",async()=>{
 const h=harness({native:true});assert.equal(await h.tts.speak("Soru. Türkiye'nin başkenti neresidir?"),true);assert.equal(h.calls.length,1);assert.equal(h.calls[0].ses,null);assert.equal(h.web.length,0);assert.equal(h.dom.length,0);
});
test("native unavailable or engine refuses: zero English fallback, clear actual install guidance",async()=>{
 const h=harness({native:true,reply:()=>{throw Error("TR_VOICE_UNAVAILABLE")},webVoices:[{name:"English",lang:"en-US"}]});
 assert.equal(await h.tts.speak("Soru. Türkçe"),false);assert.equal(h.web.length,0);assert(h.dom.some(e=>e.id==="arena-turkce-ses-yardim"));assert(h.elements.some(e=>e.text?.includes("Türkçe (Türkiye)")));assert.equal(h.calls.length,2);
});
test("native failed default then explicit installed Turkish voice, no uninstalled selection",async()=>{
 const h=harness({native:true,reply:x=>({tamam:x.ses==="tr-A"}),voices:[{ad:"missing",kurulu:false,f0:120},{ad:"tr-A",kurulu:true,f0:150}]});
 assert.equal(await h.tts.speak("İkinci soru","male"),true);assert.deepEqual(h.calls.map(x=>x.ses),[null,"tr-A"]);
});
test("browser must pick explicit Turkish even when default English; no Turkish means no speech",async()=>{
 const h=harness({native:false,webVoices:[{lang:"en-US",name:"Default",default:true},{lang:"tr-TR",name:"Türkçe"}]});
 assert.equal(await h.tts.speak("İstanbul"),true);assert.equal(h.web[0].lang,"tr-TR");assert.equal(h.web[0].voice.lang,"tr-TR");
 const m=harness({native:false,webVoices:[{lang:"en-US",name:"Default"}]});assert.equal(await m.tts.speak("İstanbul"),false);assert.equal(m.web.length,0);
});
test("cancel during native selection stops stale replays",async()=>{
 let release;const h=harness({reply:()=>new Promise(r=>release=r)});const speech=h.tts.speak("Eski soru");await Promise.resolve();await h.tts.stop();release({tamam:false});assert.equal(await speech,false);assert.equal(h.calls.length,1);assert.equal(h.dom.length,0);
});

test("native missing Turkish guide opens only explicit official store bridge, retry refreshes native voice",async()=>{let installed=false,opens=0,reloads=0;const h=harness({reply:()=>({tamam:installed})});h.p.paketiAc=async()=>{opens++};h.p.yenile=async()=>{reloads++;return {sesler:[{ad:"tr-fixture",kurulu:true}]}};assert.equal(await h.tts.speak("Türkçe"),false);const install=h.elements.find(e=>e.text?.includes("Türkçe ses paketini yükle"));assert(install);assert.equal(opens,0);await install.onclick();assert.equal(opens,1);installed=true;const retry=h.elements.find(e=>e.text==="Tekrar dene");await retry.onclick();await Promise.resolve();assert.equal(reloads,1);assert.equal(h.web.length,0);});