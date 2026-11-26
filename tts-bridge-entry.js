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
  window.ArenaTTS.erkekVar=!!e;
  if(e)return e.index;
  const kadin=await getTurkishVoice("default");
  const farkli=voices.find(v=>v.index!==kadin&&!female.test(ad(v))&&quality(v)<10)||voices.find(v=>v.index!==kadin);
  return (farkli||voices[0]).index;
 }catch(e){return null;}
}
// Ton doğal; hız biraz yavaş (0.9) ki diksiyon anlaşılır olsun. Yapay ton değişimi sesi robotik yapıyordu.
async function say(text,voice,profile){
 const options={text,lang:"tr-TR",rate:0.9,pitch:1.0,volume:1,queueStrategy:0};
 if(voice!==null&&voice!==undefined)options.voice=voice;
 await TextToSpeech.speak(options);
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
 hazirla:()=>getTurkishVoice("male").catch(()=>null),
 speak:async(text,profile)=>{const voice=await getTurkishVoice(profile);await say(text,voice,profile);},
 stop:async()=>{sequence++;await TextToSpeech.stop();}
};

setTimeout(()=>{try{window.ArenaTTS.hazirla();}catch(e){}},1500);
