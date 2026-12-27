// Strict Turkish-only quiz TTS. Android always uses ArenaSes: no generic or system-default fallback.
// The native plugin additionally verifies setLanguage/setVoice and active Voice locale before speaking.
(function(){
"use strict";
let sequence=0, cache=null, pending=null, warning=null, dismissed=false;
const isTR=v=>/^tr(?:[-_]|$)/i.test(String(v||""));
function native(){try{return !!(window.Capacitor&&window.Capacitor.isNativePlatform&&window.Capacitor.isNativePlatform())}catch(_){return false}}
function plugin(){try{const c=window.Capacitor;return c&&c.Plugins&&c.Plugins.ArenaSes||null}catch(_){return null}}
function clearWarning(){if(warning&&warning.parentNode)warning.parentNode.removeChild(warning);warning=null;}
function guide(){
 if(dismissed||warning||!document.body)return;
 const el=document.createElement("div");el.id="arena-turkce-ses-yardim";el.setAttribute("role","status");
 el.style.cssText="position:fixed;z-index:99999;top:calc(12px + env(safe-area-inset-top,0px));left:12px;right:12px;max-width:520px;margin:auto;padding:12px 14px;background:#15233c;color:white;border:1px solid #6ba7ff;border-radius:14px;font-size:14px;box-shadow:0 4px 16px #0008;line-height:1.35";
 const title=document.createElement("strong");title.textContent="Türkçe ses kullanılamıyor";el.append(title);
 const msg=document.createElement("div");msg.textContent=native()?"Telefon ayarlarında “Metin okuma” veya “Metinden sese”yi ara. Tercih edilen motor/Ses verilerini yükle bölümünden Türkçe (Türkiye) sesini indir; gerekirse Google Konuşma Hizmetleri motorunu seç. Sonra oyuna dön ve tekrar dene.":"Tarayıcının Türkçe sesini yükle veya etkinleştir. İngilizce yedek ses kullanılmayacak.";msg.style.margin="6px 0";el.append(msg);
 const retry=document.createElement("button");retry.type="button";retry.textContent="Tekrar dene";retry.style.cssText="padding:8px 10px;border:0;border-radius:8px;background:#367ce8;color:white;margin-right:10px";
 retry.onclick=()=>{cache=null;pending=null;dismissed=false;clearWarning();window.ArenaTTS.speak("Türkçe ses denemesi.");};
 const close=document.createElement("button");close.type="button";close.textContent="Kapat";close.style.cssText="padding:8px 10px;border:1px solid #a9b5d0;border-radius:8px;background:transparent;color:white";close.onclick=()=>{dismissed=true;clearWarning()};
 el.append(retry,close);document.body.append(el);warning=el;
}
function voices(){
 const p=plugin();if(!p||typeof p.sesler!=="function")return Promise.resolve([]);
 if(!pending)pending=p.sesler().then(r=>{cache=(r&&Array.isArray(r.sesler)?r.sesler:[]).filter(v=>v&&v.kurulu!==false&&typeof v.ad==="string"&&v.ad.length);window.ArenaTTS.erkekVar=cache.some(v=>v.f0>0&&v.f0<165);return cache}).catch(()=>[]).finally(()=>{pending=null});
 return pending;
}
function sorted(profile){
 return (cache||[]).slice().sort((a,b)=>{
 const match=v=>v.f0>0&&(profile==="male"?v.f0<165:v.f0>=165)?0:1;
 return match(a)-match(b)||(a.ag?1:0)-(b.ag?1:0)||(b.kalite||0)-(a.kalite||0)||a.ad.localeCompare(b.ad);
 });
}
async function nativeSpeak(text,profile,id){
 const p=plugin();if(!p||typeof p.konus!=="function")return false;
 // The verified native default Turkish locale is fast; cached explicit profile first when available.
 const selected=sorted(profile).map(v=>v.ad).slice(0,3);
 const attempts=profile==="male"&&selected.length?[...selected,null]:[null,...selected];
 const tried=new Set();
 for(const voice of attempts){
  if(id!==sequence)return false;if(tried.has(voice))continue;tried.add(voice);
  try{const r=await p.konus({metin:text,ses:voice,hiz:0.85});if(id!==sequence)return false;if(r&&r.tamam===true)return true;}catch(_){}
 }
 // Cache may have been invalidated by a changed engine / missing voice pack. Wait briefly for new list.
 if(id!==sequence)return false;
 await Promise.race([voices(),new Promise(r=>setTimeout(r,900))]);
 for(const v of sorted(profile).slice(0,3)){
  if(id!==sequence)return false;if(tried.has(v.ad))continue;
  try{const r=await p.konus({metin:text,ses:v.ad,hiz:0.85});if(id!==sequence)return false;if(r&&r.tamam===true)return true;}catch(_){}
 }
 if(id===sequence){
  try{const r=await p.konus({metin:text,ses:null,hiz:0.85});if(id===sequence&&r&&r.tamam===true)return true}catch(_){}
 }
 return false;
}
function browserSpeak(text,profile,id){
 if(!window.speechSynthesis||typeof window.SpeechSynthesisUtterance!=="function")return Promise.resolve(false);
 let vs=[];try{vs=(window.speechSynthesis.getVoices()||[]).filter(v=>isTR(v.lang))}catch(_){}
 if(!vs.length)return Promise.resolve(false);
 const male=/\bmale\b|erkek|ahmet|mehmet|yusuf|burak|emre/i;
 const chosen=profile==="male"?(vs.find(v=>male.test(v.name))||vs[0]):(vs.find(v=>!male.test(v.name))||vs[0]);
 if(!chosen||!isTR(chosen.lang)||id!==sequence)return Promise.resolve(false);
 return new Promise(resolve=>{try{const utter=new window.SpeechSynthesisUtterance(text);utter.lang="tr-TR";utter.voice=chosen;utter.rate=.85;utter.pitch=1;utter.volume=1;utter.onend=()=>resolve(id===sequence);utter.onerror=()=>resolve(false);if(id===sequence)window.speechSynthesis.speak(utter);else resolve(false)}catch(_){resolve(false)}});
}
window.ArenaTTS={
 erkekVar:false,
 hazirla:()=>native()?voices():Promise.resolve([]),
 speak:async(text,profile)=>{
  const id=sequence;
  let ok=false;try{ok=native()?await nativeSpeak(String(text||""),profile,id):await browserSpeak(String(text||""),profile,id)}catch(_){}
  if(id===sequence){if(ok){dismissed=false;clearWarning()}else guide()}
  return ok;
 },
 speakParts:async question=>{await window.ArenaTTS.stop();return window.ArenaTTS.speak("Soru. "+question)},
 stop:async()=>{sequence++;try{const p=plugin();if(native()&&p&&typeof p.dur==="function")await p.dur();else if(!native()&&window.speechSynthesis)window.speechSynthesis.cancel()}catch(_){}},
 turkceSesYardim:guide
};
setTimeout(()=>{try{window.ArenaTTS.hazirla()}catch(_){}},1500);
})();

