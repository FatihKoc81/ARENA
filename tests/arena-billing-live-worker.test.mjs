import {test} from "node:test";
import assert from "node:assert/strict";
import {generateKeyPairSync,createSign} from "node:crypto";
import {pathToFileURL} from "node:url";
import {readFile} from "node:fs/promises";
import worker from "../worker.js";
import {liveAccountId} from "../arena-market-v3.mjs";
import {accountId} from "../arena-billing-server.mjs";
const ORIGIN="https://arena.fixture",uid="fixture_owner",project="arena-mobile-1453",json=(v,status=200,headers={})=>new Response(JSON.stringify(v),{status,headers});
const req=(path,method="GET",token=null,body=undefined,origin=null)=>new Request(ORIGIN+path,{method,headers:{...(token?{Authorization:"Bearer "+token}:{}),...(body?{"Content-Type":"application/json"}:{}),...(origin?{Origin:origin}:{})},...(body?{body:JSON.stringify(body)}:{})});
test("worker default and unmatched billing routes safely closed, schedule no network",async()=>{let old=globalThis.fetch;globalThis.fetch=async()=>{throw Error("unexpected external call")};try{
 for(const p of ["/billing/live/v1/config","/billing/live/v1/balance","/billing/live/v1/preflight","/billing/live/v1/verify","/billing/live/v1/subscription","/billing/live/v1/solo/state","/billing/v2/config","/billing/v2/solo/state"]){let r=await worker.fetch(req(p),{});assert.equal(r.status,503,p);assert.equal(r.headers.get("cache-control"),"no-store");}
 assert.equal((await worker.fetch(req("/billing/live/v1/rtdn","POST",null,{a:1}),{})).status,404);
 assert.equal((await worker.fetch(req("/billing/live/v1/config"),{ARENA_MARKET_V3_LIVE_FULFILLMENT:"true"})).status,401);
 await worker.scheduled({}, {}, {waitUntil(){throw Error("scheduled unexpectedly")}});
 }finally{globalThis.fetch=old}});
test("existing non-billing paths unchanged byte-for-byte in status body headers",async()=>{if(!process.env.ARENA_ORIGINAL_WORKER_PATH)throw Error("original Worker fixture missing");const prev=(await import(pathToFileURL(process.env.ARENA_ORIGINAL_WORKER_PATH).href)).default;let old=globalThis.fetch;globalThis.fetch=async()=>{throw Error("network prohibited")};try{
 for(const [p,m,o] of [["/","GET"],["/notfound","GET"],["/send","POST"],["/send","POST","https://bad.example"],["/stt","POST","https://bad.example"],["/sec","POST","https://bad.example"],["/turn","POST"],["/testci","GET","https://bad.example"],["/","OPTIONS","https://arenagame.com.tr"]]){
  let a=await prev.fetch(req(p,m,null,undefined,o),{}),b=await worker.fetch(req(p,m,null,undefined,o),{});assert.equal(b.status,a.status,p);assert.equal(await b.text(),await a.text(),p);assert.deepEqual([...b.headers.entries()],[...a.headers.entries()],p);
 }
 }finally{globalThis.fetch=old}});
