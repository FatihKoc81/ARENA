// Isolated live-only ARENA market candidate. License-test v2 code remains untouched.
import {digest} from "./arena-billing-server.mjs";
import {CATALOG,PREMIUM} from "./arena-market-v2.mjs";
export {CATALOG,PREMIUM};
export const liveAccountId=uid=>digest("arena-play-billing-live-v1:"+uid);
const result=(status,value)=>({status,result:value}),owns=(o,k)=>Object.prototype.hasOwnProperty.call(o,k),obj=o=>o&&typeof o==="object"&&!Array.isArray(o);
const validUid=u=>typeof u==="string"&&u.length>0&&u.length<=128&&!/[.#$\[\]/\x00-\x1f\x7f]/.test(u),validToken=t=>typeof t==="string"&&t.length>=12&&t.length<=4096&&!/[\s\x00-\x1f]/.test(t);
const orderOk=o=>typeof o==="string"&&/^GPA\.[A-Za-z0-9.\-]{1,123}$/.test(o),integer=n=>Number.isSafeInteger(n)&&n>=0;
const empty=()=>({version:3,gold:0,diamonds:0,continues:0,goldDebt:0,diamondsDebt:0,receipts:{},spends:{},subscriptions:{},subscriptionVoids:{},welcome:false});
function ledger(prior){
 const x=prior===null?empty():{...prior,receipts:prior.receipts??{},spends:prior.spends??{},subscriptions:prior.subscriptions??{},subscriptionVoids:prior.subscriptionVoids??{}};
 if(x.version!==3||!["gold","diamonds","continues","goldDebt","diamondsDebt"].every(k=>integer(x[k]))||!["receipts","spends","subscriptions","subscriptionVoids"].every(k=>obj(x[k]))||typeof x.welcome!=="boolean")throw Error("invalid_live_wallet");return x;
}
function grant(x,wallet,amount){const debtKey=wallet+"Debt",repay=Math.min(x[debtKey],amount),sum=x[wallet]+amount-repay;if(!integer(sum))throw Error("overflow");return {...x,[wallet]:sum,[debtKey]:x[debtKey]-repay};}
function reverse(x,wallet,amount){const debtKey=wallet+"Debt",debt=x[debtKey]+Math.max(0,amount-x[wallet]);if(!integer(debt))throw Error("overflow");return {...x,[wallet]:Math.max(0,x[wallet]-amount),[debtKey]:debt};}
function status(x,now){const until=Math.max(0,...Object.values(x.subscriptions).map(v=>v.product===PREMIUM.id&&v.entitled===true&&!v.replaced&&integer(v.expiry)&&integer(v.verifiedAt)?Math.min(v.expiry,v.verifiedAt+300000):0));return {gold:x.gold,diamonds:x.diamonds,continues:x.continues,goldDebt:x.goldDebt,diamondsDebt:x.diamondsDebt,premium:until>now,premiumUntil:until,ultra:false,ultraUntil:0,adFree:until>now,voiceAvailable:false,welcome:x.welcome};}
const ready=(d,enabled)=>enabled===true&&d?.mode==="live"&&typeof d.claimToken==="function"&&typeof d.walletCAS==="function"&&typeof d.getClaim==="function";
const voided=(claim,order)=>orderOk(order)&&Object.values(claim?.voids??{}).some(x=>x.orderId===order&&x.quantity===1);
const matching=(c,uid,product,kind)=>c&&c.uid===uid&&c.productId===product&&c.kind===kind;
function verifiedPurchase(v,productId,account){
 return v&&!owns(v,"purchaseType")&&v.obfuscatedExternalAccountId===account&&(!v.productId||v.productId===productId)&&Number(v.quantity??1)===1&&[0,1,2].includes(v.purchaseState);
}
async function reverseInapp(d,claim,hash,order,now){
 const p=CATALOG[claim.productId];return d.walletCAS(claim.uid,hash,prior=>{
  let x=ledger(prior),old=x.receipts[hash];
  if(old&&(old.product!==claim.productId||old.wallet!==p.wallet||old.amount!==p.amount||old.orderId!==order))throw Error("receipt_conflict");
  if(old?.refunded)return {next:null,value:{...status(x,now),duplicate:true}};
  if(old)x=reverse(x,p.wallet,p.amount);
  return {next:{...x,receipts:{...x.receipts,[hash]:{product:claim.productId,wallet:p.wallet,amount:p.amount,orderId:order,refunded:true}}},value:{...status(x,now),duplicate:false}};
 });
}
// Fulfillment remains available when checkout is killed; caller's enabled flag denotes fulfillment only.
export async function verifyLiveMarketPurchase({uid,productId,token,enabled=false},d,now=Date.now()){
 if(!ready(d,enabled))return result(503,{error:"live_billing_disabled"});
 if(!validUid(uid)||!validToken(token)||!owns(CATALOG,productId)||!integer(now))return result(400,{error:"invalid_receipt"});
 const p=CATALOG[productId],hash=await digest(token),account=await liveAccountId(uid);
 let v;try{v=await d.getPlayPurchase(productId,token);}catch{return result(502,{error:"play_verification_failed"});}
 if(!verifiedPurchase(v,productId,account))return result(403,{error:"receipt_account_or_mode"});
 let order=orderOk(v.orderId)?v.orderId:null;
 if(v.purchaseState===0&&(!order||![0,1].includes(v.consumptionState)))return result(409,{error:"purchase_not_available"});
 try{
  if(!await d.claimToken(hash,{uid,productId,kind:"inapp",orderId:order},token))return result(403,{error:"receipt_owned_elsewhere"});
  let claim=await d.getClaim(hash);if(!matching(claim,uid,productId,"inapp"))throw Error("claim_missing");
  order=claim.orderId??order;
  if(v.purchaseState===2&&!claim.canceled&&!voided(claim,order))return result(409,{error:"purchase_pending"});
  if(v.purchaseState===1||claim.canceled||voided(claim,order)){
   if(v.purchaseState===1&&typeof d.markCanceled==="function"){claim=await d.markCanceled(hash);order=claim.orderId??order;}
   if(order)await reverseInapp(d,claim,hash,order,now);
   await d.markSettled(hash,true);return result(409,{error:"purchase_canceled"});
  }
  if(!order)return result(409,{error:"purchase_not_available"});
  const b=await d.walletCAS(uid,hash,prior=>{
   let x=ledger(prior),old=x.receipts[hash];if(old&&(old.product!==productId||old.wallet!==p.wallet||old.amount!==p.amount||old.orderId!==order))throw Error("receipt_conflict");
   if(old?.refunded)return {next:null,value:{error:"receipt_revoked"}};
   if(old)return {next:null,value:{...status(x,now),duplicate:true}};
   if(v.consumptionState!==0)throw Error("consumed_without_durable_ledger");x=grant(x,p.wallet,p.amount);
   return {next:{...x,receipts:{...x.receipts,[hash]:{product:productId,wallet:p.wallet,amount:p.amount,orderId:order,refunded:false}}},value:{...status(x,now),duplicate:false}};
  });
  if(b.error)return result(409,b);
  // Retry-safe: requery before consume when pending. Do not consume canceled or mismatched receipt.
  if(v.consumptionState===0){
   let fresh;try{fresh=await d.getPlayPurchase(productId,token);}catch{return result(503,{error:"consume_pending"});}
   if(!verifiedPurchase(fresh,productId,account)||fresh.orderId!==order)return result(503,{error:"consume_pending"});
   claim=await d.getClaim(hash);
   if(fresh.purchaseState===1||claim.canceled||voided(claim,order)){if(fresh.purchaseState===1&&typeof d.markCanceled==="function")claim=await d.markCanceled(hash);await reverseInapp(d,claim,hash,order,now);await d.markSettled(hash,true);return result(409,{error:"purchase_canceled"});}
   if(fresh.purchaseState!==0||![0,1].includes(fresh.consumptionState))return result(503,{error:"consume_pending"});
   if(fresh.consumptionState===0)try{await d.consumePlayPurchase(productId,token);}catch{
    // A concurrent/retried consume may already have succeeded. Authoritative requery only.
    try{const q=await d.getPlayPurchase(productId,token);if(!verifiedPurchase(q,productId,account)||q.orderId!==order||q.purchaseState!==0||q.consumptionState!==1)return result(503,{error:"consume_pending"});}catch{return result(503,{error:"consume_pending"});}
   }
  }
  await d.markSettled(hash,true);return result(200,{ok:true,testOnly:false,...b});
 }catch{return result(503,{error:"live_wallet_not_committed"});}
}
const entitledStates=new Set(["SUBSCRIPTION_STATE_ACTIVE","SUBSCRIPTION_STATE_IN_GRACE_PERIOD","SUBSCRIPTION_STATE_CANCELED"]);
const acceptedStates=new Set([...entitledStates,"SUBSCRIPTION_STATE_PENDING","SUBSCRIPTION_STATE_PAUSED","SUBSCRIPTION_STATE_ON_HOLD","SUBSCRIPTION_STATE_EXPIRED","SUBSCRIPTION_STATE_PENDING_PURCHASE_CANCELED"]);
function validSub(v,account){return v&&!owns(v,"testPurchase")&&v.externalAccountIdentifiers?.obfuscatedExternalAccountId===account&&acceptedStates.has(v.subscriptionState)&&Array.isArray(v.lineItems)&&v.lineItems.length===1&&v.lineItems[0].productId===PREMIUM.id&&v.lineItems[0].offerDetails?.basePlanId===PREMIUM.basePlan&&v.lineItems[0].autoRenewingPlan&&!v.lineItems[0].offerDetails?.offerId&&["ACKNOWLEDGEMENT_STATE_PENDING","ACKNOWLEDGEMENT_STATE_ACKNOWLEDGED"].includes(v.acknowledgementState);}
export async function verifyLivePremium({uid,token,productId=PREMIUM.id,enabled=false},d,now=Date.now()){
 if(!ready(d,enabled))return result(503,{error:"live_billing_disabled"});
 if(productId!==PREMIUM.id||!validUid(uid)||!validToken(token)||!integer(now))return result(400,{error:"invalid_live_subscription"});
 const hash=await digest(token),account=await liveAccountId(uid);let v;try{v=await d.getPlaySubscription(token);}catch{return result(502,{error:"play_subscription_failed"});}
 if(!validSub(v,account))return result(403,{error:"subscription_account_or_product_or_mode"});
 const item=v.lineItems[0],expiry=Date.parse(item.expiryTime||""),order=orderOk(item.latestSuccessfulOrderId)?item.latestSuccessfulOrderId:null;
 try{
  const linked=validToken(v.linkedPurchaseToken)?await digest(v.linkedPurchaseToken):null;if(linked&&linked!==hash){const other=await d.getClaim(linked);if(other&&!matching(other,uid,PREMIUM.id,"subs"))return result(403,{error:"linked_subscription_owned_elsewhere"});}
  if(!await d.claimToken(hash,{uid,productId:PREMIUM.id,kind:"subs",orderId:null},token))return result(403,{error:"subscription_owned_elsewhere"});
  const claim=await d.getClaim(hash);if(!matching(claim,uid,PREMIUM.id,"subs"))throw Error("claim_missing");
  const entitled=entitledStates.has(v.subscriptionState)&&Number.isSafeInteger(expiry)&&expiry>now&&!voided(claim,order);
  const paidFirst=v.subscriptionState==="SUBSCRIPTION_STATE_ACTIVE"&&entitled&&order!==null,voidKey=order?await digest(hash+":"+order):null;
  const b=await d.walletCAS(uid,hash,prior=>{
   let x=ledger(prior),old=x.subscriptions[hash];if(old&&old.product!==PREMIUM.id)throw Error("subscription_conflict");
   if(old&&(old.verifiedAt>now||old.replaced))return {next:null,value:{...status(x,now),entitledCurrent:false}};
   const entitledCurrent=entitled&&!(voidKey&&owns(x.subscriptionVoids,voidKey));
   const subs={...x.subscriptions,[hash]:{product:PREMIUM.id,verifiedAt:now,expiry:integer(expiry)?expiry:0,entitled:entitledCurrent,state:v.subscriptionState,replaced:false,orderId:order}};
   if(linked&&linked!==hash&&owns(subs,linked)&&entitledCurrent)subs[linked]={...subs[linked],entitled:false,replaced:true};
   x={...x,subscriptions:subs};
   if(paidFirst&&entitledCurrent&&!x.welcome){x=grant(x,"gold",PREMIUM.welcome);x={...x,welcome:true,welcomeOrigin:{tokenHash:hash,orderId:order,refunded:false}};}
   return {next:x,value:{...status(x,now),entitledCurrent}};
  });
  if(b.entitledCurrent&&v.acknowledgementState==="ACKNOWLEDGEMENT_STATE_PENDING"){
   try{await d.acknowledgePlaySubscription(PREMIUM.id,token);}catch{try{const q=await d.getPlaySubscription(token);if(!validSub(q,account)||q.acknowledgementState!=="ACKNOWLEDGEMENT_STATE_ACKNOWLEDGED")return result(503,{error:"acknowledge_pending"});}catch{return result(503,{error:"acknowledge_pending"});}}
  }
  await d.markSettled(hash,v.acknowledgementState==="ACKNOWLEDGEMENT_STATE_ACKNOWLEDGED"||b.entitledCurrent);
  const {entitledCurrent,...publicState}=b;return result(200,{ok:true,testOnly:false,...publicState});
 }catch{return result(503,{error:"live_subscription_ledger_failed"});}
}
// Internal only: the void marker must have been recorded from authenticated Google Publisher list response.
export async function reverseLiveVoidedPurchase({token,orderId,enabled=false},d,now=Date.now()){
 if(!ready(d,enabled)||typeof d.verifiedVoidedPurchase!=="function")return result(503,{error:"live_billing_disabled"});
 if(!validToken(token)||!orderOk(orderId))return result(400,{error:"invalid_void"});
 const hash=await digest(token);
 try{
  const v=await d.verifiedVoidedPurchase(token,orderId),claim=await d.getClaim(hash);
  if(!v||v.purchaseToken!==token||v.orderId!==orderId||Number(v.voidedQuantity??1)!==1)return result(403,{error:"verified_void_required"});
  if(!claim)return result(200,{ok:true,testOnly:false,unclaimed:true}); // marker retained; future claim checks it
  if(claim.kind==="inapp"){if(claim.orderId!==orderId||!owns(CATALOG,claim.productId))return result(403,{error:"void_order_mismatch"});const b=await reverseInapp(d,claim,hash,orderId,now);await d.markSettled(hash,true);return result(200,{ok:true,testOnly:false,...b});}
  if(claim.kind!=="subs"||claim.productId!==PREMIUM.id)return result(403,{error:"void_product_mismatch"});
  const voidKey=await digest(hash+":"+orderId);
  const b=await d.walletCAS(claim.uid,hash,prior=>{
   let x=ledger(prior),changed=false;const origin=x.welcomeOrigin;
   if(!owns(x.subscriptionVoids,voidKey)){if(Object.keys(x.subscriptionVoids).length>=256)throw Error("subscription_void_limit");x={...x,subscriptionVoids:{...x.subscriptionVoids,[voidKey]:{tokenHash:hash,orderId}}};changed=true;}
   if(origin?.tokenHash===hash&&origin.orderId===orderId&&!origin.refunded){x=reverse(x,"gold",PREMIUM.welcome);x={...x,welcomeOrigin:{...origin,refunded:true}};changed=true;}
   const sub=x.subscriptions[hash];if(sub?.orderId===orderId&&sub.entitled){x={...x,subscriptions:{...x.subscriptions,[hash]:{...sub,entitled:false}}};changed=true;}
   return {next:changed?x:null,value:{...status(x,now),duplicate:!changed}};
  });return result(200,{ok:true,testOnly:false,...b});
 }catch{return result(503,{error:"live_refund_pending"});}
}
export async function liveBalance(uid,d,now=Date.now()){if(d?.mode!=="live"||!validUid(uid))throw Error("live_wallet_disabled");return d.walletCAS(uid,"",prior=>({next:null,value:status(ledger(prior),now)}));}
// Client balance refresh may requery at most two previously bound, still-unexpired subscriptions near the 5min freshness ceiling.
// Failed Publisher checks never extend entitlement and no new purchase/paid call is initiated.
export async function liveMarketBalance(uid,d,now=Date.now()){
 if(d?.mode!=="live"||!validUid(uid)||!integer(now))throw Error("live_wallet_disabled");
 const stale=await d.walletCAS(uid,"",prior=>({next:null,value:Object.entries(ledger(prior).subscriptions).filter(([,v])=>v.product===PREMIUM.id&&!v.replaced&&v.entitled===true&&integer(v.expiry)&&v.expiry>now&&integer(v.verifiedAt)&&v.verifiedAt+300000<=now+30000).slice(0,2).map(([hash])=>hash)}));
 for(const hash of stale){try{const row=await d.claimTokenForRequery(hash);if(row&&matching(row.claim,uid,PREMIUM.id,"subs"))await verifyLivePremium({uid,token:row.token,enabled:true},d,now);}catch{}}
 return liveBalance(uid,d,now);
}
export const marketBalance=liveMarketBalance;
// Bounded durable scheduler entry. No RTDN transport, no client input; only publisher-backed void marker pages.
export async function reconcileLiveBilling(d,{enabled=false,now=Date.now(),maxPages=1,maxClaims=2,maxVoidsPerPage=2}={}){
 if(!ready(d,enabled)||!integer(now)||!Number.isInteger(maxPages)||maxPages<1||maxPages>3||!Number.isInteger(maxClaims)||maxClaims<1||maxClaims>5||!Number.isInteger(maxVoidsPerPage)||maxVoidsPerPage<1||maxVoidsPerPage>5)return result(503,{error:"live_reconcile_disabled"});
 let s;try{s=await d.beginReconciliation();}catch{return result(503,{error:"live_reconcile_unavailable"});}if(!s)return result(409,{error:"live_reconcile_busy"});const id=s.lease.id;let voidedCount=0,checked=0,failures=0;
 try{
  if(s.windowStart===null||s.windowStart===undefined){s=await d.checkpointReconciliation(id,{windowStart:Math.max(0,s.lastComplete-3600000),windowEnd:now,pageToken:null});}
  for(let i=0;i<maxPages;i++){
   let page;try{page=await d.listVerifiedVoids({start:s.windowStart,end:s.windowEnd,pageToken:s.pageToken,maxResults:maxVoidsPerPage});}catch(err){if(s.pageToken&&[400,410].includes(err?.status))await d.checkpointReconciliation(id,{pageToken:null});throw err;}
   for(const v of page.rows){const row=await d.claimTokenForRequery(v.hash);if(!row)continue;const r=await reverseLiveVoidedPurchase({token:row.token,orderId:v.orderId,enabled:true},d,now);if(r.status!==200)throw Error("void_processing_failed");voidedCount++;}
   if(!page.next){s=await d.checkpointReconciliation(id,{lastComplete:s.windowEnd,lastSuccessfulAt:now,windowStart:null,windowEnd:null,pageToken:null});break;}
   s=await d.checkpointReconciliation(id,{pageToken:page.next});
  }
  const page=await d.claimPage(s.claimCursor??null,maxClaims);
  for(const hash of page.hashes){try{const row=await d.claimTokenForRequery(hash);if(!row)continue;const c=row.claim;if(c.kind==="inapp"&&c.settled)continue;const r=c.kind==="inapp"?await verifyLiveMarketPurchase({uid:c.uid,productId:c.productId,token:row.token,enabled:true},d,now):await verifyLivePremium({uid:c.uid,token:row.token,enabled:true},d,now);checked++;if(r.status!==200&&!(r.status===409&&["purchase_pending","purchase_canceled","receipt_revoked"].includes(r.result.error)))failures++;}catch{failures++;}}
  const sweepFailures=(s.claimCursor?Number(s.claimSweepFailures??0):0)+failures;await d.checkpointReconciliation(id,page.next?{claimCursor:page.next,claimSweepFailures:sweepFailures,claimFailures:Math.max(Number(s.claimFailures??0),sweepFailures)}:{claimCursor:null,claimSweepFailures:0,claimFailures:sweepFailures,lastClaimSweepAt:now});return result(failures?503:200,{ok:failures===0,voidedCount,checked,failures,moreVoids:!!s.pageToken});
 }catch{return result(503,{error:"live_reconcile_pending",voidedCount,checked,failures});}
 finally{await d.releaseReconciliation(id).catch(()=>{});}
}
