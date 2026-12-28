// Strict Turkish-only quiz TTS. Android always uses ArenaSes: no generic or system-default fallback.
// The native plugin additionally verifies setLanguage/setVoice and active Voice locale before speaking.
(function(){
"use strict";
let sequence=0, cache=null, pending=null, warning=null, dismissed=false, cacheEpoch=0, refreshInFlight=null, storeOpened=false;
const isTR=v=>/^tr(?:[-_]|$)/i.test(String(v||""));
function native(){try{return !!(window.Capacitor&&window.Capacitor.isNativePlatform&&window.Capacitor.isNativePlatform())}catch(_){return false}}
function plugin(){try{const c=window.Capacitor;return c&&c.Plugins&&c.Plugins.ArenaSes||null}catch(_){return null}}
function clearWarning(){if(warning&&warning.parentNode)warning.parentNode.removeChild(warning);warning=null;}
const PLAY_URL="https://play.google.com/store/apps/details?id=com.google.android.tts";
function updateVoices(r){cache=(r&&Array.isArray(r.sesler)?r.sesler:[]).filter(v=>v&&v.kurulu!==false&&typeof v.ad==="string"&&v.ad.length);window.ArenaTTS.erkekVar=cache.some(v=>v.f0>0&&v.f0<165);return cache}
function voices(){
 const p=plugin();if(!p||typeof p.sesler!=="function")return Promise.resolve([]);
 if(!pending){const epoch=cacheEpoch;pending=p.sesler().then(r=>epoch===cacheEpoch?updateVoices(r):(cache||[])).catch(()=>[]).finally(()=>{if(epoch===cacheEpoch)pending=null});}
 return pending;
}
function refresh(){
 if(!native())return Promise.resolve([]);
 if(refreshInFlight)return refreshInFlight;
 const p=plugin(),epoch=++cacheEpoch;cache=null;pending=null;
 const work=p&&typeof p.yenile==="function"?Promise.resolve().then(()=>p.yenile()):Promise.resolve().then(()=>p&&p.sesler?p.sesler():{sesler:[]});
 refreshInFlight=Promise.race([work,new Promise(resolve=>setTimeout(()=>resolve(null),6000))]).then(r=>epoch===cacheEpoch&&r?updateVoices(r):[]).catch(()=>[]).finally(()=>{refreshInFlight=null;});
 return refreshInFlight;
}
function resumeCheck(){if(!storeOpened||!warning||document.visibilityState==="hidden")return;storeOpened=false;refresh().then(v=>{const status=warning&&warning.querySelector("[data-tts-status]");if(status)status.textContent=v.length?"Türkçe ses bulundu. Tekrar dene ile kontrol et.":"Türkçe ses verilerini yüklediysen Tekrar dene’ye dokun."});}
document.addEventListener("visibilitychange",resumeCheck);
window.addEventListener("focus",resumeCheck);
try{const app=window.Capacitor&&window.Capacitor.Plugins&&window.Capacitor.Plugins.App;if(app&&app.addListener)app.addListener("appStateChange",s=>{if(s&&s.isActive)resumeCheck()});}catch(_){}
function guide(){
 if(dismissed||warning||!document.body)return;
 const el=document.createElement("div");el.id="arena-turkce-ses-yardim";el.setAttribute("role","status");el.setAttribute("aria-live","polite");
 el.style.cssText="position:fixed;z-index:99999;top:calc(12px + env(safe-area-inset-top,0px));left:12px;right:12px;max-width:520px;max-height:calc(100vh - 30px);overflow:auto;margin:auto;padding:16px;background:linear-gradient(145deg,#233a59,#101d33);color:white;border:1px solid #6ba7ff;border-radius:20px;font-size:14px;box-shadow:0 12px 36px #0009;line-height:1.4;box-sizing:border-box;";
 const css=document.createElement("style");css.textContent="#arena-turkce-ses-yardim button:focus-visible,#arena-turkce-ses-yardim a:focus-visible{outline:3px solid #fff0a0;outline-offset:3px}#arena-turkce-ses-yardim button{cursor:pointer;touch-action:manipulation;font:inherit;font-weight:750}";el.append(css);
 const title=document.createElement("strong");title.textContent="Türkçe ses kullanılamıyor";title.style.cssText="display:block;color:#fff0bd;font-size:19px;font-weight:850";el.append(title);
 const msg=document.createElement("div");msg.textContent=native()?"Türkçe okuma için Google Ses Tanıma ve Sentez (Google Konuşma Hizmetleri) uygulamasını yükle veya güncelle.":"Tarayıcının Türkçe sesini yükle veya etkinleştir. İngilizce yedek ses kullanılmayacak.";msg.style.margin="8px 0";el.append(msg);
 if(native()){
  const install=document.createElement("button");install.type="button";install.textContent="▶  Türkçe ses paketini yükle";install.style.cssText="display:block;width:100%;min-height:48px;padding:11px;border:1px solid #a3e9d6;border-radius:13px;background:linear-gradient(180deg,#83e8d1,#45bda6);color:#092d2b;font-weight:850;font-size:16px;margin:12px 0;box-shadow:0 4px 14px #0005;";
  install.onclick=async()=>{if(install.disabled)return;install.disabled=true;try{const p=plugin();if(!p||typeof p.paketiAc!=="function")throw Error("STORE_UNAVAILABLE");storeOpened=true;await p.paketiAc();}catch(_){storeOpened=false;const status=el.querySelector("[data-tts-status]");if(status){status.textContent="Mağaza açılamadı. Resmî Google Play bağlantısını kullan:";const link=document.createElement("a");link.href=PLAY_URL;link.target="_blank";link.rel="noopener noreferrer";link.textContent=" Google Play’de aç";link.style.color="#a9e8ff";status.append(link);}}finally{install.disabled=false;}};
  el.append(install);
  const steps=document.createElement("ol");steps.style.cssText="padding-left:21px;margin:8px 0;color:#dbe9f5;font-size:13px;line-height:1.45;";
  ["Google Play’de Yükle / Güncelle’ye dokun.","Gerekirse cihaz Ayarları > Metin okuma / Metinden sese bölümüne gir, Google Konuşma Hizmetleri’ni seç.","Ses verilerini yükle bölümünden Türkçe (Türkiye) sesini indir; oyuna dönüp Tekrar dene’ye dokun."].forEach(t=>{const li=document.createElement("li");li.textContent=t;li.style.margin="3px 0";steps.append(li)});el.append(steps);
  const status=document.createElement("div");status.dataset.ttsStatus="";status.style.cssText="font-size:12px;color:#a9e8ff;margin:6px 0;";status.textContent="Yüklemek tek başına yeterli olmayabilir. Yalnızca Türkçe ses kullanılır.";el.append(status);
 }
 const row=document.createElement("div");row.style.cssText="display:flex;gap:10px;margin-top:10px";
 const retry=document.createElement("button");retry.type="button";retry.textContent="Tekrar dene";retry.style.cssText="flex:1;min-height:44px;padding:9px 10px;border:0;border-radius:10px;background:#367ce8;color:white";
 retry.onclick=async()=>{if(retry.disabled)return;retry.disabled=true;await window.ArenaTTS.stop();dismissed=false;cache=null;pending=null;await refresh();if(warning!==el||dismissed)return;clearWarning();window.ArenaTTS.speak("Türkçe ses denemesi.");};
 const close=document.createElement("button");close.type="button";close.textContent="Kapat";close.style.cssText="min-height:44px;padding:9px 16px;border:1px solid #a9b5d0;border-radius:10px;background:transparent;color:white";close.onclick=()=>{dismissed=true;storeOpened=false;clearWarning()};
 row.append(retry,close);el.append(row);document.body.append(el);warning=el;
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

