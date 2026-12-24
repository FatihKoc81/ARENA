import test from "node:test";
import assert from "node:assert/strict";
import {createLiveBillingAdapter} from "./arena-billing-live-adapter.mjs";
import {liveAccountId,verifyLiveMarketPurchase,verifyLivePremium,liveBalance,liveMarketBalance,reconcileLiveBilling,reverseLiveVoidedPurchase} from "./arena-market-v3.mjs";
import {digest,accountId} from "./arena-billing-server.mjs";
const GOLD="arena_gold_1000",PREMIUM="arena_premium_monthly",A="ownerA",B="ownerB",tok="synthetic-purchase-token-0001",subTok="synthetic-subscription-token-001";
const order="GPA.1111-2222-3333-44444",subOrder="GPA.2222-3333-4444-55555",nextOrder=subOrder+"..1";
const clone=x=>JSON.parse(JSON.stringify(x)),json=(x,status=200,headers={})=>new Response(JSON.stringify(x),{status,headers});
function prune(x){if(x===null||x===undefined)return undefined;if(Array.isArray(x))return x.map(prune);if(typeof x==="object"){const entries=Object.entries(x).map(([k,v])=>[k,prune(v)]).filter(([,v])=>v!==undefined);return entries.length?Object.fromEntries(entries):undefined;}return x;}
function fixture(){
 let now=1700000000000,conflicts=0,forcedConflict=0,consumeFailures=0,ackFailures=0,forcePubFailure=false;
 const rows=new Map(),versions=new Map(),purchases=new Map(),subs=new Map(),requests=[],voidPages=new Map();
 const env={ARENA_MARKET_V3_LIVE_FULFILLMENT:"true",ARENA_MARKET_V3_VAULT_KEY_B64:Buffer.alloc(32,17).toString("base64")};
 rows.set("arenaMarketV2LicenseTest/"+A,{gold:77});
 const fetchImpl=async(url,init={})=>{
  const u=new URL(url),method=init.method??"GET";requests.push({host:u.hostname,method,path:u.pathname,query:u.search});
  if(u.hostname.endsWith(".firebaseio.com")){
   const path=decodeURIComponent(u.pathname.slice(1,-5)),v=versions.get(path)??0,etag='"'+v+'"';
   assert.equal(init.headers.Authorization,"Bearer fixture-db");
   if(method==="GET"){
    if(u.searchParams.has("orderBy")){
     const start=JSON.parse(u.searchParams.get("startAt")??'null'),limit=Number(u.searchParams.get("limitToFirst")),out={};
     const keys=[...rows.keys()].filter(k=>k.startsWith(path+"/")).map(k=>k.slice(path.length+1)).sort().filter(k=>start===null||k>=start).slice(0,limit);
     for(const k of keys)out[k]=rows.get(path+"/"+k);return json(Object.keys(out).length?out:null);
    }return json(rows.get(path)??null,200,{etag});
   }
   if(method==="PUT"){if(forcedConflict>0){forcedConflict--;conflicts++;versions.set(path,v+1);return json(null,412,{etag});}if(init.headers["If-Match"]!==etag){conflicts++;return json(null,412,{etag});}const next=prune(JSON.parse(init.body));rows.set(path,next??null);versions.set(path,v+1);return json(next??null);}
   throw Error("unexpected db method");
  }
  assert.equal(u.hostname,"androidpublisher.googleapis.com");assert.equal(init.headers.Authorization,"Bearer fixture-publisher");
  if(forcePubFailure)return json({},503);
  if(u.pathname.endsWith("/purchases/voidedpurchases")){
   assert.equal(u.searchParams.get("type"),"1");assert.equal(u.searchParams.get("includeQuantityBasedPartialRefund"),"true");
   return json(voidPages.get(u.searchParams.get("token")??"")??{voidedPurchases:[]});
  }
  const p=u.pathname.split("/").map(decodeURIComponent),last=p.at(-1);
  if(p.includes("products")){
   const token=last.replace(/:consume$/,""),v=purchases.get(token);if(!v)return json({},404);
   if(method==="POST"){if(consumeFailures-->0)return json({},503);v.consumptionState=1;return new Response(null,{status:204});}
   return json(v);
  }
  if(p.includes("subscriptionsv2")){const v=subs.get(last);return v?json(v):json({},404);}
  if(p.includes("subscriptions")&&method==="POST"){const token=last.replace(/:acknowledge$/,""),v=subs.get(token);if(!v)return json({},404);if(ackFailures-->0)return json({},503);v.acknowledgementState="ACKNOWLEDGEMENT_STATE_ACKNOWLEDGED";return new Response(null,{status:204});}
  throw Error("unexpected publisher request");
 };
 const adapter=()=>createLiveBillingAdapter({env,dbAccessToken:"fixture-db",databaseUrl:"https://fixture.firebaseio.com",fetchImpl,now:()=>now,publisherToken:async()=>"fixture-publisher"});
 const purchase=async(uid=A,patch={})=>({productId:GOLD,obfuscatedExternalAccountId:await liveAccountId(uid),purchaseState:0,quantity:1,consumptionState:0,orderId:order,...patch});
 const subscription=async(uid=A,patch={})=>({externalAccountIdentifiers:{obfuscatedExternalAccountId:await liveAccountId(uid)},subscriptionState:"SUBSCRIPTION_STATE_ACTIVE",acknowledgementState:"ACKNOWLEDGEMENT_STATE_PENDING",lineItems:[{productId:PREMIUM,offerDetails:{basePlanId:"monthly"},autoRenewingPlan:{autoRenewEnabled:true},expiryTime:new Date(now+30*86400000).toISOString(),latestSuccessfulOrderId:subOrder}],...patch});
 const verify=(token=tok,uid=A)=>verifyLiveMarketPurchase({uid,productId:GOLD,token,enabled:true},adapter(),now);
 const premium=(token=subTok,uid=A)=>verifyLivePremium({uid,token,enabled:true},adapter(),now);
 const balance=(uid=A)=>liveBalance(uid,adapter(),now);
 const reconcile=(opts={})=>reconcileLiveBilling(adapter(),{enabled:true,now,maxPages:1,maxClaims:2,maxVoidsPerPage:2,...opts});
 const event=(token=tok,id=order)=>({purchaseToken:token,orderId:id,voidedTimeMillis:String(now-10),purchaseTimeMillis:String(now-100),voidedQuantity:1});
 return {rows,purchases,subs,requests,voidPages,adapter,purchase,subscription,verify,premium,balance,reconcile,event,advance:n=>now+=n,now:()=>now,conflicts:()=>conflicts,forceConflict:()=>forcedConflict++,failConsume:n=>consumeFailures=n,failAck:n=>ackFailures=n,failPublisher:v=>forcePubFailure=v};
}
test("domain separation, production-only verification, global claims, duplicate and ETag race, encrypted vault",async()=>{
 const f=fixture();assert.notEqual(await liveAccountId(A),await accountId(A));
 f.purchases.set(tok,await f.purchase(A,{purchaseType:0}));assert.equal((await f.verify()).status,403);
 f.purchases.set(tok,await f.purchase(A));f.forceConflict();const [a,b]=await Promise.all([f.verify(),f.verify()]);assert.equal(a.status,200,JSON.stringify(a));assert.equal(b.status,200,JSON.stringify(b));assert.equal((await f.balance()).gold,1000);assert.ok(f.conflicts()>0);
 assert.equal((await f.verify(tok,B)).status,403);assert.equal((await f.balance(B)).gold,0);const hash=await digest(tok),raw=f.rows.get("arenaMarketV3LiveClaims/"+hash);
 assert.equal(raw.binding.uid,A);assert.ok(raw.vault.ct);assert.ok(!JSON.stringify(raw).includes(tok));assert.equal((await f.adapter().claimToken(hash,{uid:B,kind:"inapp",productId:GOLD,orderId:order},tok)),false);
 assert.equal(f.rows.get("arenaMarketV2LicenseTest/"+A).gold,77);assert.equal((await f.adapter().claimTokenForRequery(hash)).token,tok);
 raw.vault.ct=raw.vault.ct.slice(0,-3)+"xyz";await assert.rejects(f.adapter().claimTokenForRequery(hash),/vault_integrity/);
});
test("pending receipt persists encrypted claim, requery can fulfill; consume failure retries without another grant",async()=>{
 const f=fixture();f.purchases.set(tok,await f.purchase(A,{purchaseState:2,orderId:undefined}));assert.equal((await f.verify()).result.error,"purchase_pending");assert.equal((await f.balance()).gold,0);
 f.purchases.set(tok,await f.purchase(A));f.failConsume(1);const pending=await f.verify();assert.equal(pending.result.error,"consume_pending");assert.equal((await f.balance()).gold,1000);
 const r=await f.reconcile();assert.equal(r.status,200,JSON.stringify(r));assert.equal(f.purchases.get(tok).consumptionState,1);assert.equal((await f.balance()).gold,1000);const replay=await f.verify();assert.equal(replay.status,200);assert.equal(replay.result.duplicate,true);
});
test("publisher void before grant creates tombstone, after grant reverses once incl debt; no fabricated void endpoint",async()=>{
 const f=fixture();f.voidPages.set("",{voidedPurchases:[f.event()]});assert.equal((await f.reconcile()).status,200);f.purchases.set(tok,await f.purchase());assert.equal((await f.verify()).result.error,"purchase_canceled");assert.equal((await f.balance()).gold,0);
 const second="synthetic-purchase-token-0002",order2="GPA.3333-4444-5555-66666";f.purchases.set(second,await f.purchase(A,{orderId:order2}));assert.equal((await f.verify(second)).status,200);
 // Synthetic trusted wallet state representing a legitimate already-spent balance; no spending endpoint.
 await f.adapter().walletCAS(A,"",prior=>({next:{...prior,gold:100},value:true}));
 f.voidPages.set("",{voidedPurchases:[f.event(second,order2)]});let r=await f.reconcile();assert.equal(r.status,200,JSON.stringify(r));assert.equal((await f.balance()).gold,0);assert.equal((await f.balance()).goldDebt,900);
 r=await f.reconcile();assert.equal(r.status,200,JSON.stringify(r));assert.equal((await f.balance()).goldDebt,900);
 const third="synthetic-purchase-token-0003",order3="GPA.4444-5555-6666-77777";f.purchases.set(third,await f.purchase(A,{orderId:order3}));assert.equal((await f.verify(third)).status,200);assert.equal((await f.balance()).goldDebt,0);assert.equal((await f.balance()).gold,100);
 assert.equal(f.adapter().rtdnEnabled,false);
});
test("Premium live welcome once, ack retry, exact refund reversal, later renewals no new welcome, stale refresh",async()=>{
 const f=fixture();f.subs.set(subTok,await f.subscription(A,{testPurchase:{}}));assert.equal((await f.premium()).status,403);
 f.subs.set(subTok,await f.subscription());f.failAck(1);assert.equal((await f.premium()).result.error,"acknowledge_pending");assert.equal((await f.balance()).gold,650);
 assert.equal((await f.reconcile()).status,200);assert.equal(f.subs.get(subTok).acknowledgementState,"ACKNOWLEDGEMENT_STATE_ACKNOWLEDGED");assert.equal((await f.balance()).gold,650);
 f.voidPages.set("",{voidedPurchases:[f.event(subTok,subOrder)]});assert.equal((await f.reconcile()).status,200);assert.equal((await f.balance()).gold,0);assert.equal((await f.balance()).premium,false);
 f.subs.get(subTok).lineItems[0].latestSuccessfulOrderId=nextOrder;assert.equal((await f.premium()).status,200);assert.equal((await f.balance()).premium,true);assert.equal((await f.balance()).gold,0);
 f.advance(300001);assert.equal((await f.balance()).premium,false);assert.equal((await liveMarketBalance(A,f.adapter(),f.now())).premium,true);assert.equal((await f.balance()).gold,0);
 f.advance(300001);f.failPublisher(true);assert.equal((await liveMarketBalance(A,f.adapter(),f.now())).premium,false);
});
test("bounded void paging and health marker; failures block checkout readiness",async()=>{
 const f=fixture();assert.deepEqual(await f.adapter().billingHealth(),{publisherReady:false,dbReady:true,reconciliationFresh:false});
 f.voidPages.set("",{voidedPurchases:[f.event()],tokenPagination:{nextPageToken:"next-page"}});f.voidPages.set("next-page",{voidedPurchases:[]});
 const one=await f.reconcile();assert.equal(one.status,200);assert.equal(one.result.moreVoids,true);assert.equal((await f.adapter().billingHealth()).reconciliationFresh,false);
 const two=await f.reconcile();assert.equal(two.status,200);assert.equal(two.result.moreVoids,false);assert.equal((await f.adapter().billingHealth()).reconciliationFresh,true);
 f.advance(3600001);assert.equal((await f.adapter().billingHealth()).reconciliationFresh,false);
});

