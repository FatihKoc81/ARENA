// Install only into isolated generated ARENA owner test build. Normal Play/default repo untouched.
'use strict';
const fs=require('node:fs'),path=require('node:path');
const base='android/app/src/main',web=base+'/assets/public',src=base+'/java/com/fatihkoc/arena/mobile',gradle='android/app/build.gradle';
function replaceOne(s,a,b){if(s.split(a).length!==2)throw Error('Unexpected ad integration anchor');return s.replace(a,()=>b);}
const cfg=JSON.parse(fs.readFileSync(base+'/assets/capacitor.config.json','utf8'));
if(cfg.appId!=='com.fatihkoc.arena.mobile'&&cfg.appId!=='com.fatihkoc.arena.mobile.test')throw Error('Unexpected ARENA package');
const mode=process.env.ARENA_UNITY_AD_BUILD_MODE||'DEMO_DISABLED';
if(!['DEMO_DISABLED','UNITY_TEST_APPROVED'].includes(mode))throw Error('Real Unity/AdMob ads are not enabled in this build');
const game=process.env.ARENA_UNITY_TEST_GAME_ID||'',rewarded=process.env.ARENA_UNITY_TEST_REWARDED_PLACEMENT||'';
const approved=mode==='UNITY_TEST_APPROVED';
if(approved&&(!/^[0-9]{4,12}$/.test(game)||!/^[A-Za-z0-9_-]{3,80}$/.test(rewarded)||process.env.ARENA_UNITY_DASHBOARD_TEST_VERIFIED!=='true'))throw Error('Missing explicit owner Unity dashboard test configuration');
if(!approved&&(game||rewarded))throw Error('Unexpected IDs in disabled test build');
let plugin=fs.readFileSync(path.join(__dirname,'ArenaUnityAdsPlugin.java'),'utf8');
if(approved){plugin=replaceOne(plugin,'CONFIG_APPROVED = false','CONFIG_APPROVED = true');plugin=replaceOne(plugin,'GAME_ID = ""','GAME_ID = "'+game+'"');plugin=replaceOne(plugin,'REWARDED = ""','REWARDED = "'+rewarded+'"');}
fs.writeFileSync(src+'/ArenaUnityAdsPlugin.java',plugin);
fs.copyFileSync(path.join(__dirname,'ArenaUnityRewardTicket.java'),src+'/ArenaUnityRewardTicket.java');
let m=fs.readFileSync(src+'/MainActivity.java','utf8');m=replaceOne(m,'super.onCreate(savedInstanceState);','registerPlugin(ArenaUnityAdsPlugin.class);\n        super.onCreate(savedInstanceState);');
fs.writeFileSync(src+'/MainActivity.java',m);
let g=fs.readFileSync(gradle,'utf8');if(g.includes("com.unity3d.ads:unity-ads"))throw Error('Mediation/direct Unity overlap');if(!/dependencies\s*\{/.test(g))throw Error('Gradle dependencies not found');g=g.replace(/dependencies\s*\{/,"$&\n    implementation 'com.unity3d.ads:unity-ads:4.21.0'");fs.writeFileSync(gradle,g);
const manifest=fs.readFileSync(base+'/AndroidManifest.xml','utf8');
if(!manifest.includes('ca-app-pub-3940256099942544~3347511713'))throw Error('Expected AdMob sample app ID only');
const ads=fs.readFileSync(web+'/ads.js','utf8'),original=fs.readFileSync(path.join(__dirname,'arena-play-ads.js'),'utf8');
if(ads!==original||!ads.includes('initializeForTesting: true')||!ads.includes('isTesting: true'))throw Error('Unexpected AdMob variant; abort');
const patched=fs.readFileSync(path.join(__dirname,'arena-play-ads-unity-test.js'),'utf8');
if(!patched.includes('initializeForTesting: true')||!patched.includes('isTesting: true')||/ca-app-pub-(?!3940256099942544)/.test(patched))throw Error('Unexpected real ad units');
fs.writeFileSync(web+'/ads.js',patched);
fs.copyFileSync(path.join(__dirname,'arena-ad-fallback.js'),web+'/arena-ad-fallback.js');
let html=fs.readFileSync(web+'/index.html','utf8');
const marker='<script src="ads.js?v=20261218-hata"></script>';
html=replaceOne(html,marker,'<script src="arena-ad-fallback.js?v=unity-test1"></script><script src="ads.js?v=unity-test1"></script>');
fs.writeFileSync(web+'/index.html',html);
let account=fs.readFileSync(web+'/hesap.js','utf8');
const row='      (window.arenaReklamOnayi ? \'<button class="hs-bt gri" data-hs="reklam-onay">Reklam gizlilik seçenekleri</button>\' : \'\') +';
account=replaceOne(account,row,row+'\n      (window.arenaUnityTest ? \'<button class="hs-bt gri" data-hs="unity-test">Unity Ads · bağlantı testi</button>\' : \'\') +');
account=replaceOne(account,'    else if (a === "reklam-onay" && window.arenaReklamOnayi) window.arenaReklamOnayi();','    else if (a === "reklam-onay" && window.arenaReklamOnayi) window.arenaReklamOnayi();\n    else if (a === "unity-test" && window.arenaUnityTest) void window.arenaUnityTest();');
fs.writeFileSync(web+'/hesap.js',account);
console.log('ARENA demo AdMob preserved; independent Unity SDK 4.21.0 test-only fallback installed; configured='+approved);
