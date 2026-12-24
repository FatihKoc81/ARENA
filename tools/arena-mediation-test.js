/* Isolated mediation verification; normal source and production ads remain untouched. */
(function(w){
 "use strict";
 if(!w||!w.Capacitor?.isNativePlatform?.())return;
 const c=w.Capacitor;
 function notice(m){try{w.alert(m);}catch{}}
 function get(){try{return c.Plugins?.ArenaMediationTest||c.registerPlugin?.("ArenaMediationTest");}catch{return null;}}
 // Do not request even sample ads or alter balances in this exact verification artifact.
 // Nonrewarded transitions continue without blocking the game.
 w.cemberReklam=(kind,done)=>{if(typeof done==="function")done(kind!=="odul");};
 w.arenaReklamOnayi=()=>{notice("Reklam bağlantı doğrulaması: ağ kapalı, hiçbir reklam isteği gönderilmedi.");return Promise.resolve(false);};
 w.arenaReklamDurum=()=>"AdMob + Unity Ads · doğrulama sürümü · reklam isteği kapalı";
 let busy=false;
 w.arenaVisibleSampleTest=async()=>{
  if(busy)return false;busy=true;
  try{
   const p=get(),s=p&&await p.status();
   if(s?.testOnly!==true||s?.networkArmed!==true||s?.rewardGranted!==false){notice("Google örnek TEST reklamı bu sürümde kapalı.");return false;}
   if(w.confirm("Google örnek TEST reklamı ekranda gösterilecek. Bu gerçek gelir veya oyun ödülü değildir. Reklama tıklamayın; test bitince kapatın. Devam edilsin mi?")!==true)return false;
   const r=await p.showVisibleSample({explicitVisibleSampleConsent:true});
   if(r?.testOnly!==true||r?.rewardGranted!==false){notice("Güvenli TEST sonucu alınamadı.");return false;}
   if(r.state==="demo_shown_closed"&&r.shown===true){notice("Google örnek TEST reklamı gösterildi ve kapandı. Gerçek gelir veya ödül yok.");return true;}
   const m={ump_required:"Reklam gizlilik izni doğrulanamadı; TEST reklamı gösterilmedi.",demo_privacy_or_test_mode_required:"Gizlilik veya test modu sağlanmadı.",demo_already_used_or_busy:"Bu oturumda TEST reklamı zaten denendi veya işlem devam ediyor.",demo_load_timeout:"Google örnek TEST reklamı zaman aşımına uğradı.",demo_not_foreground:"Uygulama ön planda değildi; reklam gösterilmedi.",demo_show_timeout:"TEST reklamının kapanışı doğrulanamadı.",demo_not_confirmed:"TEST reklam gösterimi doğrulanamadı."}[r.state]||("Google örnek TEST reklamı gösterilemedi"+(Number.isInteger(r.code)&&r.code>=0?" (kod "+r.code+")":"."));
   notice(m);return false;
  }catch{notice("Google örnek TEST reklamı tamamlanmadı.");return false;}finally{busy=false;}
 };
 w.arenaMediationTest=async()=>{
  if(busy)return false;busy=true;
  try{
   let p=get();if(!p){notice("Reklam doğrulama eklentisi yok.");return false;}
   const s=await p.status();
   if(s?.testOnly!==true||s?.rewardGranted!==false||s?.adapterPresent!==true){notice("AdMob/Unity bağdaştırıcısı doğrulanamadı.");return false;}
   if(s.networkArmed!==true){notice("AdMob + Unity Ads bağdaştırıcısı yüklü. Test ağı kapalı. Reklam isteği veya ödül yok.");return false;}
   if(w.confirm("Yalnızca kayıtlı test cihazında reklam tanılamasını aç. Gerçek ödül yok.")!==true)return false;
   let prep=await p.prepareConsent({explicitTestConsent:true});
   const messages={consent_ready:"İzin doğrulandı.",admob_test_device_required:"AdMob test cihazı doğrulanamadı.",ump_required:"Reklam gizlilik izni henüz doğrulanmadı.",unity_test_required:"Unity test modu doğrulanamadı.",network_disabled:"Test ağı kapalı."};
   if(prep?.testOnly!==true||prep?.rewardGranted!==false){notice("Güvenli doğrulama yanıtı alınamadı.");return false;}
   if(prep.state==="admob_test_device_required"){
    if(w.confirm("AdMob cihazı henüz SDK tarafından doğrulanmadı. Google'ın resmi örnek test reklamı yalnızca bir kez YÜKLENSİN (gösterim/ödül yok). İzninle sadece bu uygulamadaki SDK test kodu cihazda doğrulanmaya çalışılır; kod kaydedilmez veya gönderilmez.")!==true)return false;
    const sample=await p.bootstrapSample({explicitSampleConsent:true});
    if(sample?.testOnly!==true||sample?.rewardGranted!==false){notice("Güvenli örnek test sonucu alınamadı.");return false;}
    if(sample.state!=="sdk_test_ready"){
      let msg=sample.sampleLoaded===true?"Google örnek test reklamı yüklendi (gösterilmedi).":"Google örnek test reklamı yüklenemedi.";
      if(sample.state==="ump_required")msg="Reklam gizlilik izni henüz doğrulanmadı. Örnek reklam istenmedi.";
      else if(sample.state==="sample_only_sdk_unverified"||sample.state==="sample_failed_sdk_unverified")msg+=" AdMob SDK test cihazı doğrulanamadı; kendi reklam birimleri denenmedi.";
      else msg+=" Kendi reklam birimleri denenmedi.";
      notice(msg);return false;
    }
    prep=await p.prepareConsent({explicitTestConsent:true});
   }
   if(prep?.testOnly!==true||prep?.rewardGranted!==false||prep.state!=="consent_ready"){notice(messages[prep?.state]||"Reklam tanılama kullanılabilir değil.");return false;}
   const results=[];let loaded=0;
   for(const [kind,label] of [["rewarded","Ödüllü"],["interstitial","Geçiş"]]){
    const r=await p.probeLoad({kind,explicitTestConsent:true});
    if(r?.testOnly!==true||r?.rewardGranted!==false){notice("Güvenli doğrulama yanıtı alınamadı.");return false;}
    const network={unity:"Unity",admob:"AdMob",other_or_unknown:"Bilinmeyen ağ"}[r.network];
    if(r.state==="loaded_no_show"&&network)loaded++;
    results.push(label+": "+(r.state==="loaded_no_show"&&network?network+" yüklendi (gösterilmedi)":(messages[r.state]||"Yükleme yok / hata "+(Number.isInteger(r.code)?r.code:""))));
   }
   notice(results.join("\n")+"\nReklam gösterilmedi. Gerçek ödül yok.");return loaded===2;
  }catch{notice("AdMob/Unity tanılama yapılamadı.");return false;}finally{busy=false;}
 };
})(typeof window==="undefined"?null:window);
