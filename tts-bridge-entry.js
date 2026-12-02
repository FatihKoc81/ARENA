import { TextToSpeech } from '@capacitor-community/text-to-speech';
let sequence=0;
// Ses listesi bir kez sorulur (okuma şık şık yapıldığından her parçada sormak gecikme ekliyordu)
const voiceCache={};
async function getTurkishVoice(profile){
 const key=profile||"default";
 if(Object.prototype.hasOwnProperty.call(voiceCache,key))return voiceCache[key];
 const v=await findTurkishVoice(profile);
 if(v!==null)voiceCache[key]=v;
 return v;
}
// Türkçe sesler arasında en doğal olanı seçer. Android ses adları ("tr-tr-x-xxx-network") cinsiyet
// söylemez; erkek profil için adı erkek gibi görünen ses, yoksa kadın profilden FARKLI bir Türkçe ses
// seçilir (aranan erkekle kadın aynı sesle konuşmasın). Ağ (network) sesleri daha az robotiktir.
async function findTurkishVoice(profile){
 try{
  const result=await TextToSpeech.getSupportedVoices();
  const voices=(result.voices||[]).map((v,index)=>({...v,index})).filter(v=>/^tr([-_]|$)/i.test(v.lang||""));
  if(!voices.length)return null;
  const ad=v=>(v.name||"")+" "+(v.voiceURI||"");
  const male=/\bmale\b|erkek|\bman\b|bariton|baritone|ahmet|mehmet|yusuf|burak|kerem|emre/i;
  const female=/female|kadın|kadin|woman|emel|seda|filiz|yelda/i;
  const quality=v=>(/network|neural|natural|premium|wavenet|enhanced/i.test(ad(v))||v.localService===false?0:10)+(/local|compact|low/i.test(ad(v))?3:0);
  voices.sort((a,b)=>quality(a)-quality(b)||String(a.voiceURI||"").localeCompare(String(b.voiceURI||"")));
  if(profile!=="male"){
   const k=voices.find(v=>female.test(ad(v)))||voices.find(v=>!male.test(ad(v)))||voices[0];
   return k.index;
  }
  const e=voices.find(v=>male.test(ad(v)));
  if(!yerel())window.ArenaTTS.erkekVar=!!e;
  if(e)return e.index;
  const kadin=await getTurkishVoice("default");
  const farkli=voices.find(v=>v.index!==kadin&&!female.test(ad(v))&&quality(v)<10)||voices.find(v=>v.index!==kadin);
  return (farkli||voices[0]).index;
 }catch(e){return null;}
}
// Ton doğal; hız biraz yavaş (0.9) ki diksiyon anlaşılır olsun. Yapay ton değişimi sesi robotik yapıyordu.
async function say(text,voice,profile){
 const options={text,lang:"tr-TR",rate:0.85,pitch:1.0,volume:1,queueStrategy:0};
 if(voice!==null&&voice!==undefined)options.voice=voice;
 await TextToSpeech.speak(options);
}
// ---- ARENA yerel ses eklentisi (ArenaSes): sesin perdesi ölçülerek erkek/kadın ayrılır (APK içinde)
const ERKEK_HZ=165;
function yerel(){try{const C=window.Capacitor;return (C&&C.Plugins&&C.Plugins.ArenaSes)||null;}catch(e){return null;}}
let yerelListe=null,yerelSoz=null;
function yerelSesler(){
 if(yerelListe)return Promise.resolve(yerelListe);
 const P=yerel();if(!P||typeof P.sesler!=="function")return Promise.resolve(null);
 if(!yerelSoz)yerelSoz=P.sesler().then(r=>{yerelListe=(r&&r.sesler)||[];window.ArenaTTS.erkekVar=yerelListe.some(v=>v.f0>0&&v.f0<ERKEK_HZ);return yerelListe;}).catch(()=>{yerelSoz=null;return null;});
 return yerelSoz;
}
// Kaliteli (yüksek quality), kurulu, cihazda çalışan ses öne
function sirala(l){return l.slice().sort((a,b)=>(b.kalite||0)-(a.kalite||0)||(a.ag?1:0)-(b.ag?1:0)||String(a.ad).localeCompare(String(b.ad)));}
function yerelAdaylar(liste,profile){
 const olc=liste.filter(v=>v.kurulu!==false&&v.f0>0);
 return sirala(olc.filter(v=>profile==="male"?v.f0<ERKEK_HZ:v.f0>=ERKEK_HZ));
}
async function yerelSoyle(text,profile){
 const P=yerel();if(!P)return false;
 const liste=await yerelSesler();if(!liste)return false;
 const aday=yerelAdaylar(liste,profile),no=sequence;
 if(!aday.length&&profile==="male")return false; // erkek ses yoksa eski yola düş
 if(!aday.length){await P.konus({metin:text,ses:null,hiz:0.9});return true;}
 // İnternet sesi açılmazsa (çevrimdışı) sıradaki sese geç; durdurulduysa tekrar deneme
 for(const v of aday.slice(0,3)){
  const r=await P.konus({metin:text,ses:v.ad,hiz:0.9});
  if(!r||r.tamam!==false||no!==sequence)return true;
 }
 return true;
}

window.ArenaTTS={
 speakParts:async(question,answers,profile)=>{
  const id=++sequence;
  await TextToSpeech.stop();
  const voice=await getTurkishVoice(profile);
  if(id!==sequence)return;
  await say("Soru. "+question,voice,profile);
 },
 erkekVar:false, // adı erkek olduğunu söyleyen bir Türkçe ses bulunduysa true (Android adları çoğu zaman söylemez)
 hazirla:()=>yerelSesler().then(l=>l||getTurkishVoice("male")).catch(()=>null),
 speak:async(text,profile)=>{
  try{if(await yerelSoyle(text,profile))return;}catch(e){}
  const voice=await getTurkishVoice(profile);await say(text,voice,profile);
 },
 stop:async()=>{sequence++;try{const P=yerel();if(P&&P.dur)await P.dur();}catch(e){}await TextToSpeech.stop();}
};

setTimeout(()=>{try{window.ArenaTTS.hazirla();}catch(e){}},1500);
