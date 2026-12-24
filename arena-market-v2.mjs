// ARENA market catalog, verified Play licence-test ledger. NO production activation.
import {digest,accountId} from "./arena-billing-server.mjs";
const product=(wallet,amount,priceKurus)=>Object.freeze({wallet,amount,priceKurus});
export const CATALOG=Object.freeze({
 arena_gold_1000:product("gold",1000,2999),arena_gold_3000:product("gold",3000,6999),
 arena_gold_7500:product("gold",7500,14999),arena_gold_20000:product("gold",20000,34999),
 arena_diamonds_20:product("diamonds",20,2999),arena_diamonds_60:product("diamonds",60,6999),
 arena_diamonds_150:product("diamonds",150,14999),arena_diamonds_400:product("diamonds",400,34999)
});
export const PREMIUM=Object.freeze({id:"arena_premium_monthly",basePlan:"monthly",priceKurus:2999,welcome:650});
export const ULTRA=Object.freeze({id:"arena_ultra_monthly",basePlan:"monthly",priceKurus:4999,welcome:0,voiceVerified:false});
export const CONTINUES=Object.freeze({continue_5:{cost:200,rights:5},continue_15:{cost:500,rights:15}});
const result=(status,value)=>({status,result:value});
const owns=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const validToken=t=>typeof t==="string"&&t.length>=12&&t.length<=4096&&!/[\s\x00-\x1f]/.test(t);
const validUid=u=>typeof u==="string"&&u.length>0&&u.length<=128&&!/[.#$\[\]/]/.test(u);
const integer=n=>Number.isSafeInteger(n)&&n>=0;
const map=o=>o&&typeof o==="object"&&!Array.isArray(o);
const empty=()=>({version:2,gold:0,diamonds:0,continues:0,goldDebt:0,diamondsDebt:0,receipts:{},spends:{},subscriptions:{},welcome:false});
function ledger(prior){
 const x=prior===null?empty():prior;
 if(x.version!==2||!["gold","diamonds","continues","goldDebt","diamondsDebt"].every(k=>integer(x[k]))||
  !["receipts","spends","subscriptions"].every(k=>map(x[k]))||typeof x.welcome!=="boolean")throw Error("invalid_ledger");
 return x;
}
function grant(x,wallet,amount){
 const debtKey=wallet+"Debt", rePay=Math.min(x[debtKey],amount);
 const sum=x[wallet]+amount-rePay;
 if(!integer(sum))throw Error("overflow");
 return {...x,[wallet]:sum,[debtKey]:x[debtKey]-rePay};
}
function reverse(x,wallet,amount){
 const debtKey=wallet+"Debt", debt=x[debtKey]+Math.max(0,amount-x[wallet]);
 if(!integer(debt))throw Error("overflow");
 return {...x,[wallet]:Math.max(0,x[wallet]-amount),[debtKey]:debt};
}
function status(x,now){
 const until=(tier)=>Math.max(0,...Object.values(x.subscriptions).map(v=>v.product===tier&&v.entitled===true&&!v.replaced&&integer(v.expiry)&&integer(v.verifiedAt)?Math.min(v.expiry,v.verifiedAt+300000):0));
 const premiumUntil=until(PREMIUM.id),ultraUntil=until(ULTRA.id);
 return {gold:x.gold,diamonds:x.diamonds,continues:x.continues,goldDebt:x.goldDebt,diamondsDebt:x.diamondsDebt,premium:premiumUntil>now,premiumUntil,ultra:ultraUntil>now,ultraUntil,adFree:Math.max(premiumUntil,ultraUntil)>now,voiceAvailable:false,welcome:x.welcome};
}
// A real purchase is NEVER accepted by this candidate; only Play-verified testPurchase.
export async function verifyMarketPurchase({uid,productId,token,testOnly},d){
 if(testOnly!==true||!validUid(uid)||!validToken(token)||!owns(CATALOG,productId))return result(400,{error:"invalid_test_receipt"});
 const p=CATALOG[productId], hash=await digest(token), account=await accountId(uid);
 let v;try{v=await d.getPlayPurchase(productId,token);}catch{return result(502,{error:"play_verification_failed"});}
 if(!v||v.purchaseType!==0||v.obfuscatedExternalAccountId!==account||(v.productId&&v.productId!==productId))return result(403,{error:"receipt_account_or_mode"});
 let b;
 try{b=await d.walletCAS(uid,hash,prior=>{
  let x=ledger(prior),old=x.receipts[hash];
  if(old&&(old.product!==productId||old.wallet!==p.wallet||old.amount!==p.amount))throw Error("receipt_conflict");
  if(v.purchaseState===1){
   if(!old||old.refunded)return {next:null,value:{...status(x,Date.now()),revoked:true}};
   x=reverse(x,p.wallet,p.amount);return {next:{...x,receipts:{...x.receipts,[hash]:{...old,refunded:true}}},value:{...status(x,Date.now()),revoked:true}};
  }
  if(v.purchaseState!==0||Number(v.quantity??1)!==1||![0,1].includes(v.consumptionState)||old?.refunded)return {next:null,value:{error:"purchase_unavailable"}};
  if(old)return {next:null,value:{...status(x,Date.now()),duplicate:true}};
  if(v.consumptionState!==0)throw Error("already_consumed_without_ledger");
  x=grant(x,p.wallet,p.amount);
  return {next:{...x,receipts:{...x.receipts,[hash]:{product:productId,wallet:p.wallet,amount:p.amount,refunded:false}}},value:{...status(x,Date.now()),duplicate:false}};
 });}catch{return result(503,{error:"wallet_not_committed"});}
 if(b.revoked)return result(409,{error:"purchase_canceled",...b});
 if(b.error)return result(409,b);
 if(v.consumptionState===0)try{await d.consumePlayPurchase(productId,token);}catch{return result(503,{error:"consume_pending"});}
 return result(200,{ok:true,testOnly:true,...b});
}
export async function exchangeContinues({uid,actionId,item,testOnly},d){
 if(testOnly!==true||!validUid(uid)||typeof actionId!=="string"||!/^[a-zA-Z0-9_-]{22,96}$/.test(actionId)||!owns(CONTINUES,item))return result(400,{error:"invalid_test_exchange"});
 const p=CONTINUES[item],hash=await digest("exchange:"+actionId);
 try{
  const v=await d.walletCAS(uid,hash,prior=>{
   const x=ledger(prior),old=x.spends[hash];
   if(old){if(old.item!==item)throw Error("action_conflict");return {next:null,value:{...status(x,Date.now()),duplicate:true}};}
   if(x.goldDebt||x.gold<p.cost)return {next:null,value:{error:"insufficient_test_gold"}};
   if(!integer(x.continues+p.rights))throw Error("overflow");
   const next={...x,gold:x.gold-p.cost,continues:x.continues+p.rights,spends:{...x.spends,[hash]:{item,cost:p.cost,rights:p.rights}}};
   return {next,value:{...status(next,Date.now()),duplicate:false}};
  });
  return result(v.error?409:200,{testOnly:true,...v});
 }catch{return result(503,{error:"exchange_not_committed"});}
}
const entitledStates=new Set(["SUBSCRIPTION_STATE_ACTIVE","SUBSCRIPTION_STATE_IN_GRACE_PERIOD","SUBSCRIPTION_STATE_CANCELED"]);
const acceptedStates=new Set([...entitledStates,"SUBSCRIPTION_STATE_PENDING","SUBSCRIPTION_STATE_PAUSED","SUBSCRIPTION_STATE_ON_HOLD","SUBSCRIPTION_STATE_EXPIRED","SUBSCRIPTION_STATE_PENDING_PURCHASE_CANCELED"]);
export async function verifyPremium({uid,token,testOnly,productId=PREMIUM.id},d,now=Date.now()){
 const tier=productId===PREMIUM.id?PREMIUM:productId===ULTRA.id?ULTRA:null;
 if(!tier||testOnly!==true||!validUid(uid)||!validToken(token)||!integer(now))return result(400,{error:"invalid_test_subscription"});
 const hash=await digest(token),account=await accountId(uid);
 let v;try{v=await d.getPlaySubscription(token);}catch{return result(502,{error:"play_subscription_failed"});}
 if(!v||!map(v.testPurchase)||v.externalAccountIdentifiers?.obfuscatedExternalAccountId!==account||
  !acceptedStates.has(v.subscriptionState)||!Array.isArray(v.lineItems)||v.lineItems.length!==1||
  v.lineItems[0].productId!==tier.id||v.lineItems[0].offerDetails?.basePlanId!==tier.basePlan||
  !v.lineItems[0].autoRenewingPlan||v.lineItems[0].offerDetails?.offerId||
  !["ACKNOWLEDGEMENT_STATE_PENDING","ACKNOWLEDGEMENT_STATE_ACKNOWLEDGED"].includes(v.acknowledgementState))
  return result(403,{error:"subscription_account_or_product_or_mode"});
 const expiry=Date.parse(v.lineItems[0].expiryTime||"");
 const entitled=entitledStates.has(v.subscriptionState)&&Number.isSafeInteger(expiry)&&expiry>now;
 const paidFirst=tier.id===PREMIUM.id&&v.subscriptionState==="SUBSCRIPTION_STATE_ACTIVE"&&entitled&&typeof v.lineItems[0].latestSuccessfulOrderId==="string"&&v.lineItems[0].latestSuccessfulOrderId.length>0;
 const linked=validToken(v.linkedPurchaseToken)?await digest(v.linkedPurchaseToken):null;
 let b;
 try{b=await d.walletCAS(uid,hash,prior=>{
  let x=ledger(prior),old=x.subscriptions[hash];
  if(old&&old.product!==tier.id)throw Error("subscription_conflict");
  if(old&&(old.verifiedAt>now||old.replaced))return {next:null,value:status(x,now)};
  const subs={...x.subscriptions,[hash]:{product:tier.id,verifiedAt:now,expiry:integer(expiry)?expiry:0,entitled,state:v.subscriptionState,replaced:false}};
  if(linked&&linked!==hash&&owns(subs,linked)&&entitled)subs[linked]={...subs[linked],entitled:false,replaced:true};
  x={...x,subscriptions:subs};
  if(paidFirst&&!x.welcome){x=grant(x,"gold",PREMIUM.welcome);x={...x,welcome:true};}
  return {next:x,value:status(x,now)};
 });}catch{return result(503,{error:"subscription_ledger_failed"});}
 if(entitled&&v.acknowledgementState==="ACKNOWLEDGEMENT_STATE_PENDING")try{await d.acknowledgePlaySubscription(tier.id,token);}catch{return result(503,{error:"acknowledge_pending"});}
 return result(200,{ok:true,testOnly:true,...b});
}
export async function marketBalance(uid,d,now=Date.now()){
 return d.walletCAS(uid,"",prior=>({next:null,value:status(ledger(prior),now)}));
}

// Trusted gameplay adapter only. This is not exposed to any client route until
// server-owned quiz/loss authorization is integrated. Each verified loss has
// an immutable unique identifier; duplicate confirmations cannot double debit.
export async function consumeContinueRight({uid,runId,lossId,testOnly},d,now=Date.now()){
 const ident=x=>typeof x==="string"&&/^[A-Za-z0-9_-]{22,96}$/.test(x);
 if(testOnly!==true||!validUid(uid)||!ident(runId)||!ident(lossId)||!integer(now))return result(400,{error:"invalid_continue"});
 const hash=await digest("continue:"+runId+":"+lossId);
 let grant;try{grant=await d.trustedLoss(uid,runId,lossId);}catch{return result(503,{error:"game_state_unavailable"});}
 if(!grant||grant.uid!==uid||grant.runId!==runId||grant.lossId!==lossId||grant.canContinue!==true)return result(403,{error:"continue_not_authorized"});
 try{
  const v=await d.walletCAS(uid,hash,prior=>{
   const x=ledger(prior),previous=x.spends[hash];
   if(previous){
    if(previous.item!=="use_continue"||previous.runId!==runId||previous.lossId!==lossId)throw Error("continue_conflict");
    return {next:null,value:{...status(x,now),duplicate:true}};
   }
   if(x.goldDebt||x.diamondsDebt||x.continues<1)return {next:null,value:{error:"continue_unavailable"}};
   const next={...x,continues:x.continues-1,spends:{...x.spends,[hash]:{item:"use_continue",runId,lossId,at:now}}};
   return {next,value:{...status(next,now),duplicate:false}};
  });
  return result(v.error?409:200,{testOnly:true,...v});
 }catch{return result(503,{error:"continue_not_committed"});}
}

// Future production receipt core; NOT connected to any route or client build.
// Requires a separate live adapter, global token ownership index, and verified
// Voided Purchases/RTDN transport. It must never run against the license wallet.
const liveReady=(d,enabled)=>enabled===true&&d?.mode==="live"&&typeof d.claimToken==="function"&&typeof d.walletCAS==="function";
export async function verifyLiveMarketPurchase({uid,productId,token,enabled=false},d){
 if(!liveReady(d,enabled))return result(503,{error:"live_billing_disabled"});
 if(!validUid(uid)||!validToken(token)||!owns(CATALOG,productId))return result(400,{error:"invalid_receipt"});
 const p=CATALOG[productId],hash=await digest(token),account=await accountId(uid);
 let v;try{v=await d.getPlayPurchase(productId,token);}catch{return result(502,{error:"play_verification_failed"});}
 // Google documents purchaseType as present only for nonstandard flow
 // (test, promo, rewarded). Never migrate license purchases into live.
 if(!v||Object.hasOwn(v,"purchaseType")||v.obfuscatedExternalAccountId!==account||(v.productId&&v.productId!==productId)||typeof v.orderId!=="string"||!v.orderId.startsWith("GPA.")||v.orderId.length>128)return result(403,{error:"receipt_account_or_mode"});
 if(v.purchaseState!==0||Number(v.quantity??1)!==1||![0,1].includes(v.consumptionState))return result(409,{error:"purchase_not_available"});
 try{
  if(!await d.claimToken(hash,{uid,productId,kind:"inapp",orderId:v.orderId}))return result(403,{error:"receipt_owned_elsewhere"});
  const b=await d.walletCAS(uid,hash,prior=>{
   let x=ledger(prior),old=x.receipts[hash];
   if(old&&(old.product!==productId||old.wallet!==p.wallet||old.amount!==p.amount||old.orderId!==v.orderId))throw Error("receipt_conflict");
   if(old?.refunded)return {next:null,value:{error:"receipt_revoked"}};
   if(old)return {next:null,value:{...status(x,Date.now()),duplicate:true}};
   if(v.consumptionState!==0)throw Error("consumed_without_durable_ledger");
   x=grant(x,p.wallet,p.amount);
   return {next:{...x,receipts:{...x.receipts,[hash]:{product:productId,wallet:p.wallet,amount:p.amount,orderId:v.orderId,refunded:false}}},value:{...status(x,Date.now()),duplicate:false}};
  });
  if(b.error)return result(409,b);
  if(v.consumptionState===0)try{await d.consumePlayPurchase(productId,token);}catch{return result(503,{error:"consume_pending"});}
  return result(200,{ok:true,testOnly:false,...b});
 }catch{return result(503,{error:"live_wallet_not_committed"});}
}
// Trusted internal event only. The adapter must authenticate RTDN, reconcile
// with the Google Publisher Voided Purchases API and return authoritative
// token/order evidence; this function is never a public refund endpoint.
export async function reverseLiveVoidedPurchase({token,enabled=false},d){
 if(!liveReady(d,enabled)||typeof d.getClaim!=="function"||typeof d.verifiedVoidedPurchase!=="function")return result(503,{error:"live_billing_disabled"});
 if(!validToken(token))return result(400,{error:"invalid_void"});
 const hash=await digest(token);
 try{
  const v=await d.verifiedVoidedPurchase(token), claim=await d.getClaim(hash);
  if(!v||v.purchaseToken!==token||!claim||claim.kind!=="inapp"||claim.orderId!==v.orderId||!validUid(claim.uid)||!owns(CATALOG,claim.productId)||Number(v.voidedQuantity??1)!==1)return result(403,{error:"verified_void_required"});
  const p=CATALOG[claim.productId],b=await d.walletCAS(claim.uid,hash,prior=>{
   let x=ledger(prior),old=x.receipts[hash];
   if(old&&(old.product!==claim.productId||old.wallet!==p.wallet||old.amount!==p.amount||old.orderId!==claim.orderId))throw Error("receipt_conflict");
   if(old?.refunded)return {next:null,value:{...status(x,Date.now()),duplicate:true}};
   // Handle refund before grant safely: write a tombstone without debiting
   // another receipt's balance; verifier will refuse a later stale grant.
   if(old)x=reverse(x,p.wallet,p.amount);
   return {next:{...x,receipts:{...x.receipts,[hash]:{product:claim.productId,wallet:p.wallet,amount:p.amount,orderId:claim.orderId,refunded:true}}},value:{...status(x,Date.now()),duplicate:false}};
  });
  return result(200,{ok:true,testOnly:false,...b});
 }catch{return result(503,{error:"live_refund_pending"});}
}

// Future real Premium verifier; no route, no real checkout and no Ultra.
// Subscription state must be refreshed by authenticated RTDN + Publisher query
// (and a reconciliation schedule); it is never inferred from client UI.
export async function verifyLivePremium({uid,token,productId=PREMIUM.id,enabled=false},d,now=Date.now()){
 if(!liveReady(d,enabled)||typeof d.getClaim!=="function")return result(503,{error:"live_billing_disabled"});
 if(productId!==PREMIUM.id||!validUid(uid)||!validToken(token)||!integer(now))return result(400,{error:"invalid_live_subscription"});
 const hash=await digest(token),account=await accountId(uid);
 let v;try{v=await d.getPlaySubscription(token);}catch{return result(502,{error:"play_subscription_failed"});}
 if(!v||Object.hasOwn(v,"testPurchase")||v.externalAccountIdentifiers?.obfuscatedExternalAccountId!==account||!acceptedStates.has(v.subscriptionState)||
  !Array.isArray(v.lineItems)||v.lineItems.length!==1||v.lineItems[0].productId!==PREMIUM.id||
  v.lineItems[0].offerDetails?.basePlanId!==PREMIUM.basePlan||!v.lineItems[0].autoRenewingPlan||v.lineItems[0].offerDetails?.offerId||
  !["ACKNOWLEDGEMENT_STATE_PENDING","ACKNOWLEDGEMENT_STATE_ACKNOWLEDGED"].includes(v.acknowledgementState))
  return result(403,{error:"subscription_account_or_product_or_mode"});
 const item=v.lineItems[0],expiry=Date.parse(item.expiryTime||"");
 const entitled=entitledStates.has(v.subscriptionState)&&Number.isSafeInteger(expiry)&&expiry>now;
 const order=item.latestSuccessfulOrderId;
 const paidFirst=v.subscriptionState==="SUBSCRIPTION_STATE_ACTIVE"&&entitled&&typeof order==="string"&&order.startsWith("GPA.")&&order.length<=128;
 try{
  if(!await d.claimToken(hash,{uid,productId:PREMIUM.id,kind:"subs"}))return result(403,{error:"subscription_owned_elsewhere"});
  const linked=validToken(v.linkedPurchaseToken)?await digest(v.linkedPurchaseToken):null;
  if(linked&&linked!==hash){const other=await d.getClaim(linked);if(other&&(other.uid!==uid||other.productId!==PREMIUM.id||other.kind!=="subs"))return result(403,{error:"linked_subscription_owned_elsewhere"});}
  const b=await d.walletCAS(uid,hash,prior=>{
   let x=ledger(prior),old=x.subscriptions[hash];
   if(old&&old.product!==PREMIUM.id)throw Error("subscription_conflict");
   if(old&&(old.verifiedAt>now||old.replaced))return {next:null,value:status(x,now)};
   const subs={...x.subscriptions,[hash]:{product:PREMIUM.id,verifiedAt:now,expiry:integer(expiry)?expiry:0,entitled,state:v.subscriptionState,replaced:false}};
   if(linked&&linked!==hash&&owns(subs,linked)&&entitled)subs[linked]={...subs[linked],entitled:false,replaced:true};
   x={...x,subscriptions:subs};
   if(paidFirst&&!x.welcome){x=grant(x,"gold",PREMIUM.welcome);x={...x,welcome:true,welcomeOrigin:{tokenHash:hash,orderId:order,refunded:false}};}
   return {next:x,value:status(x,now)};
  });
  if(entitled&&v.acknowledgementState==="ACKNOWLEDGEMENT_STATE_PENDING")try{await d.acknowledgePlaySubscription(PREMIUM.id,token);}catch{return result(503,{error:"acknowledge_pending"});}
  return result(200,{ok:true,testOnly:false,...b});
 }catch{return result(503,{error:"live_subscription_ledger_failed"});}
}
