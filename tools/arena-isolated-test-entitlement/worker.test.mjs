import test from 'node:test';
import assert from 'node:assert/strict';
import {generateKeyPairSync,sign} from 'node:crypto';
import {createWorker,keyForUid} from './worker.mjs';
import {projectObservedLedger} from './project-observed-ledger.mjs';

const uid='fixture_test_user_001',other='fixture_test_user_002',project='arena-mobile-1453';
const {privateKey,publicKey}=generateKeyPairSync('rsa',{modulusLength:2048});
const key={...publicKey.export({format:'jwk'}),kid:'fixture-key-only'};
const base='https://isolated-test.example.invalid/v1/ad-entitlement';
function jwt(clock,changes={},hChanges={}){
 const sec=Math.floor(clock/1000),enc=x=>Buffer.from(JSON.stringify(x)).toString('base64url');
 const a=enc({alg:'RS256',kid:key.kid,...hChanges}),b=enc({sub:uid,aud:project,iss:'https://securetoken.google.com/'+project,iat:sec-5,exp:sec+3000,auth_time:sec-60,firebase:{sign_in_provider:'google.com'},...changes});
 const data=a+'.'+b;return data+'.'+sign('RSA-SHA256',Buffer.from(data),privateKey).toString('base64url');
}
const empty=()=>({version:2,gold:0,diamonds:0,continues:0,goldDebt:0,diamondsDebt:0,receipts:{},spends:{},subscriptions:{},welcome:false});
const observed=(stamp,ledger=null,subject=uid)=>projectObservedLedger({uid:subject,namespace:'arenaMarketV2LicenseTest',httpStatus:200,sourceRevision:'offline-fixture-etag',observedAt:stamp,ledger});
function harness(){
 let clock=Date.now(),value=null,reads=0,writes=0,origin='https://localhost',lookup=async()=>({uid,disabled:false,validSince:'0'});
 const worker=createWorker({now:()=>clock,fetchJwks:async()=>({keys:[key],maxAge:300}),accountLookup:async(token,apiKey)=>{assert.ok(token.includes('.'));assert.equal(apiKey,'fixture_public_web_key_325');return lookup(token);}});
 const env={ARENA_TEST_AD_ENABLED:'true',ARENA_TEST_AD_UIDS:uid,ARENA_TEST_FIREBASE_WEB_API_KEY:'fixture_public_web_key_325',ARENA_TEST_AD_READER_MODE:'snapshot',ARENA_TEST_ENTITLEMENT_READS:{
  async get(k,type){reads++;assert.equal(k,await keyForUid(uid));assert.equal(type,'json');return value;},
  async put(){writes++;throw Error('NO WRITES')},async delete(){writes++;throw Error('NO WRITES')}
 }};
 return {env,worker,stamp:()=>clock,advance(ms){clock+=ms},record(x){value=x},lookup(fn){lookup=fn},counts:()=>({reads,writes}),go({method='GET',url=base,token=jwt(clock),withOrigin=origin,extra={}}={}){
  const headers={...(token?{Authorization:'Bearer '+token}:{}),...(withOrigin?{Origin:withOrigin}:{}),...extra};
  return worker.fetch(new Request(url,{method,headers}),env);
 }};
}
test('isolated disabled/missing binding is closed; only exact GET and CORS allowed',async()=>{
 const h=harness();h.env.ARENA_TEST_AD_ENABLED='false';assert.equal((await h.go()).status,503);assert.deepEqual(h.counts(),{reads:0,writes:0});
 h.env.ARENA_TEST_AD_ENABLED='true';assert.equal((await h.go({method:'POST'})).status,405);assert.equal((await h.go({url:base+'?uid='+other})).status,404);
 assert.equal((await h.go({withOrigin:'https://arenagame.com.tr'})).status,403);
 const p=await h.go({method:'OPTIONS',token:null,extra:{'Access-Control-Request-Method':'GET'}});assert.equal(p.status,204);assert.equal(p.headers.get('Access-Control-Allow-Origin'),'https://localhost');
 assert.equal((await h.go({url:'https://isolated-test.example.invalid/billing/v2/spend'})).status,404);
 delete h.env.ARENA_TEST_ENTITLEMENT_READS;assert.equal((await h.go()).status,503);assert.equal(h.counts().writes,0);
});
test('signed current Google Firebase test user only; blank, expired, bad provider, bad signature, wrong audience denied before reader',async()=>{
 const h=harness(),now=h.stamp();
 for(const token of [null,jwt(now,{exp:Math.floor(now/1000)-1}),jwt(now,{aud:'other-project'}),jwt(now,{firebase:{sign_in_provider:'anonymous'}}),jwt(now,{iat:Math.floor(now/1000)-1000}),jwt(now,{}, {alg:'HS256'}),jwt(now).replace(/\.[^.]+$/,'.invalid')]){
  const r=await h.go({token});assert.equal(r.status,401);assert.equal((await r.json()).error,'authentication');
 }
 let r=await h.go({token:jwt(now,{sub:other})});assert.equal(r.status,403);assert.equal((await r.json()).error,'license_tester_required');assert.deepEqual(h.counts(),{reads:0,writes:0});
});
test('current official account lookup must match UID and reject revoked, disabled or unavailable user before reader',async()=>{
 const h=harness();h.record(observed(h.stamp()));
 for(const account of [null,{uid:other,disabled:false,validSince:'0'},{uid,disabled:true,validSince:'0'},{uid,disabled:false,validSince:String(Math.floor(h.stamp()/1000))},{uid,disabled:false}]){
  h.lookup(async()=>account);assert.equal((await h.go()).status,401);
 }
 h.lookup(async()=>{throw Error('lookup unavailable')});assert.equal((await h.go()).status,502);
 assert.deepEqual(h.counts(),{reads:0,writes:0});
});
test('allowlist alone or missing/stale/wrong UID/forged-mode snapshot never makes eligible',async()=>{
 const h=harness();let r=await h.go();assert.equal(r.status,503);
 for(const record of [{...observed(h.stamp()),uid:other},{...observed(h.stamp()),testOnly:false},{...observed(h.stamp()),source:'production-wallet'},{...observed(h.stamp()),observedAt:h.stamp()-120001},{...observed(h.stamp()),adFree:false,premiumUntil:h.stamp()+60000}]){
  h.record(record);r=await h.go();assert.equal(r.status,503);assert.equal((await r.json()).error,'wallet_unavailable');
 }
 assert.equal(h.counts().writes,0);
});
test('explicit successful Test-ledger observation only; minimal output and no mutation/normal wallet data',async()=>{
 const h=harness(),stamp=h.stamp();h.record(observed(stamp,null));
 const r=await h.go();assert.equal(r.status,200);assert.equal(r.headers.get('Cache-Control'),'no-store');
 const j=await r.json();assert.deepEqual(j,{testOnly:true,verified:true,adFree:false,premiumUntil:0,ultraUntil:0,expiresAt:stamp+120000});assert.deepEqual(h.counts(),{reads:1,writes:0});
 h.advance(120001);assert.equal((await h.go()).status,503);
});
test('paid Test entitlement is ad-free and expiration does NOT automatically grant eligibility',async()=>{
 const h=harness(),stamp=h.stamp();
 h.record(observed(stamp,{...empty(),subscriptions:{r:{product:'arena_premium_monthly',entitled:true,replaced:false,verifiedAt:stamp,expiry:stamp+40000}}}));
 const r=await h.go(),j=await r.json();assert.equal(r.status,200);assert.equal(j.adFree,true);assert.equal(j.premiumUntil,stamp+40000);assert.equal(j.expiresAt,stamp+40000);
 h.advance(40001);assert.equal((await h.go()).status,503);
});
test('projection rejects unverified HTTP, wrong namespace, malformed missing data and stale potentially active entitlement',()=>{
 const stamp=Date.now(),args={uid,namespace:'arenaMarketV2LicenseTest',httpStatus:200,observedAt:stamp,sourceRevision:'offline-fixture-etag',ledger:null};
 for(const changes of [{httpStatus:403},{namespace:'normalWallet'},{sourceRevision:''},{ledger:undefined},{ledger:{version:1}},{ledger:{...empty(),subscriptions:{r:{product:'arena_premium_monthly',entitled:true,replaced:false,verifiedAt:stamp-300001,expiry:stamp+100000}}}}]){
  assert.throws(()=>projectObservedLedger({...args,...changes}));
 }
});
test('private live reader binding gets UID only, does not forward bearer and never silently fall back to snapshot',async()=>{
 const h=harness();h.env.ARENA_TEST_AD_READER_MODE='service';assert.equal((await h.go()).status,503);
 let requests=0;h.env.ARENA_TEST_LEDGER_READER={async fetch(req){requests++;assert.equal(req.method,'GET');assert.equal(req.url,'https://arena-test-ledger.internal/v1/observation');assert.equal(req.headers.get('X-Arena-Test-Uid'),uid);assert.equal(req.headers.get('Authorization'),null);return new Response(JSON.stringify(observed(h.stamp(),empty())),{status:200});}};
 let r=await h.go();assert.equal(r.status,200);assert.equal(requests,1);assert.deepEqual(h.counts(),{reads:0,writes:0});
 h.env.ARENA_TEST_LEDGER_READER={async fetch(){throw Error('unavailable')}};h.record(observed(h.stamp()));r=await h.go();assert.equal(r.status,503);assert.deepEqual(h.counts(),{reads:0,writes:0});
});
