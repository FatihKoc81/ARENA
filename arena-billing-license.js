// Play billing bridge. Test and live modes are mutually exclusive native build gates.
// Purchased wallet is never merged into local free/bozdurma/wager balances.
(function(){
 if(!window.ARENA_PLAY)return;
 var ROOT="https://arena-bildirim.fatihkoc7.workers.dev",state=null,epoch=0,listenerStarted=false,refreshing=null,refreshEpoch=-1;
 var labels={arena_gold_1000:"1.000 altın",arena_gold_3000:"3.000 altın",arena_gold_7500:"7.500 altın",arena_gold_20000:"20.000 altın",arena_diamonds_20:"20 elmas",arena_diamonds_60:"60 elmas",arena_diamonds_150:"150 elmas",arena_diamonds_400:"400 elmas",arena_premium_monthly:"Premium (aylık)"};
 function esc(x){return String(x).replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));}
 function known(id){return Object.hasOwn(labels,id);}
 function current(){return window.firebase&&firebase.apps&&firebase.apps.length?firebase.auth().currentUser:null;}
 function native(){return window.Capacitor&&Capacitor.isNativePlatform()&&Capacitor.Plugins&&Capacitor.Plugins.ArenaBilling;}
 function validUser(u){return !!u&&!u.isAnonymous&&current()?.uid===u.uid;}
 function route(mode){if(mode==="license")return ROOT+"/billing/v2";if(mode==="live")return ROOT+"/billing/live/v1";throw Error("billing_mode_disabled");}
 function testOnly(mode){return mode==="license";}
 function accountValid(x){return typeof x==="string"&&/^[0-9a-f]{64}$/.test(x);}
 async function fresh(u){if(!validUser(u))throw Error("login_required");var token=await u.getIdToken(true);if(!validUser(u))throw Error("account_changed");return token;}
 async function call(mode,path,body,u){
  u=u||current();var token=await fresh(u);
  var opts={headers:{Authorization:"Bearer "+token},redirect:"error",cache:"no-store"};
  if(body){opts.method="POST";opts.headers["Content-Type"]="application/json";opts.body=JSON.stringify(body);}
  var r=await fetch(route(mode)+path,opts);if(!r.ok){var err=Error("billing_unavailable");err.status=r.status;throw err;}
  var data=await r.json();
  if(!validUser(u)||data.testOnly!==testOnly(mode))throw Error("account_or_mode_changed");
  return data;
 }
 function wallet(mode,w){
  if(!w||w.testOnly!==testOnly(mode)||!["gold","diamonds","continues","premiumUntil"].every(k=>Number.isSafeInteger(w[k])&&w[k]>=0)||typeof w.adFree!=="boolean")throw Error("invalid_wallet");
  if(mode==="license"&&(!Number.isSafeInteger(w.ultraUntil)||w.ultraUntil<0))throw Error("invalid_test_wallet");
  if(mode==="live"&&(!["goldDebt","diamondsDebt"].every(k=>Number.isSafeInteger(w[k])&&w[k]>=0)||typeof w.premium!=="boolean"||w.voiceAvailable!==false))throw Error("invalid_live_wallet");
  return w;
 }
 function available(){return !!state&&validUser(current())&&current().uid===state.uid;}
 function same(s){return available()&&state===s&&s.epoch===epoch;}
 async function reset(){epoch++;state=null;try{await native()?.invalidateSession?.();}catch{}}
 function label(){return state?.mode==="live"?"Google Play Market":"Google Play lisans testi (sanal ödeme)";}
 async function refresh(){
  if(refreshing&&refreshEpoch===epoch)return refreshing;
  var e=epoch,u=current(),plugin=native();if(!plugin||!validUser(u))return;
  refreshEpoch=e;var promise=(async()=>{
   try{
    var l=await plugin.listProducts();if(e!==epoch||!validUser(u)||!["license","live"].includes(l.mode)||l.testOnly!==testOnly(l.mode)||l.checkoutEnabled!==true)return;
    var mode=l.mode,a=await call(mode,"/config",null,u);
    if(!accountValid(a.accountId)||typeof a.checkoutEnabled!=="boolean"||e!==epoch||!validUser(u))return;
    var w=wallet(mode,await call(mode,"/balance",null,u));if(e!==epoch||!validUser(u))return;
    // A live SKU cannot be shown for sale unless the server explicitly authorizes its delivery.
    var allowed=mode==="license"?Object.keys(labels):Array.isArray(a.allowedProducts)?a.allowedProducts.filter(known):[];
    var old=state&&state.uid===u.uid&&state.mode===mode&&state.account===a.accountId?state:null;
    state={uid:u.uid,mode,account:a.accountId,epoch:e,wallet:w,updated:Date.now(),checkout:a.checkoutEnabled===true,soloEnabled:a.soloEnabled===true,
        items:(Array.isArray(l.items)?l.items:[]).filter(x=>known(x.id)&&allowed.includes(x.id)&&typeof x.price==="string"&&x.price.trim()&&x.price.length<=64&&!x.blocked&&(x.id==="arena_premium_monthly"?x.kind==="subs":x.kind==="inapp")),
        pending:new Set(old?.pending||[]),launching:old?.launching||false,syncing:false,status:old?.status||""};
    var next=state;if(!listenerStarted){listenerStarted=true;try{await plugin.addListener("purchasesUpdated",function(data){void handleEvent(data);});}catch{listenerStarted=false;throw Error("listener_unavailable");}}
    if(same(next))await sync(next);
   }catch{if(e===epoch&&state?.uid===u.uid){state.checkout=false;state.updated=0;state.status="Bağlantı bekleniyor; satın alma kapalı.";} }
  })();
  refreshing=promise;try{await promise;}finally{if(refreshing===promise)refreshing=null;}
 }
 async function updateBalance(s){
  var w=wallet(s.mode,await call(s.mode,"/balance",null,current()));
  if(same(s)){s.wallet=w;s.updated=Date.now();}
 }
 async function process(s,data,full){
  if(!same(s)||data?.mode!==s.mode||data.accountId!==s.account||!Array.isArray(data.purchases))return;
  var unresolved=new Set(full?[]:s.pending);
  for(var p of data.purchases){
   if(!same(s))return;
   if(!known(p.productId)||p.kind!==(p.productId==="arena_premium_monthly"?"subs":"inapp"))continue;
   if(p.state==="pending"){unresolved.add(p.productId);s.status="Google Play ödemenin tamamlanmasını bekliyor.";continue;}
   if(p.state!=="purchased"||typeof p.purchaseToken!=="string"||p.purchaseToken.length<1||p.purchaseToken.length>4096)continue;
   unresolved.add(p.productId);
   try{
    // Never grant locally; only the verified server receipt and subsequent wallet are authoritative.
    var v=await call(s.mode,p.kind==="subs"?"/subscription":"/verify",{productId:p.productId,purchaseToken:p.purchaseToken},current());
    if(!same(s))return;
    if(v.ok===false)throw Error("receipt_not_final");
    unresolved.delete(p.productId);s.status="Google Play makbuzu doğrulandı.";
   }catch(e){s.status=e.status===409?"Google Play ödeme sonucu henüz kesin değil.":"Ödeme doğrulaması bekliyor; yeniden satın alma yapma.";}
  }
  if(!same(s))return;
  try{await updateBalance(s);if(!same(s))return;s.pending=unresolved;}
  catch{if(same(s)){s.pending=new Set([...s.pending,...unresolved]);s.updated=0;s.checkout=false;s.status="Bakiye doğrulaması bekliyor; yeniden ödeme yapma.";}}
 }
 async function sync(s){
  if(!same(s)||s.syncing)return;s.syncing=true;
  try{
   var u=current(),token=await fresh(u);if(!same(s))return;
   var data=await native().sync({mode:s.mode,accountId:s.account,firebaseIdToken:token});
   if(!same(s)||data?.mode!==s.mode||data.accountId!==s.account)throw Error("restore_mismatch");
   await process(s,data,true);if(same(s))s.launching=false;
  }catch{if(same(s)){s.status="Google Play makbuzları alınamadı. Tekrar dene.";s.checkout=false;}}
  finally{if(same(s))s.syncing=false;}
 }
 async function handleEvent(data){
  var s=state;if(!same(s)||data?.mode!==s.mode||data.accountId!==s.account)return;
  s.launching=false;
  if(data.code===1){s.status="Satın alma iptal edildi.";if(same(s))open(null);return;}
  if(data.code!==0){s.status="Google Play ödeme işlemi tamamlanmadı. Makbuzu kontrol et.";if(same(s))open(null);return;}
  await process(s,data,false);if(same(s))open(null);
 }
 async function buy(id){
  var s=state;if(!same(s)||!s.checkout||s.launching||s.syncing||s.pending.size||Date.now()-s.updated>120000||!s.items.some(x=>x.id===id))return;
  var item=s.items.find(x=>x.id===id),u=current(),test=s.mode==="license";
  var title=test?"Google Play test ödemesi":"Google Play satın alma",desc=test?
    "Yalnız Google Play’in TEST kartını seç. Gerçek kart veya ücret görürsen İPTAL et. Test bakiyesi ayrıdır.":
    labels[id]+" · "+esc(item.price)+(id==="arena_premium_monthly"?" / ay. Google Play aboneliği iptal edilene kadar yenilenir.":" tek seferlik satın alma.")+" Gerçek ödeme Google Play ekranında onaylanır.";
  window.Ekonomi.sor(title,desc,[{t:test?"Test kartı kullanacağım":"Google Play’e geç",f:async function(){
   if(!same(s)||s.launching||s.syncing||s.pending.size||!validUser(u))return;s.launching=true;
   try{
    var a=await call(s.mode,"/config",null,u);
    if(!same(s)||a.checkoutEnabled!==true||a.accountId!==s.account||(s.mode==="live"&&(!Array.isArray(a.allowedProducts)||!a.allowedProducts.includes(id))))throw Error("checkout_denied");
    var login=await fresh(u);if(!same(s))throw Error("account_changed");
    await native().launch({mode:s.mode,productId:id,accountId:s.account,firebaseIdToken:login,testCardConfirmed:test,livePurchaseConfirmed:!test});
   }catch{if(same(s)){s.launching=false;s.status="Google Play satın alma başlatılamadı; ücret doğrulanmadı.";window.Ekonomi.sor("Ödeme başlatılamadı","Google Play işlemini ve bağlantıyı kontrol et. Makbuz doğrulanmadan yeniden ödeme yapma.",[{t:"Kapat",f:function(){}}]);}}
  }},{t:"İptal",f:function(){}}]);
 }
 async function exchange(item,geri){
  var s=state;if(!same(s)||s.mode!=="license")return;
  try{var r=await call("license","/spend",{actionId:crypto.randomUUID(),item},current());if(same(s)){s.wallet=wallet("license",r);s.updated=Date.now();}}
  catch{/* Test-only continuation; no automatic debit retry with a new id. */}
  open(geri);
 }
 function adFree(){return available()&&Date.now()-state.updated<=120000&&state.wallet.adFree===true&&state.wallet.premiumUntil>Date.now()&&(state.mode==="license"||state.wallet.premium===true);}
 function adEligibility(){if(!available()||!state.updated||Date.now()-state.updated>120000)return "unknown";if(adFree())return "ad-free";if(state.launching||state.syncing||state.pending.has("arena_premium_monthly"))return "unknown";return "allow";}
 function soloContext(s){
  var key=s.epoch+"|"+s.mode+"|"+s.account,valid=()=>available()&&state.epoch===s.epoch&&state.mode===s.mode&&state.account===s.account&&state.uid===s.uid&&state.soloEnabled===true;
  return {key,mode:s.mode,valid,request:async function(path,body){
    if(!valid()||!["/solo/state","/solo/start","/solo/answer","/solo/continue","/solo/exchange"].includes(path))throw Error("solo_unavailable");
    return call(s.mode,path,body,current());
  },update:function(x){if(valid()){state.wallet={...state.wallet,gold:x.gold,diamonds:x.diamonds,continues:x.continues,goldDebt:x.goldDebt,diamondsDebt:x.diamondsDebt};}}};
 }
 function open(geri){
  if(!available())return;
  var s=state,w=s.wallet,ops=[];
  if(s.checkout&&!s.launching&&!s.syncing&&!s.pending.size&&Date.now()-s.updated<=120000)s.items.forEach(x=>ops.push({t:(s.mode==="license"?"Test · ":"")+labels[x.id]+" · "+x.price+(x.kind==="subs"?"/ay":""),f:function(){buy(x.id);}}));
  if(s.soloEnabled&&window.ArenaSoloMarket)ops.push({t:"Milyoner · Güvenli tek kişilik",f:function(){window.ArenaSoloMarket.open(soloContext(s),function(){open(geri);});}});
  if(!s.soloEnabled&&s.mode==="license"&&s.updated&&w.gold>=200)ops.push({t:"5 devam hakkı · 200 test altını",f:function(){exchange("continue_5",geri);}});
  if(!s.soloEnabled&&s.mode==="license"&&s.updated&&w.gold>=500)ops.push({t:"15 devam hakkı · 500 test altını",f:function(){exchange("continue_15",geri);}});
  ops.push({t:"Satın alımları geri yükle / bakiyeyi yenile",f:async function(){await refresh();if(available())open(geri);}});
  ops.push({t:"Kapat",c:"gri",f:function(){if(geri)geri();}});
  var prefix=s.mode==="license"?"Sanal ödeme. Ayrı test bakiyesi: ":"Google Play satın alınmış bakiye: ";
  var summary=s.updated?prefix+w.gold+" altın · "+w.diamonds+" elmas"+(" · "+w.continues+" devam hakkı"):"Bakiye doğrulanıyor.";
  if(s.mode==="live"&&s.updated&&(w.goldDebt||w.diamondsDebt))summary+=" · İade düzeltmesi bekleyen borç var.";
  if(adFree())summary+=" · Premium aktif.";
  if(s.status)summary+=" "+s.status;if(!s.checkout)summary+=" Satın alma şu anda kapalı.";
  window.Ekonomi.sor(label(),summary,ops);
 }
 window.ArenaBillingMarket={available,open,refresh,adFree,adEligibility,label,ultraVoice:function(){return false;}};
 // Keep compatibility with existing isolated license fixture; all server mode checks remain explicit.
 window.ArenaBillingLicenseTest=window.ArenaBillingMarket;
 window.addEventListener("focus",function(){void refresh();});
 var start=function(){if(window.firebase&&firebase.apps&&firebase.apps.length){firebase.auth().onAuthStateChanged(async function(){await reset();await refresh();});return;}setTimeout(start,500);};
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start);else start();
})();
