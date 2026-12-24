const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),{webcrypto}=require('node:crypto');
const {create}=require('../tools/arena-ad-fallback.js');
const file=fs.readFileSync(require.resolve('../tools/arena-play-ads-unity-test.js'),'utf8');
const fallbackText=fs.readFileSync(require.resolve('../tools/arena-ad-fallback.js'),'utf8');
const noFill={beforeShowNoFill:true,showBegan:false};
function mock(opts={}){
 let calls={primary:0,status:0,privacy:0,show:0},messages=[],permission=opts.eligible??'allow';
 const id='a'.repeat(32);
 const router=create({primary:(kind,done)=>{calls.primary++;done(opts.primaryOk??false,opts.meta??noFill);if(opts.duplicatePrimary)done(true,{});},
  backup:{status:async()=>{calls.status++;return opts.config??{configured:true,testOnly:true};},showRewarded:async inp=>{calls.show++;assert.equal(inp.explicitTestConsent,true);assert.equal(inp.requestId,id);if(opts.after)permission=opts.after;return {requestId:opts.id??id,state:opts.state??'completed',testOnly:opts.testOnly??true};}},
  eligibility:()=>permission,askConsent:async()=>{calls.privacy++;return opts.consent??true;},notify:m=>messages.push(m),makeId:()=>id,allowLocalTestReward:!!opts.localTest});
 return {router,calls,messages,show:k=>new Promise(r=>router.show(k,r))};
}
test('AdMob primary completion retained and NEVER falls back',async()=>{let x=mock({primaryOk:true});assert.equal(await x.show('odul'),true);assert.deepEqual(x.calls,{primary:1,status:0,privacy:0,show:0});});
test('only confirmed pre-show no-fill selects independent Unity, not skip, after-show failure, unknown, interstitial',async()=>{
 for(const meta of [null,{beforeShowNoFill:false,showBegan:false},{beforeShowNoFill:true,showBegan:true}]){
  let x=mock({meta:meta??{}});assert.equal(await x.show('odul'),false);assert.equal(x.calls.show,0);
 }
 let x=mock({localTest:true});assert.equal(await x.show('gecis'),false);assert.equal(x.calls.show,0);
 x=mock({localTest:true,duplicatePrimary:true});assert.equal(await x.show('odul'),true);assert.deepEqual(x.calls,{primary:1,status:1,privacy:1,show:1});
});
test('non-configured, live claim, explicit opt out, unknown membership or membership changed deny fallback',async()=>{
 for(const opts of [{config:{configured:false,testOnly:true}},{config:{configured:true,testOnly:false}},{consent:false},{eligible:'unknown'},{eligible:'ad-free'}]){
  let x=mock({...opts,localTest:true});assert.equal(await x.show('odul'),false);assert.equal(x.calls.show,0);
 }
 let x=mock({localTest:true,after:'ad-free'});assert.equal(await x.show('odul'),false);assert.equal(x.calls.show,1);
});
test('Unity native exact completed and id required; Play diagnostic never grants gold',async()=>{
 for(const opts of [{state:'skipped'},{state:'unconfirmed'},{state:'failed'},{id:'b'.repeat(32)},{testOnly:false}]){
  let x=mock({...opts,localTest:true});assert.equal(await x.show('odul'),false);
 }
 const p=mock();assert.equal(await p.show('odul'),false);assert(p.messages.some(m=>m.includes('tamamlandı')&&m.includes('Gerçek altın')));
 const d=mock({eligible:'unknown'});assert.equal(await d.router.diagnostic(),true);assert.equal(d.calls.primary,0);assert.equal(d.calls.show,1);
 const u=mock({config:{configured:false,testOnly:true}});assert.equal(await u.router.diagnostic(),false);assert.equal(u.calls.show,0);
});
test('overlap and late duplicate callbacks cannot double reward',async()=>{
 let cb,resolveBackup,doneCount=0,primary=0,show=0;
 const router=create({primary:(_,d)=>{primary++;cb=d;},backup:{status:async()=>({configured:true,testOnly:true}),showRewarded:()=>{show++;return new Promise(r=>resolveBackup=r);}},
  eligibility:()=> 'allow',askConsent:async()=>true,notify:()=>{},makeId:()=>'a'.repeat(32),allowLocalTestReward:true});
 const first=new Promise(r=>router.show('odul',v=>{doneCount++;r(v)}));cb(false,noFill);cb(true,{});const second=new Promise(r=>router.show('odul',r));assert.equal(await second,false);await new Promise(setImmediate);assert.equal(show,1);resolveBackup({state:'completed',requestId:'a'.repeat(32),testOnly:true});assert.equal(await first,true);assert.equal(doneCount,1);assert.equal(primary,1);
});
function nativeFixture({fill=false,signed=false}={}){
 const events=new Map(),notes=[],calls={init:0,load:0,show:0,unity:0},stored={};
 const emit=(event,payload)=>[...(events.get(event)??[])].forEach(fn=>fn(payload));
 const AdMob={requestConsentInfo:async()=>({status:'NOT_REQUIRED'}),initialize:async o=>{assert.equal(o.initializeForTesting,true);calls.init++;},
  addListener:async(n,f)=>{if(!events.has(n))events.set(n,new Set());events.get(n).add(f);return{remove:()=>events.get(n)?.delete(f)};},
  prepareRewardVideoAd:async o=>{calls.load++;assert.equal(o.isTesting,true);assert.match(o.adId,/^ca-app-pub-3940256099942544/);if(!fill){emit('onRewardedVideoAdFailedToLoad',{code:3});throw {code:3};}},
  showRewardVideoAd:async()=>{calls.show++;emit('onRewardedVideoAdReward',{});emit('onRewardedVideoAdReward',{});emit('onRewardedVideoAdDismissed',{});emit('onRewardedVideoAdDismissed',{});}
 };
 const window={Capacitor:{isNativePlatform:()=>true,Plugins:{AdMob,ArenaAdConsent:{canRequestAds:async()=>({canRequestAds:true})},ArenaUnityAds:{status:async()=>({configured:true,testOnly:true}),showRewarded:async o=>{calls.unity++;return {state:'completed',testOnly:true,requestId:o.requestId};}}}},
  firebase:{apps:[{}],auth:()=>({currentUser:{isAnonymous:!signed}})},addEventListener(){},confirm:()=>true};
 const node=()=>({style:{},remove(){},set textContent(v){notes.push(v);}});
 const ctx={window,crypto:webcrypto,document:{getElementById(){return null},createElement:node,body:{appendChild(){}}},localStorage:{getItem:k=>stored[k],setItem:(k,v)=>stored[k]=v},
 setTimeout:(fn,n)=>setTimeout(fn,n===2000?1:n>10000?3000:1),clearTimeout};
 vm.runInNewContext(fallbackText,ctx);vm.runInNewContext(file,ctx);
 return {window,calls,notes,show:()=>new Promise(r=>window.cemberReklam('odul',r))};
}
test('actual packed-style AdMob path: demo IDs only, 2 no-fill attempts then Unity completion with no Play reward',async()=>{
 let f=nativeFixture();assert.equal(await f.show(),false);assert.deepEqual(f.calls,{init:1,load:2,show:0,unity:1});assert(f.notes.some(m=>m.includes('Unity test reklamı tamamlandı')));
 f=nativeFixture({fill:true});assert.equal(await f.show(),true);assert.deepEqual(f.calls,{init:1,load:1,show:1,unity:0});
 f=nativeFixture({signed:true});assert.equal(await f.show(),false);assert.deepEqual(f.calls,{init:0,load:0,show:0,unity:0});assert.equal(await f.window.arenaUnityTest(),true);assert.equal(f.calls.unity,1);
});