test("actual Worker signed Firebase JWT, authenticated config and isolated test/live solo state through HTTP; never remote provider test",async()=>{
 const keys=generateKeyPairSync("rsa",{modulusLength:2048}),privatePem=keys.privateKey.export({format:"pem",type:"pkcs8"}),publicJwk=keys.publicKey.export({format:"jwk"});const t=Math.floor(Date.now()/1000);
 const encode=x=>Buffer.from(JSON.stringify(x)).toString("base64url"),sign=(payload)=>{let unsigned=encode({alg:"RS256",kid:"fixture-billing"})+"."+encode(payload);return unsigned+"."+createSign("RSA-SHA256").update(unsigned).sign(keys.privateKey).toString("base64url");};
 const base={iss:"https://securetoken.google.com/"+project,aud:project,sub:uid,iat:t-10,exp:t+1800,auth_time:t-60,firebase:{sign_in_provider:"google.com"}},token=sign(base),invalid=sign({...base,exp:t-1});let calls=[],docs=new Map(), etags=new Map();
 const env={ARENA_MARKET_V3_LIVE_FULFILLMENT:"true",ARENA_MARKET_V3_VAULT_KEY_B64:Buffer.alloc(32,17).toString("base64"),ARENA_PLAY_BILLING_LICENSE_TEST:"true",ARENA_MARKET_V2_LICENSE_TEST:"true",ARENA_PLAY_BILLING_LICENSE_UIDS:uid,ARENA_PLAY_BILLING_SERVICE_ACCOUNT:"fixture-not-used",FIREBASE_API_KEY:"fixture-public-key",FIREBASE_SERVICE_ACCOUNT:JSON.stringify({client_email:"fixture@example.invalid",private_key:privatePem,token_uri:"https://oauth2.googleapis.com/token"})};
 let old=globalThis.fetch;globalThis.fetch=async(input,opt={})=>{let url=new URL(typeof input==="string"?input:input.url),method=opt.method??"GET";calls.push(url.hostname+url.pathname+":"+method);
  if(url.hostname==="www.googleapis.com"&&url.pathname.includes("/jwk/securetoken"))return json({keys:[{...publicJwk,kid:"fixture-billing"}]},200,{"Cache-Control":"max-age=3600"});
  if(url.hostname==="identitytoolkit.googleapis.com"&&url.pathname==="/v1/accounts:lookup")return json({users:[{localId:uid,validSince:String(t-100)}]});
  if(url.hostname==="oauth2.googleapis.com"&&url.pathname==="/token")return json({access_token:"synthetic-db-access",expires_in:3600});
  if(url.hostname===project+"-default-rtdb.europe-west1.firebasedatabase.app"){
   let key=url.pathname,etag=String(etags.get(key)??0);assert.equal(new Headers(opt.headers).get("Authorization"),"Bearer synthetic-db-access");
   if(method==="GET")return json(docs.get(key)??null,200,{etag});
   assert.equal(new Headers(opt.headers).get("If-Match"),etag);assert.equal(method,"PUT");docs.set(key,JSON.parse(opt.body));etags.set(key,Number(etag)+1);return json(docs.get(key));
  }
  throw Error("unexpected external fixture URL");
 };
 try{let bad=await worker.fetch(req("/billing/live/v1/config","GET",invalid),env);assert.equal(bad.status,401);assert.ok(!calls.some(x=>x.includes("accounts:lookup")));
  let lc=await worker.fetch(req("/billing/live/v1/config","GET",token),env),l=await lc.json();assert.equal(lc.status,200);assert.equal(l.testOnly,false);assert.equal(l.checkoutEnabled,false);assert.equal(l.soloEnabled,true);assert.equal(l.accountId,await liveAccountId(uid));
  let tc=await worker.fetch(req("/billing/v2/config","GET",token),env),v=await tc.json();assert.equal(tc.status,200);assert.equal(v.testOnly,true);assert.equal(v.checkoutEnabled,false);assert.equal(v.soloEnabled,true);assert.equal(v.accountId,await accountId(uid));assert.notEqual(v.accountId,l.accountId);
  let act={actionId:"fixture_solo_start_action_12345",previousRunId:null};let ls=await worker.fetch(req("/billing/live/v1/solo/start","POST",token,act),env);let x=await ls.json();assert.equal(ls.status,200);assert.equal(x.testOnly,false);assert.equal(x.run.lives,3);assert.equal(x.run.goal,15);assert.equal(x.run.question.options.length,4);
  let ts=await worker.fetch(req("/billing/v2/solo/start","POST",token,act),env);let y=await ts.json();assert.equal(ts.status,200);assert.equal(y.testOnly,true);assert.notEqual(y.run.runId,x.run.runId);
  assert.ok(docs.has("/arenaMarketV3LiveWallets/"+uid+".json"));assert.ok(docs.has("/arenaMarketV2LicenseTest/"+uid+".json"));
  assert.ok(!calls.some(x=>x.includes("androidpublisher")));
 }finally{globalThis.fetch=old;}
});
test("database rules deny direct access to all isolated wallets, claims and reconcile metadata",async()=>{let rules=JSON.parse(await readFile(new URL("../database_rules.json",import.meta.url),"utf8")).rules;for(const path of ["arenaMarketV2LicenseTest","arenaBillingLicenseTest","arenaMarketV3LiveWallets","arenaMarketV3LiveClaims","arenaMarketV3LiveReconcile"]){assert.deepEqual(rules[path],{".read":false,".write":false},path);}});
