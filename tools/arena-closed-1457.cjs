/* Closed-test generated Android overlay; no public web or normal Play path changes. */
const fs=require('node:fs'), path=require('node:path');
const BUILD=1457, VERSION='1.0.298-closed-test', START='/arena-closed-1457.html';
function replaceOnce(src,old,next,where){
 if(typeof old==='string'){if(src.split(old).length!==2)throw Error(where+' unexpected shape');}
 else {if(!src.match(old))throw Error(where+' missing anchor');}
 return src.replace(old,()=>next);
}
const bootstrap=String.raw`(function(){
 'use strict';
 Object.defineProperty(window,'ARENA_CLOSED_BUILD',{value:Object.freeze({build:1457,version:'1.0.298-closed-test'}),writable:false,configurable:false});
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
 s=replaceOnce(s,mark,mark+'<script src="arena-owner-boot-1457.js?v=1457"></script>','Play marker');
 const sw=s.match(/<script>\s*if \("serviceWorker" in navigator\) \{[\s\S]*?<\/script>/);
 if(!sw||!sw[0].includes('navigator.serviceWorker.register("sw.js"'))throw Error('unexpected native SW block');
 s=replaceOnce(s,sw[0],'<!-- closed Android build: no service worker registration -->','native SW block');
 s=s.replace(/(<script\b[^>]*\bsrc=")([^"]+)(")/gi,(all,a,p,b)=>{
   if(/^(?:https?:|\/\/|data:|blob:)/i.test(p))return all;
   let u=p.split('?')[0], q=p.includes('?')?p.slice(p.indexOf('?')+1)+'&':'';
   const renamed={'arena-billing-license.js':'arena-billing-closed-1457.js','ekonomi.js':'ekonomi-closed-1457.js','menu.js':'menu-closed-1457.js','arena-tasarim.js':'arena-tasarim-closed-1457.js','oyun-giris.js':'oyun-giris-closed-1457.js','tank-arena.js':'tank-arena-closed-1457.js','auth.js':'auth-closed-1457.js'};
   return a+(renamed[u]||u)+'?'+q+'arenaBuild=1457'+b;
 });
 // Native app-start path is unique; no cached HTML can become this build by ignoring query.
 if(s.includes('navigator.serviceWorker.register("sw.js"'))throw Error('native SW registration remained');
 return s;
}
function patchBilling(src){return src;}
function patchEconomy(s){
 const original='    var ops = [{ t: "📺 Reklam izle  +" + ODUL_ALTIN + " 🪙", f: function () {\n      reklam("odul", function (ok) { if (ok) ekle(ODUL_ALTIN); dukkan(geri, ok ? "+" + ODUL_ALTIN + " 🪙 kazandın" : ""); });\n    } }];';
 const demo='    var ops = [{ t: "📺 Google TEST reklamını göster · ödül yok", f: function () {\n      if(window.arenaVisibleSampleTest){void window.arenaVisibleSampleTest().finally(function(){dukkan(geri);});}\n      else dukkan(geri,"Google TEST reklamı bu platformda kullanılamıyor.");\n    } }];';
 s=replaceOnce(s,original,demo,'closed market demo entry');
 s=replaceOnce(s,'// Separate authoritative Play paid wallet; never add purchased funds to the local game balance.',
 'if(window.ARENA_CLOSED_BUILD){ops.push({t:"🛒 Market ürünleri · Önizleme",f:function(){var rows=["1.000 altın","3.000 altın","7.500 altın","20.000 altın","20 elmas","60 elmas","150 elmas","400 elmas","5 devam hakkı","15 devam hakkı","Premium","Ultra"];var html="<b>Ürün önizlemesi. Satın alma kapalı.</b><div style=\\"max-height:42vh;overflow-y:auto;text-align:left\\">"+rows.map(function(v){return "<div style=\\"padding:5px;border-bottom:1px solid #455168\\">"+v+" · Etkin değil</div>";}).join("")+"</div><p>Fiyatlar ve satın alma ancak Google Play doğrulamasıyla etkinleşir. Ultra sesli sohbet henüz kapalı.</p>";sor("Market ürünleri",html,[{t:"Kapat",c:"gri",f:function(){dukkan(geri);}}]);}});}\n    // Separate authoritative Play paid wallet; never add purchased funds to the local game balance.',
 'safe catalog preview');
 return s;
}
function patchMenu(s){
 return replaceOnce(s,"if(k==='market'&&window.Ekonomi&&Ekonomi.dukkan)return Ekonomi.dukkan();",
 "if(k==='market'){if(window.Ekonomi&&typeof window.Ekonomi.dukkan==='function')return window.Ekonomi.dukkan();if(window.ARENA_CLOSED_BUILD){alert('ARENA 1457 · Market arayüzü yüklenemedi (market_ui_missing). Satın alma kapalı.');return;}}",'market route');
}
function apply(){
 const web='android/app/src/main/assets/public', config='android/app/src/main/assets/capacitor.config.json';
 const read=(name)=>fs.readFileSync(path.join(web,name),'utf8');
 const write=(name,value)=>fs.writeFileSync(path.join(web,name),value);
 const h=patchHtml(read('index.html'));
 for(const n of ['arena-tasarim','oyun-giris','tank-arena','auth'])write(n+'-closed-1457.js',read(n+'.js'));
 // Unique game paths avoid mixed old WebView caches.
 const tank=read('tank-arena-closed-1457.js').replace('tank-savasi.html?v=20261223-land286','tank-savasi-closed-1457.html?v=1457').replace('super-pati.html?v=20261223-land286','super-pati-closed-1457.html?v=1457');
 write('tank-arena-closed-1457.js',tank);for(const n of ['tank-savasi','super-pati'])write(n+'-closed-1457.html',read(n+'.html'));
 write('arena-owner-boot-1457.js',bootstrap);
 write('arena-billing-closed-1457.js',patchBilling(read('arena-billing-license.js')));
 write('ekonomi-closed-1457.js',patchEconomy(read('ekonomi.js')));
 write('menu-closed-1457.js',patchMenu(read('menu.js')));
 write('arena-closed-1457.html',h);write('index.html',h);
 const c=JSON.parse(fs.readFileSync(config,'utf8'));
 if(c.appId!=='com.fatihkoc.arena.mobile'||c.server?.url)throw Error('unexpected app/origin');
 c.server={...c.server,appStartPath:START};fs.writeFileSync(config,JSON.stringify(c,null,2));
 // Capacitor 6 already supports getStartPath()/Bridge app URL suffix but does not deserialize it.
 // Add ONLY the missing config mapping in this generated closed-test CI worktree, preserving all plugins.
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
 console.log('Closed 1457 native unique start path, exact parity and sensor-landscape assembled.');
}
module.exports={BUILD,VERSION,START,bootstrap,patchHtml,patchBilling,patchEconomy,patchMenu,apply};
if(require.main===module)apply();
