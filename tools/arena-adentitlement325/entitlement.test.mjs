import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {generateKeyPairSync,sign} from 'node:crypto';
import worker from '../../packaged-tests325/worker.mjs';

const bills=fs.readFileSync('packaged-tests325/arena-billing-license.js','utf8'),ads=fs.readFileSync('packaged-tests325/ads.js','utf8');
const API='https://arena-bildirim.fatihkoc7.workers.dev/billing/v2',UID='fixture_user_325',UID2='fixture_user_326';
const {privateKey,publicKey}=generateKeyPairSync('rsa',{modulusLength:2048});
const kid='offline-fixture-key',jwk={...publicKey.export({format:'jwk'}),kid};
const env={ARENA_PLAY_BILLING_LICENSE_TEST:'true',ARENA_MARKET_V2_LICENSE_TEST:'true',ARENA_PLAY_BILLING_LICENSE_UIDS:UID,ARENA_PLAY_BILLING_SERVICE_ACCOUNT:'offline-fixture-only',FIREBASE_SERVICE_ACCOUNT:JSON.stringify({client_email:'fixture@example.invalid',private_key:privateKey.export({type:'pkcs8',format:'pem'}).toString()})};
function token(uid,provider='google.com'){
 const now=Math.floor(Date.now()/1000),part=o=>Buffer.from(JSON.stringify(o)).toString('base64url');
 const raw=part({alg:'RS256',kid})+'.'+part({aud:'arena-mobile-1453',iss:'https://securetoken.google.com/arena-mobile-1453',sub:uid,iat:now,exp:now+3600,firebase:{sign_in_provider:provider}});
 return raw+'.'+sign('RSA-SHA256',Buffer.from(raw),privateKey).toString('base64url');
}
const user=uid=>({uid,isAnonymous:false,tokenCalls:[],getIdToken:async function(force){this.tokenCalls.push(force);return token(uid);}});
function response(data,status=200){return new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json'}});}
const empty=()=>({version:2,gold:37,diamonds:2,continues:1,goldDebt:0,diamondsDebt:0,receipts:{},spends:{},subscriptions:{},welcome:false});
let ledger=null,network=[];const originalFetch=globalThis.fetch;
globalThis.fetch=async(url,opts={})=>{
 const path=String(url),method=opts.method||'GET';network.push({url:path,method});
 // All provider calls intercepted; no real network or token/ledger write of any kind.
 if(path==='https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'&&method==='GET')return response({keys:[jwk]});
 if(path==='https://oauth2.googleapis.com/token'&&method==='POST')return response({access_token:'isolated-fixture-db-token',expires_in:60});
 if(path==='https://arena-mobile-1453-default-rtdb.europe-west1.firebasedatabase.app/arenaMarketV2LicenseTest/'+UID+'.json'&&method==='GET')return new Response(JSON.stringify(ledger),{headers:{etag:'"fixture-etag"','Content-Type':'application/json'}});
 throw Error('Blocked unexpected outbound '+method+' '+path);
};
test.after(()=>{globalThis.fetch=originalFetch});
function harness({who=user(UID),flags={...env},bridge=null,fetchOverride=null,now=Date.now()}={}){
 let current=who,authCb,clock=now;
 const sent=[],calls=[],nodes=[],stored=new Map();class FixtureDate extends Date{static now(){return clock}}
 const f={apps:[{}],auth:()=>({get currentUser(){return current},onAuthStateChanged(cb){authCb=cb}})};
 const node=()=>({style:{cssText:''},textContent:'',appendChild(){},setAttribute(){},remove(){this.removed=true}});
 const doc={readyState:'complete',getElementById:id=>nodes.find(x=>x.id===id&&!x.removed)||null,createElement:node,body:{appendChild(e){nodes.push(e)}}};
 const w={ARENA_PLAY:true,ARENA_TEST:true,firebase:f,addEventListener(){},Capacitor:{isNativePlatform:()=>true,Plugins:{...(bridge?{ArenaBilling:bridge}:{}),AdMob:{requestConsentInfo:async()=>({status:'NOT_REQUIRED'}),initialize(){calls.push('init')},prepareRewardVideoAd(){calls.push('request')},showRewardVideoAd(){calls.push('show')}},ArenaAdConsent:{canRequestAds:async()=>({canRequestAds:false})}}}};
 const fetch=async (url,opts={})=>{
  sent.push({url,method:opts.method||'GET',tokenPresent:typeof opts.headers?.Authorization==='string'});
  assert.equal(url,API+'/balance','no other route from ad-only fixture');
  assert.equal(opts.method,'GET');assert.ok(opts.signal);assert.match(opts.headers.Authorization,/^Bearer /);
  if(fetchOverride)return fetchOverride(url,opts,flags);
  const headers=new Headers(opts.headers);headers.set('Origin','https://localhost');
  return worker.fetch(new Request(url,{method:'GET',headers}),flags);
 };
 const c={window:w,firebase:f,Capacitor:w.Capacitor,document:doc,fetch,Date:FixtureDate,AbortController,setTimeout,clearTimeout,localStorage:{getItem:k=>stored.get(k),setItem:(k,v)=>stored.set(k,v)}};
 vm.runInNewContext(bills,c);vm.runInNewContext(ads,c);
 return {w,m:w.ArenaBillingLicenseTest,sent,calls,nodes,stored,flags,authChange(v,notify=false){current=v;if(notify)authCb()},advance(ms){clock+=ms},reward(){return new Promise(r=>w.cemberReklam('odul',r))}};
}
test('actual local worker gate preflight and missing launch flags / token stay closed',async()=>{
 const headers={Origin:'https://localhost'};
 const r=await worker.fetch(new Request(API+'/balance',{method:'OPTIONS',headers}),env);
 assert.equal(r.status,204);assert.equal(r.headers.get('Access-Control-Allow-Origin'),'https://localhost');
 const a=await worker.fetch(new Request(API+'/balance',{headers}),{...env,ARENA_PLAY_BILLING_LICENSE_TEST:'false'});
 assert.equal(a.status,503);assert.equal((await a.json()).error,'billing_not_enabled');
 const b=await worker.fetch(new Request(API+'/balance',{headers}),env);assert.equal(b.status,401);
});
test('real packaged client, actual local worker auth/billing/market route, no Play bridge and only read-only wallet GET',async()=>{
 ledger=empty();network.length=0;
 const h=harness();
 await h.m.refresh();assert.equal(h.m.available(),false);assert.equal(h.m.adEntitlement(),'allow');assert.equal(h.m.adEntitlementStatus().code,'allow');
 assert.equal(h.sent.length,1);assert.ok(h.sent.every(x=>x.method==='GET'&&x.tokenPresent));
 assert.ok(network.some(x=>x.url.endsWith('/arenaMarketV2LicenseTest/'+UID+'.json')));
 assert.ok(network.filter(x=>x.url.includes('firebasedatabase.app')).every(x=>x.method==='GET'));
 assert.equal(await h.reward(),false);assert.deepEqual(h.calls,[],'consent denied: no init/show/request/reward');
 h.advance(60001);assert.equal(h.m.adEntitlement(),'unknown');
 ledger={...empty(),subscriptions:{receipt:{product:'arena_premium_monthly',entitled:true,replaced:false,expiry:Date.now()+240000,verifiedAt:Date.now()}}};
 await h.m.refreshAdEntitlement(true);assert.equal(h.m.adEntitlement(),'ad-free');assert.equal(await h.reward(),false);assert.deepEqual(h.calls,[]);
});
test('actual local worker returns specific missing licence tester / flags; actual rewarded tap retries independently',async()=>{
 ledger=empty();
 const h=harness({flags:{...env,ARENA_PLAY_BILLING_LICENSE_UIDS:''}});
 await h.m.refresh();assert.equal(h.m.adEntitlement(),'unknown');assert.equal(h.m.adEntitlementStatus().code,'license_tester_required');assert.equal(h.m.adEntitlementStatus().status,403);
 h.flags.ARENA_PLAY_BILLING_LICENSE_UIDS=UID;
 assert.equal(await h.reward(),false);assert.equal(h.sent.length,2,'reward button retries read after initial denial');assert.equal(h.m.adEntitlement(),'allow');assert.deepEqual(h.calls,[],'consent still denied');
 const h2=harness({flags:{...env,ARENA_MARKET_V2_LICENSE_TEST:'false'}});await h2.m.refresh();assert.equal(h2.m.adEntitlement(),'unknown');assert.equal(h2.m.adEntitlementStatus().code,'market_v2_not_enabled');
 assert.equal(await h2.reward(),false);assert.ok(h2.nodes.some(e=>e.id==='arenaAdUnavailableNotice'&&/sunucuda etkin değil.*HTTP 503/.test(e.textContent)));assert.deepEqual(h2.calls,[]);
});
test('previous Google token HTTP401 -> official refresh once; production, malformed or forbidden responses never grant ads',async()=>{
 const u=user(UID);let count=0;
 const h=harness({who:u,fetchOverride:async(url,opts,flags)=>{
  if(count++===0)return response({error:'billing_login_required'},401);
  const headers=new Headers(opts.headers);headers.set('Origin','https://localhost');return worker.fetch(new Request(url,{headers}),flags);
 }});
 ledger=null;await h.m.refresh();assert.equal(h.m.adEntitlement(),'allow');assert.deepEqual(u.tokenCalls,[false,true]);
 for(const [reply,code] of [[()=>response({testOnly:false,adFree:false,gold:0,diamonds:0,continues:0,premiumUntil:0,ultraUntil:0}),'test_mode'],[()=>response({testOnly:true,adFree:'false',gold:0,diamonds:0,continues:0,premiumUntil:0,ultraUntil:0}),'invalid_wallet'],[()=>response({testOnly:true,adFree:false,gold:0,diamonds:0,continues:0,premiumUntil:Date.now()+100000,ultraUntil:0}),'invalid_wallet'],[()=>response({},404),'not_found'],[()=>new Response('error code: 1010',{status:403}),'server_forbidden'],[()=>{throw Error('network fixture')},'network']]){
  const x=harness({fetchOverride:async()=>reply()});assert.equal(await x.reward(),false);assert.equal(x.m.adEntitlement(),'unknown');assert.equal(x.m.adEntitlementStatus().code,code);assert.deepEqual(x.calls,[]);assert.ok(x.nodes.some(e=>e.id==='arenaAdUnavailableNotice'&&e.textContent.length>15));
 }
 const y=harness({fetchOverride:async()=>response({error:'billing_login_required'},401)});await y.m.refresh();assert.equal(y.m.adEntitlementStatus().code,'authentication');assert.equal(y.sent.length,2);
});
test('late signed-in wallet response after account switch cannot grant; no stale allowance after expiry or unavailable Test',async()=>{
 let resolveOld,started;const wait=new Promise(r=>started=r);
 const h=harness({fetchOverride:async()=>{started();return new Promise(r=>resolveOld=r)}});
 const a=h.m.refreshAdEntitlement(true);await wait;h.authChange(user(UID2));resolveOld(response({testOnly:true,adFree:false,gold:1,diamonds:0,continues:0,premiumUntil:0,ultraUntil:0}));await a;
 assert.equal(h.m.adEntitlement(),'unknown');assert.equal(h.m.adEntitlementStatus().code,'not_checked');
 h.w.ARENA_TEST=false;assert.equal(await h.m.refreshAdEntitlement(true),null);assert.equal(h.m.adEntitlement(),'unknown');
 assert.equal(h.m.adEntitlementStatus().code,'native_test_required');assert.deepEqual(h.calls,[]);
});
