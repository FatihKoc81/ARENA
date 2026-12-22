'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs=require('node:fs'), vm=require('node:vm');
const { consentGate, reklamHakki } = require('../ads.js');
function w(user,billing){return {firebase:{apps:[{}],auth:()=>({currentUser:user})},ArenaBillingLicenseTest:billing}};
function harness(info={status:'NOT_REQUIRED'},allow=true) {
  const log=[], h={allow, info, log};
  h.plugin={
    requestConsentInfo:async()=>{log.push('request');if(h.info instanceof Error)throw h.info;return h.info;},
    showConsentForm:async()=>{log.push('form');}, initialize:async(o)=>{log.push(['init',o]);}
  };
  h.bridge={canRequestAds:async()=>({canRequestAds:h.allow}), showPrivacyOptionsForm:async()=>{log.push('privacy')}};
  return h;
}
test('server entitlement gates both placements; unknown account or network is fail closed',()=>{
  assert.equal(reklamHakki(w(null)), 'unknown');
  assert.equal(reklamHakki(w({uid:'guest',isAnonymous:true})), 'allow');
  assert.equal(reklamHakki(w({uid:'a'})), 'unknown');
  assert.equal(reklamHakki(w({uid:'a'},{available:()=>false,adFree:()=>false})), 'unknown');
  assert.equal(reklamHakki(w({uid:'a'},{available:()=>true,adFree:()=>true})), 'ad-free');
  assert.equal(reklamHakki(w({uid:'a'},{available:()=>true,adFree:()=>false})), 'allow');
});
test('consent before initialization, exactly one initialization', async()=>{
  const h=harness({status:'REQUIRED',isConsentFormAvailable:true}); const g=consentGate(h.plugin,h.bridge);
  assert.equal(await g.ready(),true); assert.equal(await g.ready(),true);
  assert.deepEqual(h.log,['request','form',['init',{initializeForTesting:true}]]);
  assert.equal(await g.permits(),true);
});
test('missing bridge, consent rejection, form unavailable, native false never initialize',async()=>{
  for(const [info,allowed,bridge] of [[{status:'NOT_REQUIRED'},true,false],[new Error('offline'),true,true],[{status:'REQUIRED',isConsentFormAvailable:false},true,true],[{status:'NOT_REQUIRED'},false,true]]) {
    const h=harness(info,allowed), g=consentGate(h.plugin,bridge?h.bridge:null);
    assert.equal(await g.ready(),false); assert.equal(await g.permits(),false); assert.equal(h.log.filter(x=>Array.isArray(x)).length,0);
  }
});
test('privacy revocation blocks next request and avoids repeated initialization',async()=>{
 const h=harness(),g=consentGate(h.plugin,h.bridge);assert.equal(await g.ready(),true);
 h.allow=false;assert.equal(await g.privacy(),false);assert.equal(await g.permits(),false);
 assert.equal(h.log.filter(x=>Array.isArray(x)).length,1);
});
test('actual ad entry function never reaches SDK when entitled/unknown or consent denied',async()=>{
  const code=fs.readFileSync(require.resolve('../ads.js'),'utf8');
  for(const [user,license,allow] of [
    [{uid:'premium'},{available:()=>true,adFree:()=>true},true],
    [{uid:'unknown'},{available:()=>false,adFree:()=>false},true],
    [{uid:'regular'},{available:()=>true,adFree:()=>false},false]
  ]){
    for(const kind of ['gecis','odul']){
      const calls=[];const h=harness({status:'NOT_REQUIRED'},allow);
      Object.assign(h.plugin,{prepareRewardVideoAd:()=>calls.push('reward'),prepareInterstitial:()=>calls.push('interstitial')});
      const win={...w(user,license),addEventListener(){},Capacitor:{isNativePlatform:()=>true,Plugins:{AdMob:h.plugin,ArenaAdConsent:h.bridge}}};
      vm.runInNewContext(code,{window:win,document:{createElement(){return {remove(){},style:{}}},body:{appendChild(){}}},localStorage:{getItem:()=>null,setItem(){}},Date,Promise,setTimeout,clearTimeout});
      const result=await new Promise(resolve=>win.cemberReklam(kind,resolve));
      assert.equal(result,kind==='gecis');assert.equal(calls.length,0);
    }
  }
});
test('actual regular guest placements use Google demo IDs, valid event reward/close',async()=>{
 const code=fs.readFileSync(require.resolve('../ads.js'),'utf8');
 for(const kind of ['gecis','odul']){
   const h=harness(),calls=[],events={};
   const opt=kind==='gecis'?'interstitialAdDismissed':'onRewardedVideoAdDismissed';
   Object.assign(h.plugin,{
     addListener:async(name,cb)=>{events[name]=cb;return {remove(){}}},
     prepareInterstitial:async(x)=>calls.push(x), prepareRewardVideoAd:async(x)=>calls.push(x),
     showInterstitial:async()=>events[opt](),
     showRewardVideoAd:async()=>{events.onRewardedVideoAdReward();events[opt]();}
   });
   const win={...w({uid:'guest',isAnonymous:true}),addEventListener(){},Capacitor:{isNativePlatform:()=>true,Plugins:{AdMob:h.plugin,ArenaAdConsent:h.bridge}}};
   vm.runInNewContext(code,{window:win,document:{createElement(){return {remove(){},style:{}}},body:{appendChild(){}}},localStorage:{getItem:()=>null,setItem(){}},Date,Promise,setTimeout,clearTimeout});
   assert.equal(await new Promise(resolve=>win.cemberReklam(kind,resolve)),true);
   assert.equal(calls[0].isTesting,true);
   assert.equal(calls[0].adId,kind==='gecis'?'ca-app-pub-3940256099942544/1033173712':'ca-app-pub-3940256099942544/5224354917');
 }
 assert.ok(!code.includes('ca-app-pub-8747781588851121'));
});
