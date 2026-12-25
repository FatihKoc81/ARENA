// Generated isolated owner mediation verification only; does not alter normal ARENA code.
'use strict';
const fs=require('node:fs'),path=require('node:path');
const base='android/app/src/main',web=base+'/assets/public',src=base+'/java/com/fatihkoc/arena/mobile',gradle='android/app/build.gradle';
function one(s,a,b){if(s.split(a).length!==2)throw Error('Unexpected mediation anchor');return s.replace(a,()=>b);}
const config=JSON.parse(fs.readFileSync(base+'/assets/capacitor.config.json','utf8'));
if(config.appId!=='com.fatihkoc.arena.mobile'||config.server?.url)throw Error('Unexpected owner Play package/origin');
const armed=process.env.ARENA_CLOSED_TEST_APPROVED==='true'&&process.env.ARENA_CLOSED_ADMOB_VERSION_TEST_VERIFIED==='true';
if(!armed)throw Error('Closed demo explicit approval and confirmed app version test protections required');
const app='ca-app-pub-8747781588851121~8050175477';
let p=fs.readFileSync(path.join(__dirname,'ArenaClosedDemoAdsPlugin.java'),'utf8');
p=one(p,'CLOSED_SAMPLE_ARMED=false','CLOSED_SAMPLE_ARMED=true');
fs.writeFileSync(src+'/ArenaClosedDemoAdsPlugin.java',p);
fs.copyFileSync(path.join(__dirname,'ArenaForegroundGate.java'),src+'/ArenaForegroundGate.java');
let m=fs.readFileSync(src+'/MainActivity.java','utf8');m=one(m,'super.onCreate(savedInstanceState);','registerPlugin(ArenaClosedDemoAdsPlugin.class);\n        super.onCreate(savedInstanceState);');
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
fs.copyFileSync(path.join(__dirname,'arena-closed-demo-ads.js'),web+'/ads.js');
let account=fs.readFileSync(web+'/hesap.js','utf8');
const row='      (window.arenaReklamOnayi ? \'<button class="hs-bt gri" data-hs="reklam-onay">Reklam gizlilik seçenekleri</button>\' : \'\') +';
account=one(account,row,row+'\n      (window.arenaVisibleSampleTest ? \'<button class="hs-bt gri" data-hs="visible-sample-test">Google örnek TEST reklamını göster</button>\' : \'\') +');
account=one(account,'    else if (a === "reklam-onay" && window.arenaReklamOnayi) window.arenaReklamOnayi();','    else if (a === "reklam-onay" && window.arenaReklamOnayi) window.arenaReklamOnayi();\n    else if (a === "visible-sample-test" && window.arenaVisibleSampleTest) void window.arenaVisibleSampleTest();');
fs.writeFileSync(web+'/hesap.js',account);
console.log('Closed explicit Google sample only.');
