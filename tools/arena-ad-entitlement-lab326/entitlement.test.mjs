import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { generateKeyPairSync, sign, webcrypto } from "node:crypto";
import { createEntitlementWorker, GOOGLE_KEYS, PROJECT, ROUTE } from "./worker.mjs";

globalThis.crypto ||= webcrypto;
const ORIGIN = "https://localhost", API = "https://ad-lab.fixture.invalid" + ROUTE;
const UID = "fixture_owner_326", OTHER = "fixture_other_326";
const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
const { privateKey: forgedKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
const jwk = { ...publicKey.export({ format: "jwk" }), kid: "fixture-test-key", use: "sig", alg: "RS256" };
const start = Date.now();
const part = o => Buffer.from(JSON.stringify(o)).toString("base64url");
function token(uid=UID,{claims={},header={},key=privateKey,stamp=start}={}){
  const sec=Math.floor(stamp/1000);
  const body={aud:PROJECT,iss:"https://securetoken.google.com/"+PROJECT,sub:uid,iat:sec,exp:sec+3600,auth_time:sec-50,firebase:{sign_in_provider:"google.com"},...claims};
  const raw=part({alg:"RS256",kid:jwk.kid,...header})+"."+part(body);
  return raw+"."+sign("RSA-SHA256",Buffer.from(raw),key).toString("base64url");
}
const json=(obj,status=200)=>new Response(JSON.stringify(obj),{status,headers:{"Content-Type":"application/json","Cache-Control":"max-age=60"}});
const record=(policy="sample", stamp=start)=>({schema:1,testOnly:true,mode:"sample-only",uid:UID,policy,expiresAt:stamp+600000});
function lab({enabled="true",uids=UID,payload=record(),missingKeys=false,brokenStore=false}={}){
  let stamp=start, row=payload;
  const keys=[],gets=[];
  const worker=createEntitlementWorker({now:()=>stamp,fetchPublicKeys:async(url,opts)=>{
    keys.push([url,opts.method]);assert.equal(url,GOOGLE_KEYS);assert.equal(opts.method,"GET");
    assert.equal(opts.redirect,"error");if(missingKeys)throw Error("offline key fixture");
    return json({keys:[jwk]});
  }});
  const env={ARENA_AD_LAB_READONLY_ENABLED:enabled,ARENA_AD_LAB_UIDS:uids,ARENA_AD_LAB_RECORDS:{
    async get(k,opts){gets.push([k,opts]);if(brokenStore)throw Error("offline store fixture");return row;}
    // There is no put, delete, DB secret, billing/reward API, or networked ad SDK.
  }};
  function request({url=API,method="GET",auth=token(),origin=ORIGIN,headers={},omitAuth=false}={}){
    return worker.fetch(new Request(url,{method,headers:{...(origin?{Origin:origin}:{}),...(!omitAuth&&auth?{Authorization:"Bearer "+auth}:{}),...headers}}),env);
  }
  return {worker,env,request,keys,gets,row(v){row=v},advance(ms){stamp+=ms}};
}

test("only exact isolated GET route; preflight no auth, no record writes, no broad CORS",async()=>{
  const f=lab();
  for(const method of ["POST","PUT","DELETE","PATCH","HEAD"])assert.equal((await f.request({method})).status,405);
  for(const url of [API+"?uid="+OTHER,"https://ad-lab.fixture.invalid/billing/v2/balance","https://ad-lab.fixture.invalid/billing/v2/verify"])assert.equal((await f.request({url})).status,404);
  for(const origin of ["https://evil.invalid",null]){const r=await f.request({origin});assert.equal(r.status,403);assert.equal(r.headers.get("Access-Control-Allow-Origin"),null);}
  assert.equal((await f.request({method:"OPTIONS",headers:{"Access-Control-Request-Method":"POST"}})).status,405);
  assert.equal((await f.request({method:"OPTIONS",headers:{"Access-Control-Request-Method":"GET","Access-Control-Request-Headers":"X-Other"}})).status,405);
  const r=await f.request({method:"OPTIONS",omitAuth:true,headers:{"Access-Control-Request-Method":"GET","Access-Control-Request-Headers":"authorization"}});
  assert.equal(r.status,204);assert.equal(r.headers.get("Access-Control-Allow-Origin"),ORIGIN);
  assert.deepEqual(f.keys,[]);assert.deepEqual(f.gets,[]);
});
test("valid signed Google owner + explicit unexpired sample-only lab record gives no wallet or reward fields",async()=>{
  const f=lab();
  const r=await f.request();assert.equal(r.status,200);assert.equal(r.headers.get("Cache-Control"),"private, no-store, max-age=0");
  assert.deepEqual(await r.json(),{testOnly:true,mode:"sample-only",uid:UID,policy:"sample",expiresAt:start+60000});
  assert.deepEqual(f.gets,[["entitlement:"+UID,{type:"json"}]]);
  assert.deepEqual(f.keys,[[GOOGLE_KEYS,"GET"]]);
  f.row(record("ad-free"));assert.equal((await (await f.request()).json()).policy,"ad-free");
  assert.equal(f.keys.length,1,"bounded key cache");
});
test("gates, allowed UID and explicit record fail closed; no implicit test allowance",async()=>{
  for(const config of [{enabled:"false"},{uids:""},{uids:"invalid uid"}]){const f=lab(config);assert.equal((await f.request()).status,503);assert.equal(f.gets.length,0);}
  const a=lab();assert.equal((await a.request({auth:token(OTHER)})).status,403);assert.equal(a.gets.length,0);
  for(const payload of [null,{},record("live"),{...record(),uid:OTHER},{...record(),mode:"production"},{...record(),expiresAt:start},{...record(),expiresAt:start+86400001},{...record(),testOnly:false}]){
    const f=lab({payload});assert.equal((await f.request()).status,403);assert.equal(f.gets.length,1);
  }
  assert.equal((await lab({brokenStore:true}).request()).status,503);
});
test("real RSA verification rejects forged, wrong audience/issuer/provider/time/algorithm tokens",async()=>{
  const sec=Math.floor(start/1000), f=lab();
  const cases=[
    "not-a-jwt",token(UID,{key:forgedKey}),token(UID,{header:{alg:"none"}}),
    token(UID,{header:{kid:"unknown"}}),token(UID,{header:{crit:["custom"]}}),
    token(UID,{claims:{aud:"wrong"}}),token(UID,{claims:{iss:"https://evil.invalid"}}),
    token(UID,{claims:{exp:sec}}),token(UID,{claims:{iat:sec+90}}),
    token(UID,{claims:{auth_time:sec+90}}),token(UID,{claims:{exp:sec+86400}}),
    token(UID,{claims:{firebase:{sign_in_provider:"anonymous"}}}),token(UID,{claims:{firebase:{sign_in_provider:"password"}}}),token(UID,{claims:{firebase:{sign_in_provider:"google.com",tenant:"wrong-tenant"}}})
  ];
  for(const auth of cases)assert.equal((await f.request({auth})).status,401);
  assert.equal((await f.request({omitAuth:true})).status,401);assert.equal(f.gets.length,0);
  const broken=lab({missingKeys:true});assert.equal((await broken.request()).status,503);assert.equal(broken.gets.length,0);
});

const client=fs.readFileSync(new URL("./arena-billing-license.js",import.meta.url),"utf8");
const ads=fs.readFileSync(new URL("./ads.js",import.meta.url),"utf8");
assert.equal(client.split("__UNCONFIGURED_LAB_ENTITLEMENT_URL__").length,2);
assert.deepEqual([...new Set(ads.match(/ca-app-pub-[0-9]+\/[0-9]+/g))].sort(),
 ["ca-app-pub-3940256099942544/1033173712","ca-app-pub-3940256099942544/5224354917"]);
function user(uid=UID,isAnonymous=false){return {uid,isAnonymous,calls:[],getIdToken:async function(force){this.calls.push(force);return token(uid);}}}
function harness({who=user(),configured=true,labEnv=lab(),replyOverride,consent=false,legacy=false,native=true}={}){
  let current=who,authCb,stamp=start,approved=consent;
  const seen=[],sdk=[],nodes=[],stored=new Map(),events=new Map();
  class FixtureDate extends Date{static now(){return stamp}}
  const f={apps:[{}],auth:()=>({get currentUser(){return current},onAuthStateChanged(cb){authCb=cb}})};
  const node=()=>({style:{cssText:""},textContent:"",appendChild(){},setAttribute(){},remove(){this.removed=true}});
  const doc={readyState:"complete",getElementById:id=>nodes.find(x=>x.id===id&&!x.removed)||null,createElement:node,body:{appendChild(e){nodes.push(e)}}};
  const mockAdMob={
    async requestConsentInfo(){return {status:"NOT_REQUIRED"}},
    async initialize(opts){sdk.push(["initialize",opts]);assert.equal(opts.initializeForTesting,true)},
    async addListener(event,cb){events.set(event,cb);return {remove(){events.delete(event)}}},
    async prepareRewardVideoAd(opts){sdk.push(["prepare",opts]);assert.equal(opts.adId,"ca-app-pub-3940256099942544/5224354917");assert.equal(opts.isTesting,true)},
    async showRewardVideoAd(){sdk.push(["show"]); /* Deliberately synthetic callback stress test, never an ad or impression. */
      events.get("onRewardedVideoAdReward")?.({amount:999999});
      events.get("onRewardedVideoAdDismissed")?.();
    }
  };
  const w={ARENA_PLAY:true,ARENA_TEST:true,firebase:f,addEventListener(){},Capacitor:{isNativePlatform:()=>native,Plugins:{
    AdMob:mockAdMob,ArenaAdConsent:{canRequestAds:async()=>({canRequestAds:approved})}
  }}};
  if(legacy)w.ArenaBillingLicense={adEntitlement:()=>"allow",available:()=>true,adFree:()=>false};
  const fetch=async(url,opts)=>{
    seen.push([url,opts.method]);assert.equal(url,API,"only isolated host; no live billing/ads");
    assert.equal(opts.method,"GET");assert.equal(opts.redirect,"error");assert.equal(opts.cache,"no-store");
    assert.ok(opts.signal);assert.match(opts.headers.Authorization,/^Bearer /);
    return replyOverride?replyOverride(url,opts):labEnv.request({auth:opts.headers.Authorization.slice(7)});
  };
  const ctx={window:w,firebase:f,Capacitor:w.Capacitor,document:doc,fetch,Date:FixtureDate,URL,AbortController,setTimeout,clearTimeout,localStorage:{getItem:k=>stored.get(k),setItem:(k,v)=>stored.set(k,v)}};
  vm.runInNewContext(configured?client.replace("__UNCONFIGURED_LAB_ENTITLEMENT_URL__",API):client,ctx);
  vm.runInNewContext(ads,ctx);
  return {w,m:w.ArenaBillingLicenseTest,seen,sdk,nodes,stored,events,advance(ms){stamp+=ms;labEnv.advance(ms)},switchUser(u,notify=false){current=u;if(notify)authCb()},reward(){return new Promise(r=>w.cemberReklam("odul",r))}};
}

test("unconfigured source and guest, non-Test or legacy fallback cannot grant or send a token",async()=>{
  for(const cfg of [{configured:false},{who:user(UID,true),legacy:true},{who:null,legacy:true}]){
    const h=harness(cfg);await h.m.refresh();assert.equal(h.m.adEntitlement(),"unknown");assert.equal(await h.reward(),false);
    assert.deepEqual(h.seen,[]);assert.deepEqual(h.sdk,[]);
  }
  const h=harness({legacy:true});h.w.ARENA_TEST=false;await h.m.refresh();assert.equal(await h.reward(),false);
  assert.deepEqual(h.seen,[]);assert.deepEqual(h.sdk,[]);
});

test("actual app entitlement client reads signed record and stays fail closed without consent; no checkout bridge",async()=>{
  const h=harness();await h.m.refresh();
  assert.equal(h.m.available(),false);assert.equal(h.m.adEntitlement(),"allow");
  assert.deepEqual(h.seen,[[API,"GET"]]);assert.equal(await h.reward(),false);assert.deepEqual(h.sdk,[]);
  h.advance(60001);assert.equal(h.m.adEntitlement(),"unknown");
  const a=harness({labEnv:lab({payload:record("ad-free")}),consent:true});await a.m.refresh();assert.equal(a.m.adEntitlement(),"ad-free");
  assert.equal(await a.reward(),false);assert.deepEqual(a.sdk,[]);
});

test("HTTP401 bounded refresh and wrong mode/identity/expiry are refused by the app",async()=>{
  const u=user(), f=lab();let n=0;
  const h=harness({who:u,replyOverride:()=>++n===1?json({error:"authentication"},401):f.request()});
  await h.m.refresh();assert.equal(h.m.adEntitlement(),"allow");assert.deepEqual(u.calls,[false,true]);
  const good={testOnly:true,mode:"sample-only",uid:UID,policy:"sample",expiresAt:start+60000};
  for(const resp of [json({...good,testOnly:false}),json({...good,mode:"production"}),json({...good,uid:OTHER}),json({...good,expiresAt:start}),json({...good,expiresAt:start+66000}),json({...good,policy:"live"}),json({error:"license_tester_required"},403),json({error:"lab_not_enabled"},503)]){
    const x=harness({replyOverride:()=>resp,consent:true});assert.equal(await x.reward(),false);assert.equal(x.m.adEntitlement(),"unknown");assert.deepEqual(x.sdk,[]);
  }
});

test("late response from previous signed-in account is discarded",async()=>{
  let began,done;const gate=new Promise(r=>began=r);
  const h=harness({replyOverride:()=>{began();return new Promise(r=>done=r);}});
  const p=h.m.refreshAdEntitlement(true);await gate;h.switchUser(user(OTHER));
  done(json({testOnly:true,mode:"sample-only",uid:UID,policy:"sample",expiresAt:start+60000}));
  await p;assert.equal(h.m.adEntitlement(),"unknown");assert.deepEqual(h.sdk,[]);
});

test("synthetic SDK completion is rejected as a reward even with valid sample test access and consent",async()=>{
  const h=harness({consent:true});await h.m.refresh();assert.equal(h.m.adEntitlement(),"allow");
  assert.equal(await h.reward(),false,"diagnostic must not grant any reward");
  assert.deepEqual(h.sdk.map(x=>x[0]),["initialize","prepare","show"]);
  assert.match(h.w.arenaReklamDurum(),/Gerçek ödül verilmedi/);
  assert.ok(h.nodes.some(x=>/Gerçek ödül verilmedi/.test(x.textContent)));
});
