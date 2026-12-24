import {CATALOG,PREMIUM,ULTRA,CONTINUES,verifyMarketPurchase,exchangeContinues,verifyPremium,marketBalance} from "./arena-market-v2.mjs";
import {routeSolo,soloItems} from "./arena-solo-milyoner.mjs";
// ARENA one-time Google Play gold purchase verifier. Intentionally not activated.
const APK="com.fatihkoc.arena.mobile";
export const GOLD_PACKS=Object.freeze({altin100:100,altin550:550,altin1200:1200});
export const getPack=id=>Object.prototype.hasOwnProperty.call(GOLD_PACKS,id)?GOLD_PACKS[id]:0;
export async function digest(s){const b=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,"0")).join("");}
export const accountId=uid=>digest("arena-play-billing-v1:"+uid);
const response=(status,result)=>({status,result});
/**
 * deps: getPlayPurchase(productId,token), walletCAS(uid,hash,fn), consumePlayPurchase(product,token).
 * The ledger must commit using Firebase ETag/If-Match; consuming after durable commit is essential.
 * Tests/production stay separate. No local-storage or callback grants.
 */
export async function verifyAndGrant({uid,productId,token,testOnly},deps) {
 if(typeof uid!=="string"||!uid||uid.length>128||/[.#$\[\]/]/.test(uid)||!getPack(productId)||typeof token!=="string"||token.length<12||token.length>4096||/[\s\x00-\x1f]/.test(token))return response(400,{error:"invalid_receipt"});
 const hash=await digest(token); const account=await accountId(uid);
 let purchase;
 try{purchase=await deps.getPlayPurchase(productId,token);}catch{return response(502,{error:"play_verification_unavailable"});}
 if(!purchase||purchase.productId&&purchase.productId!==productId||purchase.obfuscatedExternalAccountId!==account)return response(403,{error:"receipt_account_mismatch"});
 // Google's purchaseType=0 is a license test; never grant live value to a license test.
 if(testOnly!==true||purchase.purchaseType!==0)return response(403,{error:"only_license_testing_enabled"});
 // A Google-verified cancellation can revoke a matching previously granted receipt.
 if(purchase.purchaseState===1) {
   try {
     const reversed=await reverseLicenseReceipt(uid,hash,productId,deps);
     return response(409,{error:"purchase_canceled",gold:reversed.gold,debt:reversed.debt});
   }catch{return response(503,{error:"refund_reconciliation_pending"});}
 }
 if(purchase.purchaseState!==0||Number(purchase.quantity??1)!==1)return response(409,{error:"not_fulfilled"});
 if(purchase.consumptionState!==0&&purchase.consumptionState!==1)return response(409,{error:"invalid_consumption_state"});
 let ledger;
 try{
  ledger=await deps.walletCAS(uid,hash,(prior)=>{
    const data=validateLedger(prior);
    if(Object.prototype.hasOwnProperty.call(data.receipts,hash)){
      const receipt=data.receipts[hash];
      if(receipt.product!==productId||receipt.amount!==getPack(productId))throw Error("receipt_conflict");
      if(receipt.refunded===true)throw Error("receipt_already_reversed");
      return {next:null,value:{gold:data.gold,alreadyGranted:true}};
    }
    if(purchase.consumptionState!==0)throw Error("consumed_without_ledger");
    const amount=getPack(productId),repay=Math.min(data.debt,amount);
    const gold=data.gold+amount-repay,debt=data.debt-repay;
    if(!Number.isSafeInteger(gold))throw Error("ledger_overflow");
    return {next:{...data,gold,debt,receipts:{...data.receipts,[hash]:{product:productId,amount,grantedAt:Date.now()}}},value:{gold,alreadyGranted:false}};
  });
 }catch{return response(503,{error:"ledger_not_committed"});}
 if(purchase.consumptionState===0){
   try{await deps.consumePlayPurchase(productId,token);}catch{
     // Durable grant exists; still keep transaction pending until Play consumes it. Retry same token idempotently.
     return response(503,{error:"consume_pending",gold:ledger.gold});
   }
 } else if (purchase.consumptionState!==1){return response(503,{error:"unexpected_consumption_state"});}
 return response(200,{ok:true,testOnly:true,gold:ledger.gold,alreadyGranted:ledger.alreadyGranted});
}

// Only test credits. Do not wire purchased currency to stake games or the editable browser balance.
const TEST_COST=Object.freeze({quiz_continue_fixture:50});
function validateLedger(prior){
 const data=prior===null?{gold:0,debt:0,receipts:{},spends:{}}:prior;
 const debt=data?.debt??0,receipts=data?.receipts??{},spends=data?.spends??{};
 if(!data||!Number.isSafeInteger(data.gold)||data.gold<0||!Number.isSafeInteger(debt)||debt<0||
    !receipts||typeof receipts!=="object"||Array.isArray(receipts)||
    !spends||typeof spends!=="object"||Array.isArray(spends))throw Error("broken_ledger");
 return {...data,debt,receipts,spends};
}
// Used only with Android Publisher verified canceled purchase (or a future trusted voided-purchase processor).
// This function is not a public refund endpoint.
export async function reverseLicenseReceipt(uid,hash,productId,deps){
 if(!getPack(productId)||!/^[a-f0-9]{64}$/.test(hash))throw Error("invalid_refund");
 return deps.walletCAS(uid,hash,(prior)=>{
  const data=validateLedger(prior),receipt=data.receipts[hash];
  if(!receipt)return {next:null,value:{gold:data.gold,debt:data.debt,alreadyReversed:false}};
  if(receipt.product!==productId||receipt.amount!==getPack(productId))throw Error("incorrect_refund");
  if(receipt.refunded===true)return {next:null,value:{gold:data.gold,debt:data.debt,alreadyReversed:true}};
  const remaining=Math.max(0,data.gold-receipt.amount), debt=data.debt+Math.max(0,receipt.amount-data.gold);
  if(!Number.isSafeInteger(debt))throw Error("ledger_overflow");
  return {next:{...data,gold:remaining,debt,receipts:{...data.receipts,[hash]:{...receipt,refunded:true,refundedAt:Date.now()}}},value:{gold:remaining,debt,alreadyReversed:false}};
 });
}
export async function readLicenseWallet(uid,deps){
 return deps.walletCAS(uid,"",(prior)=>{const b=validateLedger(prior);return {next:null,value:{gold:b.gold,debt:b.debt}}});
}
export async function spendLicenseGold({uid,actionId,item,testOnly},deps){
 if(testOnly!==true||typeof actionId!=="string"||!/^[a-zA-Z0-9_-]{22,96}$/.test(actionId)||!Object.hasOwn(TEST_COST,item))
   return response(400,{error:"invalid_test_spend"});
 const amount=TEST_COST[item], hash=await digest("spend:"+actionId);
 try{
   const value=await deps.walletCAS(uid,hash,(prior)=>{
    const b=validateLedger(prior),prev=b.spends[hash];
    if(prev){if(prev.item!==item||prev.amount!==amount)throw Error("spend_conflict");return {next:null,value:{gold:b.gold,debt:b.debt,duplicate:true}};}
    if(b.debt!==0||b.gold<amount)return {next:null,value:{gold:b.gold,debt:b.debt,insufficient:true}};
    const gold=b.gold-amount;
    return {next:{...b,gold,spends:{...b.spends,[hash]:{item,amount,at:Date.now()}}},value:{gold,debt:0,duplicate:false}};
   });
   return value.insufficient?response(409,{error:"insufficient_test_gold",gold:value.gold,debt:value.debt}):response(200,{ok:true,testOnly:true,...value});
 }catch{return response(503,{error:"spend_not_committed"});}
}

let playAccess=null;
async function playToken(env){
 const now=Math.floor(Date.now()/1000);
 if(playAccess&&playAccess.exp>now+90)return playAccess.token;
 const sa=JSON.parse(env.ARENA_PLAY_BILLING_SERVICE_ACCOUNT||"");
 if(!sa.client_email||!sa.private_key)throw Error("not_configured");
 const encodeBytes=b=>btoa(Array.from(b,x=>String.fromCharCode(x)).join("")).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
 const enc=s=>encodeBytes(new TextEncoder().encode(s));
 const header=enc(JSON.stringify({alg:"RS256",typ:"JWT"})),payload=enc(JSON.stringify({iss:sa.client_email,scope:"https://www.googleapis.com/auth/androidpublisher",aud:"https://oauth2.googleapis.com/token",iat:now,exp:now+3500}));
 const data=header+"."+payload;
 const raw=Uint8Array.from(atob(sa.private_key.replace(/-----(BEGIN|END) PRIVATE KEY-----|\s/g,"")),c=>c.charCodeAt(0));
 const key=await crypto.subtle.importKey("pkcs8",raw,{name:"RSASSA-PKCS1-v1_5",hash:"SHA-256"},false,["sign"]);
 const sig=await crypto.subtle.sign("RSASSA-PKCS1-v1_5",key,new TextEncoder().encode(data));
 const r=await fetch("https://oauth2.googleapis.com/token",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:new URLSearchParams({grant_type:"urn:ietf:params:oauth:grant-type:jwt-bearer",assertion:data+"."+encodeBytes(new Uint8Array(sig))}),redirect:"error",signal:AbortSignal.timeout(15000)});
 if(!r.ok)throw Error("publisher_oauth_failed");
 const j=await r.json(); if(!j.access_token)throw Error("publisher_oauth_failed");
 playAccess={token:j.access_token,exp:now+Math.min(3500,Number(j.expires_in)||3500)};return playAccess.token;
}
// Separate human-verified license tester and opt-in arming flags. These do NOT
// prove which Google account is selected in the Play sheet; the owner must
// use an explicitly labelled test card and cancel if a real instrument appears.
export function licenseProductIds(env){
 return [...new Set((env.ARENA_PLAY_BILLING_LICENSE_TEST_PRODUCTS||"").split(",").map(x=>x.trim()).filter(id=>Object.hasOwn(CATALOG,id)||id===PREMIUM.id))];
}
export function checkoutArmed(env,uid){
 return licenseProductIds(env).length>0 && env.ARENA_PLAY_BILLING_LICENSE_TEST==="true" &&
   env.ARENA_MARKET_V2_LICENSE_TEST==="true" &&
   env.ARENA_PLAY_BILLING_CHECKOUT_ARMED==="true" &&
   !!env.ARENA_PLAY_BILLING_SERVICE_ACCOUNT &&
   (env.ARENA_PLAY_BILLING_LICENSE_UIDS||"").split(",").map(x=>x.trim()).includes(uid) &&
   (env.ARENA_PLAY_LICENSE_TESTER_VERIFIED_UIDS||"").split(",").map(x=>x.trim()).includes(uid);
}
export async function checkoutPreflight(env,uid,productId){
 if(!checkoutArmed(env,uid))return response(403,{error:"license_checkout_not_armed"});
 if(!licenseProductIds(env).includes(productId))return response(403,{error:"checkout_product_not_allowed"});
 return response(200,{testOnly:true,checkoutEnabled:true,accountId:await accountId(uid),productId});
}
// Only one-time LICENSE TEST receipts are accepted by this development stage.
export async function serveBilling(request,env,{uid,dbAccessToken,databaseUrl}) {
 const enabled=env.ARENA_PLAY_BILLING_LICENSE_TEST==="true"&&!!env.ARENA_PLAY_BILLING_SERVICE_ACCOUNT;
 if(!enabled)return response(503,{error:"billing_not_enabled"});
 const u=new URL(request.url);
 const v2=u.pathname.startsWith("/billing/v2/");
 if(v2&&env.ARENA_MARKET_V2_LICENSE_TEST!=="true")return response(503,{error:"market_v2_not_enabled"});
 if(v2&&u.pathname==="/billing/v2/config"&&request.method==="GET")return response(200,{testOnly:true,checkoutEnabled:checkoutArmed(env,uid),allowedProducts:checkoutArmed(env,uid)?licenseProductIds(env):[],accountId:await accountId(uid),catalog:CATALOG,premium:PREMIUM,ultra:ULTRA,soloEnabled:true,continues:soloItems()});
 if(u.pathname==="/billing/config"&&request.method==="GET")return response(200,{testOnly:true,accountId:await accountId(uid)});
 if(v2&&u.pathname==="/billing/v2/preflight"&&request.method==="POST"){
   let b;try{const raw=await request.text();if(raw.length>512)return response(413,{error:"large_request"});b=JSON.parse(raw);}catch{return response(400,{error:"bad_json"});}
   return checkoutPreflight(env,uid,b?.productId);
 }
 const isBalance=["/billing/balance","/billing/v2/balance"].includes(u.pathname)&&request.method==="GET";
 const isSpend=["/billing/spend","/billing/v2/spend"].includes(u.pathname)&&request.method==="POST";
 const isVerify=["/billing/verify","/billing/v2/verify"].includes(u.pathname)&&request.method==="POST";
 const isSubscription=u.pathname==="/billing/v2/subscription"&&request.method==="POST";
 const isSolo=u.pathname.startsWith("/billing/v2/solo/")&&["GET","POST"].includes(request.method);
 if(!isBalance&&!isSpend&&!isVerify&&!isSubscription&&!isSolo)return response(404,{error:"not_found"});
 let body;if(!isBalance&&!(isSolo&&request.method==="GET"))try{const raw=await request.text();if(raw.length>7000)return response(413,{error:"large_request"});body=JSON.parse(raw);}catch{return response(400,{error:"bad_json"});}
 const deps={mode:"license",
  async getPlayPurchase(product,token){
   const at=await playToken(env);
   const url="https://androidpublisher.googleapis.com/androidpublisher/v3/applications/"+APK+"/purchases/products/"+encodeURIComponent(product)+"/tokens/"+encodeURIComponent(token);
   const r=await fetch(url,{headers:{Authorization:"Bearer "+at},redirect:"error",signal:AbortSignal.timeout(15000)});
   if(!r.ok)throw Error("verification_rejected");return r.json();
  },
  async consumePlayPurchase(product,token){
   const at=await playToken(env);
   const url="https://androidpublisher.googleapis.com/androidpublisher/v3/applications/"+APK+"/purchases/products/"+encodeURIComponent(product)+"/tokens/"+encodeURIComponent(token)+":consume";
   const r=await fetch(url,{method:"POST",headers:{Authorization:"Bearer "+at},redirect:"error",signal:AbortSignal.timeout(15000)});
   if(!r.ok)throw Error("consume_rejected");
  },
  async getPlaySubscription(token){
   const at=await playToken(env);
   const url="https://androidpublisher.googleapis.com/androidpublisher/v3/applications/"+APK+"/purchases/subscriptionsv2/tokens/"+encodeURIComponent(token);
   const r=await fetch(url,{headers:{Authorization:"Bearer "+at},redirect:"error",signal:AbortSignal.timeout(15000)});
   if(!r.ok)throw Error("subscription_verification_rejected");return r.json();
  },
  async acknowledgePlaySubscription(product,token){
   const at=await playToken(env);
   const url="https://androidpublisher.googleapis.com/androidpublisher/v3/applications/"+APK+"/purchases/subscriptions/"+encodeURIComponent(product)+"/tokens/"+encodeURIComponent(token)+":acknowledge";
   const r=await fetch(url,{method:"POST",headers:{Authorization:"Bearer "+at,"Content-Type":"application/json"},body:"{}",redirect:"error",signal:AbortSignal.timeout(15000)});
   if(!r.ok)throw Error("subscription_acknowledge_rejected");
  },
  async walletCAS(uid,hash,update){
   const url=databaseUrl+(v2?"/arenaMarketV2LicenseTest/":"/arenaBillingLicenseTest/")+encodeURIComponent(uid)+".json";
   const headers={Authorization:"Bearer "+dbAccessToken};
   for(let i=0;i<8;i++){
    const r=await fetch(url,{headers:{...headers,"X-Firebase-ETag":"true"},redirect:"error",signal:AbortSignal.timeout(12000)});
    if(!r.ok||!r.headers.get("etag"))throw Error("wallet_read_failed");
    const {next,value}=update(await r.json()); if(next===null)return value;
    const w=await fetch(url,{method:"PUT",headers:{...headers,"If-Match":r.headers.get("etag"),"Content-Type":"application/json"},body:JSON.stringify(next),redirect:"error",signal:AbortSignal.timeout(12000)});
    if(w.ok)return value;if(w.status!==412)throw Error("wallet_write_failed");
   }
   throw Error("wallet_contention");
  }
 };
 if(v2){
  if(isSolo)return routeSolo({uid,mode:"license",method:request.method,path:u.pathname.slice("/billing/v2/solo".length),body},deps);
  if(isBalance)try{return response(200,{testOnly:true,...await marketBalance(uid,deps)});}catch{return response(503,{error:"wallet_unavailable"});}
  if(isSpend)return exchangeContinues({uid,actionId:body?.actionId,item:body?.item,testOnly:true},deps);
  if(isSubscription)return verifyPremium({uid,productId:body?.productId,token:body?.purchaseToken,testOnly:true},deps);
  return verifyMarketPurchase({uid,productId:body?.productId,token:body?.purchaseToken,testOnly:true},deps);
 }
 if(isBalance)try{return response(200,{testOnly:true,...await readLicenseWallet(uid,deps)});}catch{return response(503,{error:"wallet_unavailable"});}
 if(isSpend)return spendLicenseGold({uid,actionId:body?.actionId,item:body?.item,testOnly:true},deps);
 return verifyAndGrant({uid,productId:body?.productId,token:body?.purchaseToken,testOnly:true},deps);
}
