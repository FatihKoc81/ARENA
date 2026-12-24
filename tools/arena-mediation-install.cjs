// Generated isolated owner mediation verification only; does not alter normal ARENA code.
'use strict';
const fs=require('node:fs'),path=require('node:path');
const base='android/app/src/main',web=base+'/assets/public',src=base+'/java/com/fatihkoc/arena/mobile',gradle='android/app/build.gradle';
function one(s,a,b){if(s.split(a).length!==2)throw Error('Unexpected mediation anchor');return s.replace(a,()=>b);}
const config=JSON.parse(fs.readFileSync(base+'/assets/capacitor.config.json','utf8'));
if(config.appId!=='com.fatihkoc.arena.mobile'||config.server?.url)throw Error('Unexpected owner Play package/origin');
const mode=process.env.ARENA_MEDIATION_BUILD_MODE||'DEMO_DISABLED';
if(!['DEMO_DISABLED','OWNER_TEST_SAMPLE_VISIBLE'].includes(mode))throw Error('No live mediation variant');
const armed=mode==='OWNER_TEST_SAMPLE_VISIBLE';
if(armed&&['ARENA_MEDIATION_OWNER_TEST_APPROVED','ARENA_MEDIATION_DASHBOARD_FORCE_TEST_VERIFIED','ARENA_MEDIATION_ADMOB_TEST_DEVICE_VERIFIED','ARENA_MEDIATION_PRIVACY_PARTNERS_VERIFIED'].some(k=>process.env[k]!=='true'))throw Error('Owner approval, test device, forced test and privacy partner verification required');
const app='ca-app-pub-8747781588851121~8050175477',reward='ca-app-pub-8747781588851121/6187125931',inter='ca-app-pub-8747781588851121/2381768983';
let p=fs.readFileSync(path.join(__dirname,'ArenaMediationTestPlugin.java'),'utf8');
if(armed){p=one(p,'NETWORK_TEST_ARMED = false','NETWORK_TEST_ARMED = true');p=one(p,'REWARDED_TEST_UNIT = ""','REWARDED_TEST_UNIT = "'+reward+'"');p=one(p,'INTERSTITIAL_TEST_UNIT = ""','INTERSTITIAL_TEST_UNIT = "'+inter+'"');}
fs.writeFileSync(src+'/ArenaMediationTestPlugin.java',p);
fs.copyFileSync(path.join(__dirname,'ArenaMediationTestGate.java'),src+'/ArenaMediationTestGate.java');
for(const file of ['ArenaSdkTestHash.java','ArenaSdkTestHashReader.java'])fs.copyFileSync(path.join(__dirname,file),src+'/'+file);
let m=fs.readFileSync(src+'/MainActivity.java','utf8');m=one(m,'super.onCreate(savedInstanceState);','registerPlugin(ArenaMediationTestPlugin.class);\n        super.onCreate(savedInstanceState);');
fs.writeFileSync(src+'/MainActivity.java',m);
let g=fs.readFileSync(gradle,'utf8');if(/com\.(unity3d\.ads:unity-ads|google\.ads\.mediation:unity)/.test(g)||!/dependencies\s*\{/.test(g))throw Error('Unexpected existing Unity dependency');
g=g.replace(/dependencies\s*\{/,"$&\n    implementation 'com.google.android.gms:play-services-ads:25.6.0'\n    implementation 'com.unity3d.ads:unity-ads:4.22.0'\n    implementation 'com.google.ads.mediation:unity:4.22.0.0'");
g+="\nconfigurations.configureEach { exclude group: 'com.google.android.libraries.ads.mobile.sdk', module: 'ads-mobile-sdk' }\n";
fs.writeFileSync(gradle,g);
let mf=fs.readFileSync(base+'/AndroidManifest.xml','utf8');
if(!mf.includes('ca-app-pub-3940256099942544~3347511713'))throw Error('Expected demo app ID');
if(armed){mf=one(mf,'ca-app-pub-3940256099942544~3347511713',app);fs.writeFileSync(base+'/AndroidManifest.xml',mf);}
const old=fs.readFileSync(web+'/ads.js','utf8'),reviewed=fs.readFileSync(path.join(__dirname,'arena-play-ads.js'),'utf8');
if(old!==reviewed||!/initializeForTesting: true/.test(old)||!/isTesting: true/.test(old)||/ca-app-pub-(?!3940256099942544)/.test(old))throw Error('Unexpected primary ad configuration');
fs.copyFileSync(path.join(__dirname,'arena-mediation-test.js'),web+'/arena-mediation-test.js');
let html=fs.readFileSync(web+'/index.html','utf8');
const anchor='<script src="ads.js?v=20261218-hata"></script>';
html=one(html,anchor,anchor+'<script src="arena-mediation-test.js?v=bidding-test1"></script>');
fs.writeFileSync(web+'/index.html',html);
let account=fs.readFileSync(web+'/hesap.js','utf8');
const row='      (window.arenaReklamOnayi ? \'<button class="hs-bt gri" data-hs="reklam-onay">Reklam gizlilik seçenekleri</button>\' : \'\') +';
account=one(account,row,row+'\n      (window.arenaMediationTest ? \'<button class="hs-bt gri" data-hs="mediation-test">AdMob + Unity Ads · tanılama</button>\' : \'\') +\n      (window.arenaVisibleSampleTest ? \'<button class="hs-bt gri" data-hs="visible-sample-test">Google örnek TEST reklamını göster</button>\' : \'\') +');
account=one(account,'    else if (a === "reklam-onay" && window.arenaReklamOnayi) window.arenaReklamOnayi();','    else if (a === "reklam-onay" && window.arenaReklamOnayi) window.arenaReklamOnayi();\n    else if (a === "mediation-test" && window.arenaMediationTest) void window.arenaMediationTest();\n    else if (a === "visible-sample-test" && window.arenaVisibleSampleTest) void window.arenaVisibleSampleTest();');
fs.writeFileSync(web+'/hesap.js',account);
console.log('Legacy AdMob 25.6.0 and Unity mediation adapter 4.22.0.0; verification only; test load enabled='+armed);
