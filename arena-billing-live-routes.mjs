// Isolated production billing transport. No sale is armed by source defaults.
import {CATALOG,PREMIUM,ULTRA} from "./arena-market-v2.mjs";
import {liveAccountId,verifyLiveMarketPurchase,verifyLivePremium,reconcileLiveBilling,liveMarketBalance} from "./arena-market-v3.mjs";
import {createLiveBillingAdapter} from "./arena-billing-live-adapter.mjs";
import {routeSolo,soloItems} from "./arena-solo-milyoner.mjs";
const R="/billing/live/v1";
const result=(status,result)=>({status,result});
const own=(o,k)=>typeof k==="string"&&Object.hasOwn(o,k);
const productAllowed=id=>id===PREMIUM.id||own(CATALOG,id);
const validReceipt=t=>typeof t==="string"&&t.length>=12&&t.length<=4096&&!/[\s\x00-\x1f]/.test(t);
export function isLiveBillingPath(path){return path===R||path.startsWith(R+"/");}
export function liveBillingEnabled(env){return env?.ARENA_MARKET_V3_LIVE_FULFILLMENT==="true";}
export function liveProductIds(env){return [...new Set((env?.ARENA_PLAY_BILLING_LIVE_PRODUCTS||"").split(",").map(x=>x.trim()).filter(productAllowed))];}
export function liveCheckoutRequested(env){let sa;try{sa=JSON.parse(env?.ARENA_PLAY_BILLING_SERVICE_ACCOUNT||"");}catch{return false;}return liveProductIds(env).length>0&&typeof sa?.client_email==="string"&&!!sa.client_email&&typeof sa.private_key==="string"&&!!sa.private_key&&env.ARENA_PLAY_BILLING_LIVE_RECONCILIATION_ENABLED==="true"&&liveBillingEnabled(env)&&env.ARENA_PLAY_BILLING_LIVE_CHECKOUT_ARMED==="true"&&env.ARENA_PLAY_BILLING_LIVE_LICENSE_VERIFIED==="true"&&env.ARENA_PLAY_BILLING_LIVE_RECONCILIATION_VERIFIED==="true"&&env.ARENA_PLAY_BILLING_LIVE_SOLO_DELIVERY_VERIFIED==="true";}
// Both currency products now have an isolated, server-owned, non-ranked Milyoner
// continuation redemption path. It never feeds local/free game chips. Checkout is
// still gated by verified actual delivery + license test + reconciliation.
const fulfilProducts=new Set([...Object.keys(CATALOG),PREMIUM.id]);
export async function authorizedProducts(env,d,now=Date.now()){
 if(!liveCheckoutRequested(env)||!d||d.mode!=="live"||typeof d.billingHealth!=="function")return [];
 try{const h=await d.billingHealth(now);if(h?.publisherReady!==true||h?.dbReady!==true||h?.reconciliationFresh!==true)return [];
  return liveProductIds(env).filter(id=>id!==PREMIUM.id||env.ARENA_PLAY_BILLING_LIVE_PREMIUM_DELIVERY_VERIFIED==="true");
 }catch{return [];}
}
async function jsonBody(request,max){
 const length=request.headers.get("content-length");
 if(length!==null&&(!/^\d+$/.test(length)||Number(length)>max))return {status:413};
 if(!/^application\/json(?:\s*;|$)/i.test(request.headers.get("content-type")||""))return {status:415};
 const r=request.body?.getReader();if(!r)return {status:400};
 let count=0,parts=[];
 try{for(;;){const {done,value}=await r.read();if(done)break;count+=value.byteLength;if(count>max)return {status:413};parts.push(value);}
  const bytes=new Uint8Array(count);let offset=0;for(const p of parts){bytes.set(p,offset);offset+=p.byteLength;}
  const b=JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(bytes));if(!b||typeof b!=="object"||Array.isArray(b))return {status:400};return {body:b};
 }catch{return {status:400};} finally{try{await r.cancel();}catch{}}
}
function exactKeys(body,keys){return Object.keys(body).length===keys.length&&keys.every(k=>own(body,k));}
export async function serveLiveBilling(request,env,{uid,dbAccessToken,databaseUrl,adapter,now=Date.now()}={}){
 if(!liveBillingEnabled(env))return result(503,{error:"live_billing_disabled"});
 if(typeof uid!=="string"||!/^[A-Za-z0-9_-]{6,128}$/.test(uid))return result(401,{error:"billing_login_required"});
 const path=new URL(request.url).pathname;
 if(path===R+"/rtdn")return result(404,{error:"not_found"}); // unsigned public RTDN is never trusted
 const get=request.method==="GET",post=request.method==="POST",solo=path.startsWith(R+"/solo/");
 if(!solo&&!(get&&["/config","/balance"].some(x=>path===R+x))&&!(post&&["/preflight","/verify","/subscription"].some(x=>path===R+x)))return result(404,{error:"not_found"});
 let d;try{d=adapter??createLiveBillingAdapter({env,dbAccessToken,databaseUrl});if(d?.mode!=="live")throw Error();}catch{return result(503,{error:"live_billing_unavailable"});}
 if(solo){const sub=path.slice((R+"/solo").length);const parsed=post?await jsonBody(request,1024):{body:null};if(post&&!parsed.body)return result(parsed.status,{error:"invalid_request"});return routeSolo({uid,mode:"live",method:request.method,path:sub,body:parsed.body},d,now);}
 if(get&&path===R+"/config"){
  const allowedProducts=await authorizedProducts(env,d,now);
  return result(200,{testOnly:false,checkoutEnabled:allowedProducts.length>0,allowedProducts,accountId:await liveAccountId(uid),catalog:CATALOG,premium:PREMIUM,ultra:{...ULTRA,voiceVerified:false},soloEnabled:true,continues:soloItems()});
 }
 if(get)try{return result(200,{testOnly:false,...await liveMarketBalance(uid,d,now)});}catch{return result(503,{error:"wallet_unavailable"});}
 const preflight=path===R+"/preflight",parsed=await jsonBody(request,preflight?512:7000);if(!parsed.body)return result(parsed.status,{error:"invalid_request"});
 const b=parsed.body;if(preflight){
  if(!exactKeys(b,["productId"])||!productAllowed(b.productId))return result(403,{error:"checkout_product_not_allowed"});
  const allowedProducts=await authorizedProducts(env,d,now);
  if(!allowedProducts.includes(b.productId))return result(403,{error:"checkout_not_armed_or_delivery_unavailable"});
  return result(200,{testOnly:false,checkoutEnabled:true,accountId:await liveAccountId(uid),productId:b.productId});
 }
 if(!exactKeys(b,["productId","purchaseToken"])||!productAllowed(b.productId)||!validReceipt(b.purchaseToken))return result(400,{error:"invalid_receipt"});
 // Checkout kill switch never blocks existing already-paid, deliverable purchases.
 // Do not acknowledge/consume a product whose in-app benefit is not available.
 if(!fulfilProducts.has(b.productId))return result(503,{error:"delivery_unavailable"});
 if(path===R+"/subscription"&&b.productId===PREMIUM.id)return verifyLivePremium({uid,productId:b.productId,token:b.purchaseToken,enabled:true},d,now);
 if(path===R+"/verify"&&own(CATALOG,b.productId))return verifyLiveMarketPurchase({uid,productId:b.productId,token:b.purchaseToken,enabled:true},d,now);
 return result(400,{error:"receipt_product_mismatch"});
}
export async function runLiveBillingReconciliation(env,{dbAccessToken,databaseUrl,adapter,now=Date.now()}={}){
 if(!liveBillingEnabled(env)||env.ARENA_PLAY_BILLING_LIVE_RECONCILIATION_ENABLED!=="true")return {ok:false,disabled:true};
 try{const d=adapter??createLiveBillingAdapter({env,dbAccessToken,databaseUrl});if(d.mode!=="live")throw Error();const r=await reconcileLiveBilling(d,{enabled:true,now,maxPages:1,maxClaims:2,maxVoidsPerPage:2});return {ok:r.status===200&&r.result?.ok===true,status:r.status};}catch{return {ok:false,error:"reconciliation_unavailable"};}
}
