import {test} from "node:test";
import assert from "node:assert/strict";
import {CATALOG,PREMIUM,ULTRA,CONTINUES,verifyMarketPurchase,exchangeContinues,verifyPremium,marketBalance} from "../arena-market-v2.mjs";
import {accountId} from "../arena-billing-server.mjs";
const uid="fatih_fixture",t="TEST_SUBSCRIPTION_TOKEN_123";
function setup(){
 let state=null,chain=Promise.resolve(),purchase,sub,consumed=0,acked=0;
 const d={
  async walletCAS(u,h,fn){assert.equal(u,uid);let value;const job=chain.then(()=>{let r=fn(structuredClone(state));if(r.next!==null)state=r.next;value=r.value;});chain=job.catch(()=>{});await job;return value;},
  async getPlayPurchase(){return purchase;},async consumePlayPurchase(){consumed++;},async getPlaySubscription(){return sub;},async acknowledgePlaySubscription(){acked++;},
 };
 return {d,get state(){return state;},set purchase(v){purchase=v;},set sub(v){sub=v;},get consumed(){return consumed;},get acked(){return acked;}};
}
const now=Date.now(),expiry=now+30*86400000;
async function sub(productId=PREMIUM.id,state="SUBSCRIPTION_STATE_ACTIVE",expires=expiry,extras={}){return {testPurchase:{},externalAccountIdentifiers:{obfuscatedExternalAccountId:await accountId(uid)},subscriptionState:state,acknowledgementState:"ACKNOWLEDGEMENT_STATE_PENDING",lineItems:[{productId,offerDetails:{basePlanId:"monthly"},expiryTime:new Date(expires).toISOString(),autoRenewingPlan:{},latestSuccessfulOrderId:"GPA.FIXTURE.123"}],...extras};}
async function receipt(productId,state=0,extras={}){return {purchaseType:0,productId,purchaseState:state,quantity:1,consumptionState:0,obfuscatedExternalAccountId:await accountId(uid),...extras};}
const request=(productId,token=t)=>({uid,productId,token,testOnly:true});
test("approved catalogue exact prices and contents",()=>{assert.deepEqual(Object.values(CATALOG).map(x=>[x.wallet,x.amount,x.priceKurus]),[["gold",1000,2999],["gold",3000,6999],["gold",7500,14999],["gold",20000,34999],["diamonds",20,2999],["diamonds",60,6999],["diamonds",150,14999],["diamonds",400,34999]]);assert.equal(PREMIUM.welcome,650);assert.equal(ULTRA.priceKurus,4999);assert.equal(ULTRA.welcome,0);assert.deepEqual(Object.values(CONTINUES),[{cost:200,rights:5},{cost:500,rights:15}]);});
test("each purchase credits isolated wallet, concurrent duplicate grants once",async()=>{const f=setup();f.purchase=await receipt("arena_gold_1000"); const r=await Promise.all([verifyMarketPurchase(request("arena_gold_1000"),f.d),verifyMarketPurchase(request("arena_gold_1000"),f.d)]);assert.equal(r[0].status,200);assert.equal(f.state.gold,1000);assert.equal(f.state.diamonds,0);f.purchase=await receipt("arena_diamonds_20");await verifyMarketPurchase(request("arena_diamonds_20","OTHER_FIXTURE_TOKEN_456"),f.d);assert.equal(f.state.diamonds,20);assert.equal(f.state.gold,1000);});
test("test mode and account binding reject live / mismatched receipts",async()=>{const f=setup();f.purchase=await receipt("arena_gold_1000",0,{purchaseType:1});assert.equal((await verifyMarketPurchase(request("arena_gold_1000"),f.d)).status,403);f.purchase=await receipt("arena_gold_1000",0,{obfuscatedExternalAccountId:"different"});assert.equal((await verifyMarketPurchase(request("arena_gold_1000"),f.d)).status,403);assert.equal(f.state,null);});
test("continue exchange grants correct rights, concurrent retry once, insufficient balance rejected",async()=>{const f=setup();f.purchase=await receipt("arena_gold_1000");await verifyMarketPurchase(request("arena_gold_1000"),f.d);let args={uid,actionId:"test_fixture_unique_action_123",item:"continue_5",testOnly:true};await Promise.all([exchangeContinues(args,f.d),exchangeContinues(args,f.d)]);assert.equal(f.state.gold,800);assert.equal(f.state.continues,5);await exchangeContinues({...args,actionId:"test_fixture_unique_action_456",item:"continue_15"},f.d);assert.equal(f.state.gold,300);assert.equal(f.state.continues,20);assert.equal((await exchangeContinues({...args,actionId:"test_fixture_unique_action_789",item:"continue_15"},f.d)).status,409);});
test("verified refund revokes remaining gold and creates debt without double reversal",async()=>{const f=setup();f.purchase=await receipt("arena_gold_1000");await verifyMarketPurchase(request("arena_gold_1000"),f.d);await exchangeContinues({uid,actionId:"test_fixture_unique_action_123",item:"continue_15",testOnly:true},f.d);f.purchase=await receipt("arena_gold_1000",1);await verifyMarketPurchase(request("arena_gold_1000"),f.d);await verifyMarketPurchase(request("arena_gold_1000"),f.d);assert.equal(f.state.gold,0);assert.equal(f.state.goldDebt,500);});
test("Premium welcome exactly once across renewals, cancellation and rejoin",async()=>{const f=setup();f.sub=await sub();let a=await verifyPremium(request(PREMIUM.id),f.d,now);assert.equal(a.status,200);assert.equal(a.result.gold,650);assert.equal(a.result.adFree,true);await verifyPremium(request(PREMIUM.id),f.d,now+1);f.sub=await sub(PREMIUM.id,"SUBSCRIPTION_STATE_CANCELED");a=await verifyPremium(request(PREMIUM.id),f.d,now+2);assert.equal(a.result.premium,true);f.sub=await sub(PREMIUM.id,"SUBSCRIPTION_STATE_EXPIRED",now-1);a=await verifyPremium(request(PREMIUM.id),f.d,now+3);assert.equal(a.result.adFree,false);f.sub=await sub();a=await verifyPremium(request(PREMIUM.id,"NEW_FIXTURE_TOKEN_456"),f.d,now+4);assert.equal(a.result.gold,650);assert.equal(a.result.adFree,true);});
test("Premium pending, paused, hold, expired cannot grant ad-free; grace has access but no first bonus",async()=>{for(const s of ["SUBSCRIPTION_STATE_PENDING","SUBSCRIPTION_STATE_PAUSED","SUBSCRIPTION_STATE_ON_HOLD","SUBSCRIPTION_STATE_EXPIRED","SUBSCRIPTION_STATE_IN_GRACE_PERIOD"]){const f=setup();f.sub=await sub(PREMIUM.id,s);const a=await verifyPremium(request(PREMIUM.id),f.d,now);assert.equal(a.result.adFree,s==="SUBSCRIPTION_STATE_IN_GRACE_PERIOD");assert.equal(a.result.gold,0);}});
test("Ultra no bonus and voice gated absent end-to-end validation",async()=>{const f=setup();f.sub=await sub(ULTRA.id);const a=await verifyPremium(request(ULTRA.id),f.d,now);assert.equal(a.status,200);assert.equal(a.result.ultra,true);assert.equal(a.result.adFree,true);assert.equal(a.result.voiceAvailable,false);assert.equal(a.result.gold,0);});
test("subscription account mismatch/live and unsupported plans fail closed",async()=>{const f=setup();f.sub=await sub(PREMIUM.id,"SUBSCRIPTION_STATE_ACTIVE",expiry,{testPurchase:undefined});assert.equal((await verifyPremium(request(PREMIUM.id),f.d,now)).status,403);f.sub=await sub(PREMIUM.id,"SUBSCRIPTION_STATE_ACTIVE",expiry,{externalAccountIdentifiers:{obfuscatedExternalAccountId:"wrong"}});assert.equal((await verifyPremium(request(PREMIUM.id),f.d,now)).status,403);assert.equal(f.state,null);});
test("ad-free cache expires in 5 min so offline state cannot persist indefinite paid benefits",async()=>{const f=setup();f.sub=await sub();await verifyPremium(request(PREMIUM.id),f.d,now);assert.equal((await marketBalance(uid,f.d,now+300001)).adFree,false);});
test("trusted gameplay continuation consumes one purchased test right exactly once and never from arbitrary client loss",async()=>{
 const {consumeContinueRight}=await import("../arena-market-v2.mjs");
 const f=setup();f.purchase=await receipt("arena_gold_1000");await verifyMarketPurchase(request("arena_gold_1000"),f.d);
 await exchangeContinues({uid,actionId:"test_fixture_unique_action_123",item:"continue_5",testOnly:true},f.d);
 let args={uid,runId:"test_quiz_run_identifier_123",lossId:"test_quiz_loss_identifier_456",testOnly:true};
 f.d.trustedLoss=async()=>null;
 assert.equal((await consumeContinueRight(args,f.d)).status,403);assert.equal(f.state.continues,5);
 f.d.trustedLoss=async(u,r,l)=>({uid:u,runId:r,lossId:l,canContinue:true});
 let pair=await Promise.all([consumeContinueRight(args,f.d),consumeContinueRight(args,f.d)]);
 assert.equal(f.state.continues,4);assert.ok(pair.every(x=>x.status===200));assert.equal(pair.filter(x=>x.result.duplicate).length,1);
 f.purchase=await receipt("arena_gold_1000",1);await verifyMarketPurchase(request("arena_gold_1000"),f.d);
 assert.equal((await consumeContinueRight({...args,lossId:"test_quiz_loss_identifier_789"},f.d)).status,409);
 assert.equal(f.state.continues,4);
});
test("future live receipt core rejects disabled/test wallet and license receipts; real receipt grants once before consume",async()=>{
 const {verifyLiveMarketPurchase}=await import("../arena-market-v2.mjs");
 const f=setup(), args={uid,productId:"arena_gold_1000",token:t,enabled:true}, claims=new Map();
 f.d.claimToken=async(h,x)=>{const prior=claims.get(h);if(prior)return prior.uid===x.uid&&prior.orderId===x.orderId&&prior.productId===x.productId;claims.set(h,x);return true;};
 assert.equal((await verifyLiveMarketPurchase(args,f.d)).status,503);
 f.d.mode="live";assert.equal((await verifyLiveMarketPurchase({...args,enabled:false},f.d)).status,503);
 const fixturePurchase=await receipt("arena_gold_1000",0,{orderId:"GPA.FIXTURE.LIVE"});f.purchase=fixturePurchase;
 assert.equal((await verifyLiveMarketPurchase(args,f.d)).status,403);assert.equal(f.state,null);
 const purchase={...fixturePurchase};delete purchase.purchaseType;f.purchase=purchase;
 const pair=await Promise.all([verifyLiveMarketPurchase(args,f.d),verifyLiveMarketPurchase(args,f.d)]);
 assert.ok(pair.every(x=>x.status===200&&x.result.testOnly===false));assert.equal(f.state.gold,1000);assert.equal(claims.size,1);
});
test("verified production void reverses once; fake event cannot grant/reverse; refund before grant tombstones",async()=>{
 const {verifyLiveMarketPurchase,reverseLiveVoidedPurchase}=await import("../arena-market-v2.mjs");
 const {digest}=await import("../arena-billing-server.mjs");
 const f=setup(),args={uid,productId:"arena_gold_1000",token:t,enabled:true},claims=new Map(),orderId="GPA.FIXTURE.LIVE";
 f.d.mode="live";f.d.claimToken=async(h,x)=>{claims.set(h,x);return true;};f.d.getClaim=async h=>claims.get(h);
 const v=await receipt("arena_gold_1000",0,{orderId});delete v.purchaseType;f.purchase=v;
 await verifyLiveMarketPurchase(args,f.d);assert.equal(f.state.gold,1000);
 f.d.verifiedVoidedPurchase=async()=>({purchaseToken:t,orderId:"WRONG"});
 assert.equal((await reverseLiveVoidedPurchase(args,f.d)).status,403);assert.equal(f.state.gold,1000);
 f.d.verifiedVoidedPurchase=async()=>({purchaseToken:t,orderId});
 assert.equal((await reverseLiveVoidedPurchase(args,f.d)).status,200);
 assert.equal((await reverseLiveVoidedPurchase(args,f.d)).status,200);assert.equal(f.state.gold,0);
 assert.equal((await verifyLiveMarketPurchase(args,f.d)).status,409);
 const t2="FIXTURE_OTHER_TOKEN_456";claims.set(await digest(t2),{uid,productId:"arena_gold_1000",kind:"inapp",orderId:"GPA.OTHER"});
 f.d.verifiedVoidedPurchase=async()=>({purchaseToken:t2,orderId:"GPA.OTHER"});
 await reverseLiveVoidedPurchase({...args,token:t2},f.d);assert.equal(f.state.goldDebt,0);
 f.purchase={...v,orderId:"GPA.OTHER"};assert.equal((await verifyLiveMarketPurchase({...args,token:t2},f.d)).status,409);
});
test("future live Premium denies test/Ultra, grants welcome once and expires ad-free via verified state",async()=>{
 const {verifyLivePremium}=await import("../arena-market-v2.mjs");
 const f=setup(),claims=new Map(),args={uid,token:t,enabled:true};
 f.d.mode="live";f.d.claimToken=async(h,x)=>{const prior=claims.get(h);if(prior)return prior.uid===x.uid&&prior.productId===x.productId;claims.set(h,x);return true;};f.d.getClaim=async h=>claims.get(h);
 f.sub=await sub();assert.equal((await verifyLivePremium(args,f.d,now)).status,403);
 const v=await sub();delete v.testPurchase;f.sub=v;
 assert.equal((await verifyLivePremium({...args,productId:ULTRA.id},f.d,now)).status,400);
 let a=await verifyLivePremium(args,f.d,now);assert.equal(a.status,200);assert.equal(a.result.testOnly,false);assert.equal(a.result.gold,650);
 await verifyLivePremium(args,f.d,now+1);assert.equal(f.state.gold,650);
 f.sub={...v,subscriptionState:"SUBSCRIPTION_STATE_EXPIRED"};await verifyLivePremium(args,f.d,now+2);
 assert.equal((await marketBalance(uid,f.d,now+2)).adFree,false);
 f.sub=v;await verifyLivePremium({...args,token:"NEW_LIVE_PREMIUM_TOKEN_456"},f.d,now+3);assert.equal(f.state.gold,650);
});

