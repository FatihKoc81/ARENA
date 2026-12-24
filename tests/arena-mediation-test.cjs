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
test('source has no show, wallet, direct Unity init, real enabled default or real unit ids',()=>{
 const n=fs.readFileSync('tools/ArenaMediationTestPlugin.java','utf8');
 assert.match(n,/NETWORK_TEST_ARMED = false/);assert.match(n,/REWARDED_TEST_UNIT = ""/);assert.match(n,/INTERSTITIAL_TEST_UNIT = ""/);
 assert.doesNotMatch(n,/\.show\s*\(|UnityAds\.initialize\s*\(|\.openAdInspector\s*\(/);
 assert.match(n,/req\.isTestDevice\(a\)/);assert.match(n,/UnityMediationAdapter\.setTestMode\(true\)/);
 assert.match(n,/RewardedAd\.load\(/);assert.match(n,/InterstitialAd\.load\(/);
 const i=fs.readFileSync('tools/arena-mediation-install.cjs','utf8');assert.match(i,/ARENA_MEDIATION_PRIVACY_PARTNERS_VERIFIED/);assert.match(i,/No live mediation variant/);
});
