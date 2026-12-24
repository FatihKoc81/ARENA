import test from 'node:test';
import assert from 'node:assert/strict';
import {webcrypto} from 'node:crypto';
import {readSsv,verifySsv,derEcdsaToRaw,createAdRewardService,googleKeyResolver} from '../arena-ad-reward-ssv.mjs';
import {createRewardRtdbStore} from '../arena-ad-reward-store.mjs';
if(!globalThis.crypto)globalThis.crypto=webcrypto;
const DAY=86400000, NOW=1798000000000, UNIT='6187125931', NETWORK='7069338991535737586';
const round={runId:'a'.repeat(32),lossId:'b'.repeat(32)},nonceA='A'.repeat(43),nonceB='B'.repeat(43),tx='c'.repeat(32);
function toDer(raw){
 function int(x){let a=Array.from(x);while(a.length>1&&a[0]===0)a.shift();if(a[0]&128)a.unshift(0);return [2,a.length,...a];}
 const a=int(raw.slice(0,32)),b=int(raw.slice(32));return Uint8Array.from([48,a.length+b.length,...a,...b]);
}
const enc=x=>Buffer.from(x).toString('base64url');
const kp=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify']);
async function callback({n=nonceA,id=tx,amount=1,unit=UNIT,item='solo_continue',time=NOW,network=NETWORK}={}){
 const content='ad_network='+network+'&ad_unit='+unit+'&custom_data='+n+'&reward_amount='+amount+'&reward_item='+item+'&timestamp='+time+'&transaction_id='+id;
 const raw=await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},kp.privateKey,new TextEncoder().encode(content));
 return 'https://fixture.invalid/ssv?'+content+'&signature='+enc(toDer(new Uint8Array(raw)))+'&key_id=123';
}
function fakeDb(){
 const data=new Map(),versions=new Map(),calls=[];
 const fetcher=async(url,init={})=>{
  const u=new URL(url);assert.equal(u.hostname,'arena-fixture.firebaseio.com');assert.match(u.pathname,/^\/arenaAdRewardsPrivateV1\//);
  assert.equal(init.headers.Authorization,'Bearer synthetic-admin');assert.equal(init.redirect,'error');
  const path=u.pathname,e=String(versions.get(path)||0);calls.push([path,init.method||'GET']);
  if((init.method||'GET')==='GET')return new Response(JSON.stringify(data.get(path)??null),{status:200,headers:{etag:e}});
  assert.equal(init.method,'PUT');
  if(init.headers['If-Match']!==e)return new Response('{}',{status:412});
  data.set(path,JSON.parse(init.body));versions.set(path,Number(e)+1);
  return new Response('{}',{status:200});
 };
 return {data,calls,fetcher};
}
function fixture({armed=true,fulfill=true,eligible=true,versions=1454}={}){
 let time=NOW,i=0;const db=fakeDb(),make=()=>createRewardRtdbStore({enabled:true,databaseUrl:'https://arena-fixture.firebaseio.com',adminToken:'synthetic-admin',fetcher:db.fetcher,clock:()=>time,requestBudget:40});
 const cfg={productionVersion:1454,rewardUnit:UNIT,rewardItem:'solo_continue',rewardAmount:1,storeReady:true,ssvReady:true,privacyReady:true,realNetworkApproved:true};
 const service=()=>createAdRewardService({enabled:()=>armed,fulfillmentEnabled:()=>fulfill,releaseEligible:async()=>true,entitlement:async()=>({allow:eligible,adFree:false,fresh:eligible,nonTransferable:true,nonRanked:true,solo:true,canContinue:true,...round}),store:make(),signPermit:async x=>'signed-fixture-'+x.jti,resolveKey:async id=>{assert.equal(id,'123');return kp.publicKey},clock:()=>time,nonce:()=>i++?nonceB:nonceA,config:cfg});
 return {service,db,advance:x=>{time+=x;},auth:{verified:true,uid:'fixture_owner'},other:{verified:true,uid:'fixture_other'},version:versions};
}
test('real crypto ECDSA DER verification and tamper rejection',async()=>{
 const url=await callback();const v=await verifySsv(url,async()=>kp.publicKey);assert.equal(v.nonce,nonceA);
 await assert.rejects(()=>verifySsv(url.replace('reward_amount=1','reward_amount=2'),async()=>kp.publicKey),e=>e.code==='invalid_signature');
 assert.throws(()=>readSsv(url.replace('&reward_amount=1','&reward_amount=1&reward_amount=1')));
 assert.throws(()=>readSsv(url.replace('custom_data='+nonceA,'custom_data=%41'+nonceA.slice(1))));
 assert.throws(()=>derEcdsaToRaw(new Uint8Array([48,6,2,1,0,2,1,1])));
});
test('default disabled, invalid auth, testing version and unknown entitlement fail before DB',async()=>{
 const x=fixture({armed:false});await assert.rejects(x.service().issue(x.auth,1454,round),/ads_disabled/);assert.equal(x.db.calls.length,0);
 const y=fixture();await assert.rejects(y.service().issue({...y.auth,verified:false},1454,round),/release_not_approved/);
 await assert.rejects(y.service().issue(y.auth,1453,round),/release_not_approved/);
 const z=fixture({eligible:false});await assert.rejects(z.service().issue(z.auth,1454,round),/ad_entitlement_unknown/);assert.equal(z.db.calls.length,0);
});
test('signed own unit verifies exactly one nontransferable round loss, no wallets, duplicate same idempotent',async()=>{
 const x=fixture();const issued=await x.service().issue(x.auth,1454,round);assert.equal(issued.ticket,nonceA);
 assert.deepEqual(await x.service().status(x.auth,nonceA),{state:'pending',purpose:'solo_continue'});
 await assert.rejects(x.service().status(x.other,nonceA),/not_found/);
 const url=await callback();assert.deepEqual(await x.service().callback(url),{ok:true});
 assert.deepEqual(await x.service().callback(url),{ok:true});
 assert.equal((await x.service().status(x.auth,nonceA)).state,'verified');
 assert.equal([...x.db.data.keys()].filter(k=>k.includes('/transactions/')).length,1);
 assert.equal([...x.db.data.keys()].filter(k=>k.includes('/losses/')).length,1);
 assert.ok([...x.db.data.keys()].every(k=>k.startsWith('/arenaAdRewardsPrivateV1/')));
 assert.ok(!JSON.stringify([...x.db.data.values()]).includes('"gold"'));
 await assert.rejects(x.service().issue(x.auth,1454,round),/reward_unavailable/);
});
test('signed wrong app unit/reward/stale/future callback cannot verify ticket',async()=>{
 const x=fixture();await x.service().issue(x.auth,1454,round);
 for(const options of [{unit:'5224354917'},{amount:30},{item:'gold'},{time:NOW-70000},{time:NOW+600000}]){
  await assert.rejects(x.service().callback(await callback(options)));
 }
 assert.equal((await x.service().status(x.auth,nonceA)).state,'pending');
});
test('transaction replay across different nonce and same round race cannot grant twice',async()=>{
 const x=fixture();await x.service().issue(x.auth,1454,round);x.advance(600001);
 // A second issuance after first expiry is permitted until a signed loss claim exists.
 const second=await x.service().issue(x.auth,1454,round);assert.equal(second.ticket,nonceB);
 const a=await callback({n:nonceA,time:NOW+2000}),b=await callback({n:nonceB,time:NOW+600001});
 const result=await Promise.allSettled([x.service().callback(a),x.service().callback(b)]);
 assert.equal(result.filter(r=>r.status==='fulfilled').length,1);
 assert.equal([...x.db.data.keys()].filter(k=>k.includes('/losses/')).length,1);
});
test('separate fulfillment disabled rejects signed callback; interstitial frequency atomic',async()=>{
 const x=fixture({fulfill:false});await x.service().issue(x.auth,1454,round);
 await assert.rejects(x.service().callback(await callback()),/ads_disabled/);
 const p=await x.service().interstitialPermit(x.auth,1454);assert.match(p.permit,/^signed-fixture-/);
 await assert.rejects(x.service().interstitialPermit(x.auth,1454),/frequency_limited/);
 x.advance(180000);assert.ok((await x.service().interstitialPermit(x.auth,1454)).permit);
});
test('Google key fetch is pinned HTTPS exact host and bounded version cache, fixture only',async()=>{
 const spki=await crypto.subtle.exportKey('spki',kp.publicKey),k=Buffer.from(spki).toString('base64');let calls=0;
 const resolver=googleKeyResolver({fetcher:async(url,init)=>{calls++;assert.equal(url,'https://www.gstatic.com/ads/reward/verifier-keys.json');assert.equal(init.redirect,'error');return new Response(JSON.stringify({keys:[{keyId:123,base64:k}]}),{status:200});},clock:()=>NOW});
 assert.equal((await verifySsv(await callback(),resolver)).nonce,nonceA);
 await resolver('123');assert.equal(calls,1);await assert.rejects(resolver('999'),/key_unavailable/);
});
