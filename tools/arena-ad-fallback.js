// Independent reward fallback; no remote request on page load, no simulated rewards.
(function(root,factory){
 const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;
 if(root)root.ArenaAdFallback=api;
})(typeof window!=='undefined'?window:null,function(){
 "use strict";
 const requestId=()=>{const x=new Uint8Array(16);globalThis.crypto.getRandomValues(x);return Array.from(x,b=>b.toString(16).padStart(2,'0')).join('');};
 function create({primary,backup,eligibility,askConsent,notify,makeId=requestId,allowLocalTestReward=false}){
  let busy=false;
  const safeNotice=s=>{try{notify(s);}catch{}};
  const allowed=()=>{try{return eligibility()==='allow';}catch{return false;}};
  async function runBackup(diagnostic){
   const none={completed:false,grant:false};
   // Test builds never accept a live mode claim. No real wallet or SSV connector.
   const info=await backup.status();if(info?.configured!==true||info?.testOnly!==true){safeNotice('Unity Ads: test bağlantısı henüz tanımlı değil.');return none;}
   if(!diagnostic&&!allowed())return none;
   if(await askConsent()!==true)return none;
   if(!diagnostic&&!allowed())return none;
   const id=makeId(),r=await backup.showRewarded({requestId:id,explicitTestConsent:true});
   if(r?.requestId!==id||r?.testOnly!==true||r?.state!=='completed'){safeNotice('Unity Ads: reklam tamamlanmadı; ödül verilmedi.');return none;}
   // Only a separately approved isolated Test game may award local test currency.
   // Owner-only Play diagnostic never changes any actual balance.
   safeNotice(diagnostic||!allowLocalTestReward?'Unity test reklamı tamamlandı. Gerçek altın veya ödeme değişmedi.':'Unity test reklamı tamamlandı.');
   return {completed:true,grant:!diagnostic&&allowLocalTestReward&&allowed()};
  }
  function show(kind,done){
   if(typeof done!=='function')return;
   if(busy){done(false);return;}busy=true;let finished=false,primaryHandled=false;
   const finish=v=>{if(finished)return;finished=true;busy=false;done(v===true);};
   try{primary(kind,(ok,meta)=>{
    if(finished||primaryHandled)return;primaryHandled=true;
    // Fallback only after a definitive no-fill BEFORE primary attempted to display.
    // No skip, after-show failure, timeouts, consent denials, or interstitial fallback.
    if(ok===true||kind!=='odul'||meta?.beforeShowNoFill!==true||meta?.showBegan!==false||!allowed()){finish(ok);return;}
    if(!backup){finish(false);return;}
    Promise.resolve().then(()=>runBackup(false)).then(x=>finish(x.grant),()=>{safeNotice('Unity Ads: bağlantı kurulamadı; ödül verilmedi.');finish(false);});
   });}catch{finish(false);}
  }
  async function diagnostic(){
   if(busy||!backup){safeNotice('Unity Ads: bağlantı hazır değil veya reklam devam ediyor.');return false;}
   busy=true;try{return (await runBackup(true)).completed;}catch{safeNotice('Unity Ads testi tamamlanmadı.');return false;}finally{busy=false;}
  }
  return {show,diagnostic,isBusy:()=>busy};
 }
 return {create};
});
