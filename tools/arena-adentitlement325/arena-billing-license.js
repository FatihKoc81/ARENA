// Isolated ARENA license testing. No production credits, entitlement or checkout.
(function(){
 if(!window.ARENA_PLAY)return;
 var API="https://arena-bildirim.fatihkoc7.workers.dev/billing/v2",state=null,listenerStarted=false,epoch=0;
 var adWallet=null,adPending=null,adIdentity=null,adGeneration=0,adReadAt=0,adManualAt=0,adResult={code:"not_checked",status:0};
 var AD_TTL=60000,AD_RETRY_WAIT=3000,AD_TIMEOUT=12000;
 // This gate is read-only and isolated from Play product, checkout, receipt and balance writes.
 // Only authenticated, test-only, current-account server responses can authorize ads.
 var labels={arena_gold_1000:"1.000 test altını",arena_gold_3000:"3.000 test altını",arena_gold_7500:"7.500 test altını",arena_gold_20000:"20.000 test altını",arena_diamonds_20:"20 test elmas",arena_diamonds_60:"60 test elmas",arena_diamonds_150:"150 test elmas",arena_diamonds_400:"400 test elmas",arena_premium_monthly:"Premium (aylık)",arena_ultra_monthly:"Ultra (aylık)"};
 function current(){return window.firebase&&firebase.apps&&firebase.apps.length?firebase.auth().currentUser:null;}
 async function call(path,body){
  var u=current();if(!u||u.isAnonymous)throw Error("login_required");
  var token=await u.getIdToken();
  if(current()?.uid!==u.uid)throw Error("account_changed");
  var opts={headers:{Authorization:"Bearer "+token},redirect:"error",cache:"no-store"};
  if(body){opts.method="POST";opts.headers["Content-Type"]="application/json";opts.body=JSON.stringify(body);}
  var r=await fetch(API+path,opts);
  if(!r.ok)throw Error("billing_unavailable");var data=await r.json();
  if(current()?.uid!==u.uid||data.testOnly!==true)throw Error("account_or_test_mode_changed");
  return data;
 }
 function native(){return window.Capacitor&&Capacitor.isNativePlatform()&&Capacitor.Plugins&&Capacitor.Plugins.ArenaBilling;}
 function available(){return !!state&&!!current()&&current().uid===state.uid;}
 function wallet(w){if(!w||!["gold","diamonds","continues","premiumUntil","ultraUntil"].every(k=>Number.isSafeInteger(w[k])&&w[k]>=0))throw Error("invalid_wallet");return w;}
 function close(){state=null;epoch++;}
 function resetAds(){var old=adPending;adGeneration++;adWallet=null;adPending=null;adIdentity=null;adReadAt=0;adManualAt=0;adResult={code:"not_checked",status:0};if(old)old.controller.abort();}
 function testNative(){try{return window.ARENA_TEST===true&&window.Capacitor&&Capacitor.isNativePlatform();}catch(_){return false;}}
 function adFailure(code,status){return {code:code,status:Number.isInteger(status)&&status>=400&&status<=599?status:0};}
 function adErrorText(f){
  var m={not_checked:"Reklam hakkı sunucudan henüz sorgulanmadı.",checking:"Reklam hakkı sunucudan kontrol ediliyor…",native_test_required:"Bu doğrulama yalnız ARENA Android Test sürümünde kullanılabilir.",login_required:"Google hesap bağlantısı henüz tamamlanmadı.",token_unavailable:"Google hesap doğrulaması alınamadı. Oturumunuzu kontrol edin.",authentication:"Google oturumu sunucu tarafından doğrulanamadı.",license_tester_required:"Bu Google hesabına sunucuda ARENA test kullanıcısı yetkisi verilmemiş.",server_forbidden:"Test reklam hakkı isteğine sunucu izin vermedi.",billing_not_enabled:"ARENA test sunucu bağlantısı henüz etkin değil.",market_v2_not_enabled:"ARENA test bakiye servisi sunucuda etkin değil.",not_found:"Test reklam hakkı sunucu yolu bulunamadı.",wallet_unavailable:"Test bakiye servisi şu anda hesap hakkını okuyamıyor.",billing_unavailable:"Test hesabı sunucusu şu anda yanıt veremiyor.",invalid_wallet:"Sunucudan geçerli test hesap hakkı bilgisi alınamadı.",test_mode:"Sunucu doğrulanmış test hesabı bilgisi döndürmedi.",network:"Test hesap servisine erişilemedi veya tarayıcı bağlantıyı engelledi.",timeout:"Test hesap servisi zamanında yanıt vermedi.",account_changed:"Hesap değişti. Yeniden kontrol edin.",http_error:"Test hesap servisi isteği tamamlayamadı."};
  return (m[f.code]||m.http_error)+(f.status?" (HTTP "+f.status+")":"");
 }
 function adEntitlement(){
  var u=current(),a=adWallet,now=Date.now();
  if(!testNative()||!u||u.isAnonymous||!a||u.uid!==a.uid||a.generation!==adGeneration||now<a.at||now-a.at>AD_TTL)return "unknown";
  var w=a.wallet;
  if(w.adFree===true)return Math.max(w.premiumUntil,w.ultraUntil)>now?"ad-free":"unknown";
  return w.adFree===false&&Math.max(w.premiumUntil,w.ultraUntil)<=now?"allow":"unknown";
 }
 function adEntitlementStatus(){
  var e=adEntitlement();
  if(e==="allow"||e==="ad-free")return {code:e,message:e==="allow"?"Test reklam hakkı doğrulandı.":"Bu test hesabı reklamsız."};
  var u=current(),f=!testNative()?adFailure("native_test_required"):!u||u.isAnonymous?adFailure("login_required"):adIdentity!==u.uid?adFailure("not_checked"):adResult;
  if(f.code==="allow"||f.code==="ad-free")f=adFailure("not_checked");
  return {code:f.code,status:f.status,message:adErrorText(f)};
 }
 function strictAdWallet(data){
  if(!data||data.testOnly!==true)throw adFailure("test_mode");
  var w;try{w=wallet(data);}catch(_){throw adFailure("invalid_wallet");}
  if(typeof w.adFree!=="boolean"||w.adFree!==(Math.max(w.premiumUntil,w.ultraUntil)>Date.now()))throw adFailure("invalid_wallet");
  return Object.freeze({...w});
 }
 async function readAdWallet(u,generation,signal){
  for(var attempt=0;attempt<2;attempt++){
   var token;
   try{token=await u.getIdToken(attempt===1);}catch(_){throw adFailure("token_unavailable");}
   if(signal.aborted)throw adFailure("timeout");
   if(current()?.uid!==u.uid||generation!==adGeneration)throw adFailure("account_changed");
   if(typeof token!=="string"||!token)throw adFailure("token_unavailable");
   var r;
   try{r=await fetch(API+"/balance",{method:"GET",headers:{Authorization:"Bearer "+token},redirect:"error",cache:"no-store",signal:signal});}catch(_){throw adFailure(signal.aborted?"timeout":"network");}
   if(signal.aborted)throw adFailure("timeout");
   if(current()?.uid!==u.uid||generation!==adGeneration)throw adFailure("account_changed");
   if(r.status===401&&attempt===0)continue; // Firebase official refresh, only once.
   var data=null;try{data=await r.json();}catch(_){}
   if(signal.aborted)throw adFailure("timeout");
   if(current()?.uid!==u.uid||generation!==adGeneration)throw adFailure("account_changed");
   if(!r.ok){
    var known={403:["license_tester_required"],503:["billing_not_enabled","market_v2_not_enabled","wallet_unavailable"],502:["billing_unavailable"]};
    var code=known[r.status]?.includes(data?.error)?data.error:({401:"authentication",403:"server_forbidden",404:"not_found",503:"wallet_unavailable",502:"billing_unavailable"}[r.status]||"http_error");
    throw adFailure(code,r.status);
   }
   return strictAdWallet(data);
  }
  throw adFailure("authentication",401);
 }
 function refreshAdEntitlement(force){
  var u=current(),now=Date.now();
  if(!testNative()||!u||u.isAnonymous){if(adIdentity!==null)resetAds();adResult=adFailure(!testNative()?"native_test_required":"login_required");return Promise.resolve(null);}
  if(adIdentity!==u.uid){resetAds();adIdentity=u.uid;}
  var gen=adGeneration;
  if(adPending&&adPending.uid===u.uid&&adPending.generation===gen)return adPending.promise;
  var access=adEntitlement();
  if(access!=="unknown")return Promise.resolve(adWallet.wallet);
  if(adReadAt&&now>=adReadAt&&now-adReadAt<AD_RETRY_WAIT&&(!force||adManualAt&&now>=adManualAt&&now-adManualAt<AD_RETRY_WAIT))return Promise.resolve(null);
  if(force)adManualAt=now;
  // No stale/fake eligibility when a fresh read is in progress, has failed, or auth changes.
  adWallet=null;adResult=adFailure("checking");
  var controller=new AbortController(),timer=null;
  var deadline=new Promise(function(_,reject){timer=setTimeout(function(){controller.abort();reject(adFailure("timeout"));},AD_TIMEOUT);});
  var pending={uid:u.uid,generation:gen,controller:controller,promise:null};
  pending.promise=Promise.race([readAdWallet(u,gen,controller.signal),deadline]).then(function(w){
   if(current()?.uid!==u.uid||gen!==adGeneration||controller.signal.aborted)return null;
   var stamp=Date.now();adWallet={uid:u.uid,generation:gen,wallet:w,at:stamp};adReadAt=stamp;adResult={code:w.adFree?"ad-free":"allow",status:0};return w;
  }).catch(function(f){
   if(current()?.uid===u.uid&&gen===adGeneration){adWallet=null;adReadAt=Date.now();adResult=f&&typeof f.code==="string"?adFailure(f.code,f.status):adFailure("network");}
   return null;
  }).finally(function(){clearTimeout(timer);if(adPending===pending)adPending=null;});
  adPending=pending;return pending.promise;
 }
 async function refresh(){
  close();var e=epoch,plugin=native(),u=current();if(!u||u.isAnonymous)return;
  try{
   var w=await refreshAdEntitlement(false);
   if(!plugin||!w||current()?.uid!==u.uid||e!==epoch)return;
   var a=await call("/config"),l=await plugin.listProducts();
   if(l.checkoutEnabled!==true||current()?.uid!==u.uid||e!==epoch)return;
   state={uid:u.uid,account:a.accountId,wallet:w,items:l.items.filter(x=>Object.hasOwn(labels,x.id)&&typeof x.price==="string"&&x.id!=="arena_ultra_monthly")};
   if(!listenerStarted){await plugin.addListener("purchasesUpdated",handle);listenerStarted=true;}
   await handle(await plugin.sync());
  }catch{if(e===epoch)state=null;}
 }
 async function handle(data){
  if(!available()||!Array.isArray(data.purchases))return;
  for(var p of data.purchases){
   var s=state;if(!available())return;
   try{
    var subs=p.kind==="subs"&&["arena_premium_monthly","arena_ultra_monthly"].includes(p.productId);
    if(!subs&&!Object.hasOwn(labels,p.productId)||p.productId==="arena_ultra_monthly")continue;
    var v=await call(subs?"/subscription":"/verify",p);
    if(v.ok&&available()&&state===s){state.wallet=wallet(v);resetAds();refreshAdEntitlement(false);}
   }catch{/* Never credit client-side; later sync retries. */}
  }
 }
 async function buy(id){
  if(!available()||!state.items.some(x=>x.id===id&&!x.blocked))return;
  try{var s=state,a=await call("/config");if(!available()||state!==s||a.accountId!==s.account)return;
  await native().launch({productId:id,accountId:s.account});}catch{}
 }
 async function exchange(item,geri){
  if(!available())return;
  var s=state;try{var r=await call("/spend",{actionId:crypto.randomUUID(),item:item});if(available()&&state===s){state.wallet=wallet(r);resetAds();refreshAdEntitlement(false);}}
  catch{/* No automatic debit retry with a different identifier. */}
  open(geri);
 }
 function adFree(){return available()&&state.wallet.adFree===true&&Math.max(state.wallet.premiumUntil,state.wallet.ultraUntil)>Date.now();}
 function open(geri){
  if(!available())return;
  var w=state.wallet,ops=state.items.map(x=>({t:labels[x.id]+" · "+x.price,f:function(){buy(x.id);}}));
  if(w.gold>=200)ops.push({t:"5 devam hakkı · 200 test altını",f:function(){exchange("continue_5",geri);}});
  if(w.gold>=500)ops.push({t:"15 devam hakkı · 500 test altını",f:function(){exchange("continue_15",geri);}});
  ops.push({t:"Kapat",c:"gri",f:function(){if(geri)geri();}});
  window.Ekonomi.sor("Google Play lisans testi","Sanal ödeme. Ayrı test bakiyesi: "+w.gold+" altın · "+w.diamonds+" elmas · "+w.continues+" devam hakkı."+(adFree()?" Premium test aktif.":""),ops);
 }
 window.ArenaBillingLicenseTest={available,open,refresh,adFree,adEntitlement,adEntitlementStatus,refreshAdEntitlement,ultraVoice:function(){return false;}};
 window.addEventListener("focus",refresh);
 var start=function(){if(window.firebase&&firebase.apps&&firebase.apps.length){firebase.auth().onAuthStateChanged(function(){resetAds();close();refresh();});return;}setTimeout(start,500);};
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start);else start();
})();
