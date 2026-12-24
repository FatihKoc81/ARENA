/* Closed Alpha Google sample TEST only; no wallet, owner diagnostic or paid purchases. */
(function(w){
 "use strict";
 if(!w||!w.Capacitor?.isNativePlatform?.())return;
 const c=w.Capacitor;
 function plugin(){try{return c.Plugins?.ArenaClosedDemoAds||c.registerPlugin?.("ArenaClosedDemoAds");}catch{return null;}}
 function notice(m){try{w.alert(m);}catch{}}
 let busy=false;
 // Normal games continue without demo interruptions. Never return reward success for a test ad.
 w.cemberReklam=(kind,done)=>{
  if(typeof done!=="function")return;
  if(kind==="odul"){notice("Kapalı testte oyun reklam ödülleri etkin değil. Market'teki Google TEST reklamı yalnızca gösterim içindir.");done(false);}else done(true);
 };
 w.arenaReklamDurum=()=>"Google örnek TEST reklamı · gerçek gelir ve ödül yok";
 w.arenaReklamOnayi=async()=>{if(busy)return false;busy=true;try{
  const p=plugin();const r=p&&await p.privacy();if(r?.testOnly!==true||r.rewardGranted!==false||r.state!=="privacy_closed"){notice("Reklam gizlilik seçenekleri şu anda kullanılamıyor.");return false;}return true;
 }catch{return false}finally{busy=false}};
 w.arenaVisibleSampleTest=async()=>{
  if(busy)return false;busy=true;
  try{
   const p=plugin(),s=p&&await p.status();
   if(s?.testOnly!==true||s?.sampleEnabled!==true||s?.rewardGranted!==false){notice("Google TEST reklamı bu sürümde kullanılamıyor.");return false;}
   if(w.confirm("Google örnek TEST reklamı ekranda gösterilecek. Gerçek gelir, altın veya can ödülü yok. Reklama tıklamayın; test bitince kapatın. Devam edilsin mi?")!==true)return false;
   const r=await p.showSample({explicitSampleConsent:true});
   if(r?.testOnly!==true||r?.rewardGranted!==false){notice("Güvenli TEST sonucu alınamadı.");return false;}
   if(r.state==="demo_shown_closed"&&r.shown===true){notice("Google örnek TEST reklamı gösterildi ve kapandı. Gerçek gelir veya ödül yok.");return true;}
   const m={ump_required:"Reklam gizlilik izni doğrulanamadı; TEST reklamı gösterilmedi.",demo_not_foreground:"Uygulama ön planda değildi; TEST reklamı gösterilmedi.",demo_already_used_or_busy:"Bu oturumda TEST reklamı zaten denendi veya işlem devam ediyor.",demo_load_timeout:"Google TEST reklamı yüklenirken zaman aşımına uğradı.",demo_show_timeout:"TEST reklamının kapanışı doğrulanamadı.",demo_not_confirmed:"TEST reklamının gösterimi doğrulanamadı."}[r.state]||
     ("Google TEST reklamı gösterilemedi"+(Number.isInteger(r.code)&&r.code>=0?" ("+(r.phase==="show"?"GMA gösterim kodu ":"GMA yükleme kodu ")+r.code+")":"."));
   notice(m);return false;
  }catch{notice("Google TEST reklamı tamamlanmadı.");return false;}finally{busy=false;}
 };
})(typeof window==="undefined"?null:window);
