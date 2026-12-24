'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const script=fs.readFileSync('tools/arena-mediation-test.js','utf8');
const approved={testOnly:true,rewardGranted:false,adapterPresent:true,networkArmed:true};
function fixture({status=approved,confirmation=true,prep={testOnly:true,rewardGranted:false,state:'consent_ready'},result={testOnly:true,rewardGranted:false,state:'loaded_no_show',network:'unity',code:0}}={}){
 const calls=[],messages=[];
 const plugin={status:async()=>{calls.push('status');return status},prepareConsent:async x=>{assert.equal(x.explicitTestConsent,true);calls.push('consent');return prep},probeLoad:async x=>{assert.equal(x.explicitTestConsent,true);calls.push(x.kind);return result}};
 const w={Capacitor:{isNativePlatform:()=>true,Plugins:{ArenaMediationTest:plugin,AdMob:{initialize(){throw Error('unexpected primary request')}}}},cemberReklam(){throw Error('unexpected primary request')},alert:m=>messages.push(m),confirm:()=>confirmation};
 vm.runInNewContext(script,{window:w});return{w,calls,messages};
}
test('default disabled diagnostic only reads adapter and never requests or rewards',async()=>{
 const {w,calls,messages}=fixture({status:{...approved,networkArmed:false}});
 let rewards=[],steps=[];w.cemberReklam('odul',x=>rewards.push(x));w.cemberReklam('gecis',x=>steps.push(x));
 assert.deepEqual(rewards,[false]);assert.deepEqual(steps,[true]);assert.equal(await w.arenaReklamOnayi(),false);
 assert.equal(await w.arenaMediationTest(),false);assert.deepEqual(calls,['status']);assert.match(messages.at(-1),/Test ağı kapalı/);
});
test('no owner consent no load',async()=>{const {w,calls}=fixture({confirmation:false});assert.equal(await w.arenaMediationTest(),false);assert.deepEqual(calls,['status'])});
test('unverified UMP/test device fails before load',async()=>{const {w,calls}=fixture({prep:{testOnly:true,rewardGranted:false,state:'admob_test_device_required'}});assert.equal(await w.arenaMediationTest(),false);assert.deepEqual(calls,['status','consent'])});
test('two explicit approved test loads no show or reward',async()=>{const {w,calls,messages}=fixture();assert.equal(await w.arenaMediationTest(),true);assert.deepEqual(calls,['status','consent','rewarded','interstitial']);assert.match(messages.at(-1),/Unity yüklendi \(gösterilmedi\)/);assert.match(messages.at(-1),/Gerçek ödül yok/)});
test('invalid provider response stops second load',async()=>{const{w,calls}=fixture({result:{testOnly:false,rewardGranted:true}});assert.equal(await w.arenaMediationTest(),false);assert.deepEqual(calls,['status','consent','rewarded'])});
test('concurrent tap cannot launch second diagnostic',async()=>{const{w,calls}=fixture();const a=w.arenaMediationTest(),b=w.arenaMediationTest();assert.equal(await b,false);assert.equal(await a,true);assert.deepEqual(calls,['status','consent','rewarded','interstitial'])});
test('source has Google sample-only show, no wallet/direct Unity init or own units enabled by default',()=>{
 const n=fs.readFileSync('tools/ArenaMediationTestPlugin.java','utf8');
 assert.match(n,/NETWORK_TEST_ARMED = false/);assert.match(n,/REWARDED_TEST_UNIT = ""/);assert.match(n,/INTERSTITIAL_TEST_UNIT = ""/);
 assert.doesNotMatch(n,/UnityAds\.initialize\s*\(|\.openAdInspector\s*\(/);
 assert.equal((n.match(/\.show\s*\(/g)||[]).length,1);
 const visible=n.slice(n.indexOf('private void visibleLoad'),n.indexOf('@PluginMethod public void showVisibleSample'));
 assert.match(visible,/RewardedAd\.load\(a,GOOGLE_SAMPLE_UNIT/);assert.match(visible,/ad\.show\(a,rewardItem/);
 assert.doesNotMatch(visible,/REWARDED_TEST_UNIT|INTERSTITIAL_TEST_UNIT|setServerSideVerificationOptions/);
 const own=n.slice(n.indexOf('@PluginMethod public void probeLoad'));assert.doesNotMatch(own,/\.show\s*\(/);
 assert.match(n,/req\.isTestDevice\(a\)/);assert.match(n,/UnityMediationAdapter\.setTestMode\(true\)/);
 assert.match(n,/RewardedAd\.load\(/);assert.match(n,/InterstitialAd\.load\(/);
 const i=fs.readFileSync('tools/arena-mediation-install.cjs','utf8');assert.match(i,/ARENA_MEDIATION_PRIVACY_PARTNERS_VERIFIED/);assert.match(i,/No live mediation variant/);
});

function sampleFixture({secondConfirm=true,bootstrapResult,firstPrep='admob_test_device_required'}){
 const calls=[],messages=[];let prompts=0,preps=0;
 const safe={testOnly:true,rewardGranted:false};
 const p={
 status:async()=>({...safe,adapterPresent:true,networkArmed:true}),
 prepareConsent:async()=>{calls.push('consent');return {...safe,state:++preps===1?firstPrep:'consent_ready'};},
 bootstrapSample:async data=>{assert.equal(data.explicitSampleConsent,true);calls.push('sample');return bootstrapResult;},
 probeLoad:async data=>{calls.push(data.kind);return {...safe,state:'loaded_no_show',network:'unity',code:0};}
 };
 const w={Capacitor:{isNativePlatform:()=>true,Plugins:{ArenaMediationTest:p}},alert:m=>messages.push(m),confirm:()=>++prompts===1||secondConfirm};
 vm.runInNewContext(script,{window:w});return{w,calls,messages};
}
test('sample path explicit second consent required',async()=>{const{w,calls}=sampleFixture({secondConfirm:false});assert.equal(await w.arenaMediationTest(),false);assert.deepEqual(calls,['consent'])});
test('sample load but sdk hash absent never reaches own ads',async()=>{const{w,calls,messages}=sampleFixture({bootstrapResult:{testOnly:true,rewardGranted:false,state:'sample_only_sdk_unverified',sampleLoaded:true}});assert.equal(await w.arenaMediationTest(),false);assert.deepEqual(calls,['consent','sample']);assert.match(messages.at(-1),/kendi reklam birimleri denenmedi/i)});
test('SDK positively verified after sample then native UMP before two own requests',async()=>{const{w,calls}=sampleFixture({bootstrapResult:{testOnly:true,rewardGranted:false,state:'sdk_test_ready',sampleLoaded:true}});assert.equal(await w.arenaMediationTest(),true);assert.deepEqual(calls,['consent','sample','consent','rewarded','interstitial'])});
test('sample UMP denied or malformed response no own units',async()=>{for(const bootstrapResult of [{testOnly:true,rewardGranted:false,state:'ump_required',sampleLoaded:false},{testOnly:false,rewardGranted:false,state:'sdk_test_ready'}]){const {w,calls}=sampleFixture({bootstrapResult});assert.equal(await w.arenaMediationTest(),false);assert.deepEqual(calls,['consent','sample'])}});
test('sample bootstrap exact official Google demo ID only; no raw id or logs',()=>{
 const n=fs.readFileSync('tools/ArenaMediationTestPlugin.java','utf8'),reader=fs.readFileSync('tools/ArenaSdkTestHashReader.java','utf8');
 assert.match(n,/GOOGLE_SAMPLE_UNIT="ca-app-pub-3940256099942544\/5224354917"/);
 assert.match(n,/RewardedAd\.load\(a,GOOGLE_SAMPLE_UNIT/);
 assert.match(n,/setTestDeviceIds\(ids\)/);assert.match(n,/if\(!device\(\)\)\{MobileAds\.setRequestConfiguration\(previous\);return false;\}/);
 assert.doesNotMatch(n,/AdvertisingIdClient|ANDROID_ID|Log\.[a-z]+\(/);
 assert.match(reader,/--pid=/);assert.match(reader,/Ads:I/);assert.match(reader,/active\.destroy/);
 assert.doesNotMatch(reader,/Log\.[a-z]+\(|System\.out|READ_LOGS/);
});

function visibleFixture({confirm=true,status={testOnly:true,networkArmed:true,rewardGranted:false},result={testOnly:true,rewardGranted:false,shown:true,state:'demo_shown_closed',code:0}}={}){
 const calls=[],messages=[];
 const p={status:async()=>{calls.push('status');return status},showVisibleSample:async x=>{assert.equal(x.explicitVisibleSampleConsent,true);calls.push('show_sample');return result}};
 const w={Capacitor:{isNativePlatform:()=>true,Plugins:{ArenaMediationTest:p}},alert:m=>messages.push(m),confirm:()=>confirm};vm.runInNewContext(script,{window:w});
 return{w,calls,messages};
}
test('visible demo requires explicit opt in, no sample show on cancel',async()=>{const{x,w,calls}=visibleFixture({confirm:false});assert.equal(await w.arenaVisibleSampleTest(),false);assert.deepEqual(calls,['status'])});
test('visible demo truthful success only after actual SDK shown/closed result and never reward',async()=>{const{w,calls,messages}=visibleFixture();assert.equal(await w.arenaVisibleSampleTest(),true);assert.deepEqual(calls,['status','show_sample']);assert.match(messages.at(-1),/TEST reklamı gösterildi ve kapandı/);assert.match(messages.at(-1),/ödül yok/)});
test('visible demo privacy/no-fill/no-show outcomes not claimed as success',async()=>{for(const result of [{testOnly:true,rewardGranted:false,state:'ump_required',shown:false},{testOnly:true,rewardGranted:false,state:'demo_load_failed',shown:false,code:3},{testOnly:true,rewardGranted:false,state:'demo_shown_closed',shown:false},{testOnly:false,rewardGranted:true,state:'demo_shown_closed',shown:true}]){const{w}=visibleFixture({result});assert.equal(await w.arenaVisibleSampleTest(),false)}});
test('visible and load-only diagnostics cannot overlap',async()=>{const{w,calls}=visibleFixture();const a=w.arenaVisibleSampleTest();assert.equal(await w.arenaMediationTest(),false);assert.equal(await a,true);assert.deepEqual(calls,['status','show_sample'])});
