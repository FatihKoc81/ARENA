/* Owner-only generated Android overlay; no public web or normal Play path changes. */
const fs=require('node:fs'), path=require('node:path');
const BUILD=1451, VERSION='1.0.292', START='/arena-owner-1451.html';
function replaceOnce(src,old,next,where){
 if(typeof old==='string'){if(src.split(old).length!==2)throw Error(where+' unexpected shape');}
 else {if(!src.match(old))throw Error(where+' missing anchor');}
 return src.replace(old,()=>next);
}
const bootstrap=String.raw`(function(){
 'use strict';
 Object.defineProperty(window,'ARENA_OWNER_BUILD',{value:Object.freeze({build:1451,version:'1.0.292'}),writable:false,configurable:false});
 // Only this Android build, same first-party loopback origin and exact own root worker/cache.
 const own=location.hostname==='localhost' && ['https:','http:'].includes(location.protocol);
 if(!own)return;
 async function cleanup(){
   try{
     if(navigator.serviceWorker?.getRegistrations){
       const regs=await navigator.serviceWorker.getRegistrations();
       await Promise.all(regs.filter(r=>{
         try{
           const scope=new URL(r.scope), candidates=[r.active,r.waiting,r.installing].filter(Boolean);
           return scope.origin===location.origin&&scope.pathname==='/'&&candidates.length>0&&candidates.every(w=>{const u=new URL(w.scriptURL);return u.origin===location.origin&&u.pathname==='/sw.js';});
         }catch{return false}
       }).map(r=>r.unregister().catch(()=>false)));
     }
   }catch{}
   try{if(window.caches)await caches.delete('arena-20261126-telefon1');}catch{}
 }
 void cleanup();
})();`;
function patchHtml(s){
 const mark='<script>window.ARENA_PLAY=true;</script>';
 s=replaceOnce(s,mark,mark+'<script src="arena-owner-boot-1451.js?v=1451"></script>','Play marker');
 const sw=s.match(/<script>\s*if \("serviceWorker" in navigator\) \{[\s\S]*?<\/script>/);
 if(!sw||!sw[0].includes('navigator.serviceWorker.register("sw.js"'))throw Error('unexpected native SW block');
 s=replaceOnce(s,sw[0],'<!-- owner Android build: no service worker registration -->','native SW block');
 s=s.replace(/(<script\b[^>]*\bsrc=")([^"]+)(")/gi,(all,a,p,b)=>{
   if(/^(?:https?:|\/\/|data:|blob:)/i.test(p))return all;
   let u=p.split('?')[0], q=p.includes('?')?p.slice(p.indexOf('?')+1)+'&':'';
   const renamed={'arena-billing-license.js':'arena-billing-owner-1451.js','ekonomi.js':'ekonomi-owner-1451.js','menu.js':'menu-owner-1451.js','arena-tasarim.js':'arena-tasarim-owner-1451.js','oyun-giris.js':'oyun-giris-owner-1451.js','tank-arena.js':'tank-arena-owner-1451.js','auth.js':'auth-owner-1451.js'};
   return a+(renamed[u]||u)+'?'+q+'arenaBuild=1451'+b;
 });
 // Native app-start path is unique; no cached HTML can become this build by ignoring query.
 if(s.includes('navigator.serviceWorker.register("sw.js"'))throw Error('native SW registration remained');
 return s;
}
function patchBilling(src){
 let s=src;
 const R=(old,next,where)=>{s=replaceOnce(s,old,next,where)};
 R('function known(id){return Object.hasOwn(labels,id);}',
 'function known(id){return Object.hasOwn(labels,id);}\n'+
 ' var stage="not_started", publisherReady=false, nativeBuild="checking";\n'+
 ' function mark(e,v){if(e===epoch)stage=v;}\n'+
 ' function diagnostic(){return Object.freeze({build:1451,version:"1.0.292",nativeBuild,stage,publisherReady});}\n'+
 ' async function checkNative(){try{var a=await window.Capacitor?.Plugins?.App?.getInfo?.();nativeBuild=a?.id==="com.fatihkoc.arena.mobile"&&String(a.build)==="1451"&&a.version==="1.0.292"?"matched":"mismatch";}catch{nativeBuild="unavailable";}return nativeBuild;}\n'+
 ' function errStage(err,phase){var allowed=["billing_not_enabled","billing_login_required","license_tester_required","first_gold_test_only","publisher_not_ready","billing_unavailable","wallet_unavailable"];if(err?.safeCode&&allowed.includes(err.safeCode))return phase+"_"+err.safeCode;if([401,403,404,429,502,503].includes(err?.status))return phase+"_http_"+err.status;return phase+"_failed";}','diagnostic');
 R('var r=await fetch(route(mode)+path,opts);if(!r.ok){var err=Error("billing_unavailable");err.status=r.status;throw err;}',
 'var r=await fetch(route(mode)+path,opts);if(!r.ok){var err=Error("billing_unavailable");err.status=r.status;try{var raw=await r.json();if(typeof raw?.error==="string"&&["billing_not_enabled","billing_login_required","license_tester_required","first_gold_test_only","publisher_not_ready","billing_unavailable","wallet_unavailable"].includes(raw.error))err.safeCode=raw.error;}catch{}throw err;}','safe response');
 R('async function reset(){epoch++;state=null;try{await native()?.invalidateSession?.();}catch{}}',
 'async function reset(){epoch++;state=null;stage="not_started";publisherReady=false;try{await native()?.invalidateSession?.();}catch{}}','reset');
 R('var e=epoch,u=current(),plugin=native();if(!plugin||!validUser(u))return;',
 'var e=epoch,u=current(),plugin=native();if(!plugin){mark(e,"native_missing");return;}if(!validUser(u)){mark(e,"login_required");return;}','early stages');
 R('refreshEpoch=e;var promise=(async()=>{\n   try{\n    var l=await plugin.listProducts();if(e!==epoch||!validUser(u)||!["license","live"].includes(l.mode)||l.testOnly!==testOnly(l.mode)||l.checkoutEnabled!==true)return;\n    var mode=l.mode,a=await call(mode,"/config",null,u);\n    if(!accountValid(a.accountId)||typeof a.checkoutEnabled!=="boolean"||e!==epoch||!validUser(u))return;\n    var w=wallet(mode,await call(mode,"/balance",null,u));if(e!==epoch||!validUser(u))return;',
 'refreshEpoch=e;var phase="native";var promise=(async()=>{\n   try{\n    publisherReady=false;mark(e,"native_check");if(await checkNative()!=="matched"){mark(e,"native_version_mismatch");return;}\n    if(e!==epoch||!validUser(u))return;mark(e,"native_catalog");\n    var l=await plugin.listProducts();if(e!==epoch||!validUser(u))return;if(l.mode!=="license"||l.testOnly!==true||l.checkoutEnabled!==true){mark(e,"native_mode_denied");return;}\n    phase="config";mark(e,"config_check");var mode=l.mode,a=await call(mode,"/config",null,u);\n    if(e!==epoch||!validUser(u))return;if(!accountValid(a.accountId)||typeof a.checkoutEnabled!=="boolean"||a.publisherReady!==true){mark(e,"config_invalid");return;}publisherReady=true;\n    phase="wallet";mark(e,"wallet_check");var w=wallet(mode,await call(mode,"/balance",null,u));if(e!==epoch||!validUser(u))return;mark(e,a.checkoutEnabled?"test_checkout_ready":"read_only_ready");','refresh stages');
 R('}catch{if(e===epoch&&state?.uid===u.uid){state.checkout=false;state.updated=0;state.status="Bağlantı bekleniyor; satın alma kapalı.";} }',
 '}catch(err){mark(e,errStage(err,phase));if(e===epoch&&state?.uid===u.uid){state.checkout=false;state.updated=0;state.status="Bağlantı bekleniyor; satın alma kapalı.";} }','failure stages');
 // Never sync existing purchases or call any fulfillment while the server declares checkout disabled.
 R('if(same(next))await sync(next);',
 'if(same(next)&&next.checkout)await sync(next);','read-only no receipt sync');
 R('window.ArenaBillingMarket={available,open,refresh,adFree,adEligibility,label,ultraVoice:function(){return false;}};',
 'window.ArenaBillingMarket={available,open,refresh,adFree,adEligibility,label,diagnostic,ultraVoice:function(){return false;}};','diagnostic export');
 return s;
}
function patchEconomy(s){
 s=replaceOnce(s,'// Separate authoritative Play paid wallet; never add purchased funds to the local game balance.',
 '// Owner-only diagnostic is independent of account state and never exposes account or token.\n'+
 '    if(window.ARENA_OWNER_BUILD){ops.push({t:"Ödeme bağlantısı · ARENA 1451",f:async function(){var b=window.ArenaBillingMarket;\n'+
 '      var show=function(){var d=b?.diagnostic?.()||{nativeBuild:"unavailable",stage:"bridge_missing",publisherReady:false};\n'+
 '        var m="Sürüm: 1451 (1.0.292)<br>Native: "+d.nativeBuild+"<br>Durum: "+d.stage+"<br>Google Publisher: "+(d.publisherReady?"doğrulandı":"henüz doğrulanmadı");\n'+
 '        sor("Ödeme bağlantısı",m,[{t:"Kapat",c:"gri",f:function(){dukkan(geri);}}]);};\n'+
 '      show();if(b){await b.refresh();show();}\n'+
 '    }});}\n'+
 '    // Separate authoritative Play paid wallet; never add purchased funds to the local game balance.','economy diagnostic');
 s=replaceOnce(s,'// Separate authoritative Play paid wallet; never add purchased funds to the local game balance.',
 'if(window.ARENA_OWNER_BUILD){ops.push({t:"🛒 Market ürünleri · Önizleme",f:function(){var rows=["1.000 altın","3.000 altın","7.500 altın","20.000 altın","20 elmas","60 elmas","150 elmas","400 elmas","5 devam hakkı","15 devam hakkı","Premium","Ultra"];var html="<b>Ürün önizlemesi. Satın alma kapalı.</b><div style=\\"max-height:42vh;overflow-y:auto;text-align:left\\">"+rows.map(function(v){return "<div style=\\"padding:5px;border-bottom:1px solid #455168\\">"+v+" · Etkin değil</div>";}).join("")+"</div><p>Fiyatlar ve satın alma ancak Google Play doğrulamasıyla etkinleşir. Ultra sesli sohbet henüz kapalı.</p>";sor("Market ürünleri",html,[{t:"Kapat",c:"gri",f:function(){dukkan(geri);}}]);}});}\n    // Separate authoritative Play paid wallet; never add purchased funds to the local game balance.','safe catalog preview');
 const marker='sor("Market 🏪", (not ? ';
 const repl='var ownerDiag=window.ARENA_OWNER_BUILD ? (window.ArenaBillingMarket?.diagnostic?.()||{nativeBuild:"unavailable",stage:"bridge_missing",publisherReady:false}) : null;\n    if(ownerDiag)not="ARENA 1451 · "+ownerDiag.nativeBuild+" · "+ownerDiag.stage+" · Google Publisher "+(ownerDiag.publisherReady?"doğrulandı":"henüz doğrulanmadı");\n    sor(ownerDiag?"Market · 1451":"Market 🏪", (not ? ';
 return replaceOnce(s,marker,repl,'market diagnostics summary');
}
function patchMenu(s){
 return replaceOnce(s,"if(k==='market'&&window.Ekonomi&&Ekonomi.dukkan)return Ekonomi.dukkan();",
 "if(k==='market'){if(window.Ekonomi&&typeof window.Ekonomi.dukkan==='function')return window.Ekonomi.dukkan();if(window.ARENA_OWNER_BUILD){alert('ARENA 1451 · Market arayüzü yüklenemedi (market_ui_missing). Satın alma kapalı.');return;}}",'market route');
}
function apply(){
 const web='android/app/src/main/assets/public', config='android/app/src/main/assets/capacitor.config.json';
 const read=(name)=>fs.readFileSync(path.join(web,name),'utf8');
 const write=(name,value)=>fs.writeFileSync(path.join(web,name),value);
 const h=patchHtml(read('index.html'));
 for(const n of ['arena-tasarim','oyun-giris','tank-arena','auth'])write(n+'-owner-1451.js',read(n+'.js'));
 // Unique game paths avoid mixed old WebView caches.
 const tank=read('tank-arena-owner-1451.js').replace('tank-savasi.html?v=20261223-land286','tank-savasi-owner-1451.html?v=1451').replace('super-pati.html?v=20261223-land286','super-pati-owner-1451.html?v=1451');
 write('tank-arena-owner-1451.js',tank);for(const n of ['tank-savasi','super-pati'])write(n+'-owner-1451.html',read(n+'.html'));
 write('arena-owner-boot-1451.js',bootstrap);
 write('arena-billing-owner-1451.js',patchBilling(read('arena-billing-license.js')));
 write('ekonomi-owner-1451.js',patchEconomy(read('ekonomi.js')));
 write('menu-owner-1451.js',patchMenu(read('menu.js')));
 write('arena-owner-1451.html',h);write('index.html',h);
 const c=JSON.parse(fs.readFileSync(config,'utf8'));
 if(c.appId!=='com.fatihkoc.arena.mobile'||c.server?.url)throw Error('unexpected app/origin');
 c.server={...c.server,appStartPath:START};fs.writeFileSync(config,JSON.stringify(c,null,2));
 // Capacitor 6 already supports getStartPath()/Bridge app URL suffix but does not deserialize it.
 // Add ONLY the missing config mapping in this generated owner-only CI worktree, preserving all plugins.
 const cap='node_modules/@capacitor/android/capacitor/src/main/java/com/getcapacitor/CapConfig.java';
 let capSrc=fs.readFileSync(cap,'utf8');
 if(!capSrc.includes('public String getStartPath()')||!capSrc.includes('private String startPath;'))throw Error('unexpected Capacitor start path source');
 if(!capSrc.includes('"server.appStartPath"')){
   capSrc=replaceOnce(capSrc,'errorPath = JSONUtils.getString(configJSON, "server.errorPath", null);','errorPath = JSONUtils.getString(configJSON, "server.errorPath", null);\n        startPath = JSONUtils.getString(configJSON, "server.appStartPath", null);','Capacitor 6 config');
   fs.writeFileSync(cap,capSrc);
 }
 const bridge=fs.readFileSync('node_modules/@capacitor/android/capacitor/src/main/java/com/getcapacitor/Bridge.java','utf8');
 if(!bridge.includes('this.config.getStartPath()')||!bridge.includes('appUrl += appUrlPath'))throw Error('Capacitor native start path not wired');
 const orientation='node_modules/@capacitor/screen-orientation/android/src/main/java/com/capacitorjs/plugins/screenorientation/ScreenOrientation.java';
 let o=fs.readFileSync(orientation,'utf8');
 const grouped=/case "landscape":\s*case "landscape-primary":\s*return ActivityInfo\.SCREEN_ORIENTATION_LANDSCAPE;/;
 const reversed=/case "landscape-primary":\s*case "landscape":\s*return ActivityInfo\.SCREEN_ORIENTATION_LANDSCAPE;/;
 const split=/case "landscape":\s*return ActivityInfo\.SCREEN_ORIENTATION_LANDSCAPE;/;
 if(grouped.test(o)||reversed.test(o))o=o.replace(grouped.test(o)?grouped:reversed,'case "landscape": return ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE;\n            case "landscape-primary": return ActivityInfo.SCREEN_ORIENTATION_LANDSCAPE;');
 else if(split.test(o))o=o.replace(split,'case "landscape": return ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE;');
 else throw Error('screen orientation generic landscape anchor missing');
 if(!/case "landscape-secondary":\s*return ActivityInfo\.SCREEN_ORIENTATION_REVERSE_LANDSCAPE;/.test(o))throw Error('explicit landscape-secondary must remain');
 fs.writeFileSync(orientation,o);
 console.log('Owner 1451 native unique start path, exact parity and sensor-landscape assembled.');
}
module.exports={BUILD,VERSION,START,bootstrap,patchHtml,patchBilling,patchEconomy,patchMenu,apply};
if(require.main===module)apply();