test("subscription refund races first welcome, durable wallet tombstone wins even before grant",async()=>{
 const f=fixture();f.subs.set(subTok,await f.subscription());const d=f.adapter(),original=d.walletCAS;let once=true;
 d.walletCAS=async(...args)=>{if(once){once=false;const side=f.adapter();f.voidPages.set("",{voidedPurchases:[f.event(subTok,subOrder)]});await side.listVerifiedVoids({start:f.now()-1000,end:f.now(),pageToken:null,maxResults:2});const refunded=await reverseLiveVoidedPurchase({token:subTok,orderId:subOrder,enabled:true},side,f.now());assert.equal(refunded.status,200);}return original(...args);};
 const r=await verifyLivePremium({uid:A,token:subTok,enabled:true},d,f.now());assert.equal(r.status,200,JSON.stringify(r));assert.equal(r.result.gold,0);assert.equal(r.result.premium,false);assert.equal((await f.balance()).welcome,false);
 assert.equal((await f.premium()).result.gold,0);
});
test("Google-canceled pending token cannot later receive a stale paid grant even before order existed",async()=>{
 const f=fixture();f.purchases.set(tok,await f.purchase(A,{purchaseState:2,orderId:undefined}));assert.equal((await f.verify()).result.error,"purchase_pending");
 f.purchases.set(tok,await f.purchase(A,{purchaseState:1,orderId:undefined}));assert.equal((await f.verify()).result.error,"purchase_canceled");
 f.purchases.set(tok,await f.purchase(A));assert.equal((await f.verify()).result.error,"purchase_canceled");assert.equal((await f.balance()).gold,0);
});
test("claim sweep failures persist across successful later pages until an entire successful sweep",async()=>{
 const f=fixture(),ts=["synthetic-pending-token-001","synthetic-pending-token-002","synthetic-pending-token-003"];
 for(const t of ts){f.purchases.set(t,await f.purchase(A,{purchaseState:2,orderId:undefined}));assert.equal((await f.verify(t)).result.error,"purchase_pending");}
 const ordered=(await Promise.all(ts.map(async t=>({t,h:await digest(t)})))).sort((a,b)=>a.h.localeCompare(b.h)),failed=ordered[0].t;const saved=f.purchases.get(failed);f.purchases.delete(failed);
 assert.equal((await f.reconcile({maxClaims:1})).status,503);assert.equal((await f.adapter().billingHealth()).reconciliationFresh,false);
 assert.equal((await f.reconcile({maxClaims:1})).status,200);assert.equal((await f.adapter().billingHealth()).reconciliationFresh,false);
 assert.equal((await f.reconcile({maxClaims:1})).status,200);assert.equal((await f.reconcile({maxClaims:1})).status,200);assert.equal((await f.adapter().billingHealth()).reconciliationFresh,false);
 f.purchases.set(failed,saved);
 for(let i=0;i<4;i++)assert.equal((await f.reconcile({maxClaims:1})).status,200);
 assert.equal((await f.adapter().billingHealth()).reconciliationFresh,true);
});
