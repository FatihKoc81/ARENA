// ARENA production billing adapter candidate. No activation; isolated from every license/test node.
// Google API contracts: purchases.products, subscriptionsv2, subscriptions.acknowledge,
// purchases.voidedpurchases.list; Firebase REST conditional transactions with ETag/If-Match.
import {digest} from "./arena-billing-server.mjs";
const APK="com.fatihkoc.arena.mobile", DAY=86400000, CLAIMS="arenaMarketV3LiveClaims", WALLETS="arenaMarketV3LiveWallets", RECON="arenaMarketV3LiveReconcile/state";
const obj=x=>x&&typeof x==="object"&&!Array.isArray(x), validUid=x=>typeof x==="string"&&x.length>0&&x.length<=128&&!/[.#$\[\]/\x00-\x1f\x7f]/.test(x), validHash=x=>typeof x==="string"&&/^[a-f0-9]{64}$/.test(x);
const tokenOk=x=>typeof x==="string"&&x.length>=12&&x.length<=4096&&!/[\s\x00-\x1f]/.test(x), productOk=x=>typeof x==="string"&&/^[a-z0-9_]{1,90}$/.test(x);
const orderOk=x=>typeof x==="string"&&/^GPA\.[A-Za-z0-9.\-]{1,123}$/.test(x), safeInt=x=>Number.isSafeInteger(x)&&x>=0;
const encode=b=>btoa(Array.from(b,x=>String.fromCharCode(x)).join("")).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
const decode=s=>Uint8Array.from(atob(s.replace(/-/g,"+").replace(/_/g,"/")),c=>c.charCodeAt(0));
const bytes=x=>new TextEncoder().encode(x);
const eq=(a,b)=>a.uid===b.uid&&a.productId===b.productId&&a.kind===b.kind;
const cleanClaim=r=>r?.binding?{...r.binding,voids:r.voids??{},settled:r.settled??false,canceled:r.canceled===true,updatedAt:r.updatedAt??0}:null;
const boundedJson=async r=>{if(Number(r.headers?.get?.("content-length")??0)>2000000)throw Error("response_too_large");const raw=await r.text();if(raw.length>2000000)throw Error("response_too_large");return JSON.parse(raw);};
const jsonSize=x=>bytes(JSON.stringify(x)).length;
function validateRecord(row){
 if(row===null)return {v:3,binding:null,vault:null,voids:{},settled:false,updatedAt:0};
 if(!obj(row)||row.v!==3||row.voids!==undefined&&!obj(row.voids)||Object.keys(row.voids??{}).length>256||row.binding&&(!validUid(row.binding.uid)||!productOk(row.binding.productId)||!["inapp","subs"].includes(row.binding.kind)||row.binding.orderId!=null&&!orderOk(row.binding.orderId))||row.binding&&!obj(row.vault)||!safeInt(row.updatedAt))throw Error("invalid_live_claim");
 return {...row,binding:row.binding?{...row.binding,orderId:row.binding.orderId??null}:null,voids:row.voids??{},vault:row.vault??null};
}
export const liveAccountId=uid=>digest("arena-play-billing-live-v1:"+uid);
// No test or paid activation; adapter may fulfill/reconcile existing obligations only when parent arms explicit server fulfillment.
export function createLiveBillingAdapter({env,dbAccessToken,databaseUrl,fetchImpl=fetch,now=Date.now,publisherToken,requestBudget=42}){
 if(env?.ARENA_MARKET_V3_LIVE_FULFILLMENT!=="true")throw Error("live_fulfillment_disabled");
 const u=new URL(databaseUrl);if(u.protocol!=="https:"||u.port||u.username||u.password||u.pathname!=="/"||u.search||u.hash||!(/^[a-z0-9-]+\.firebaseio\.com$|^[a-z0-9-]+(?:\.[a-z0-9-]+)?\.firebasedatabase\.app$/i.test(u.hostname)))throw Error("live_database_invalid");
 if(typeof dbAccessToken!=="string"||!dbAccessToken||dbAccessToken.length>8192)throw Error("live_database_auth_missing");
 const encodedKey=env.ARENA_MARKET_V3_VAULT_KEY_B64;if(typeof encodedKey!=="string"||!/^[A-Za-z0-9+/_-]{43}=?$/.test(encodedKey)||decode(encodedKey).length!==32)throw Error("live_vault_key_missing");
 if(!Number.isInteger(requestBudget)||requestBudget<5||requestBudget>45)throw Error("live_request_budget_invalid");let requests=0;const limitedFetch=(url,init)=>{if(++requests>requestBudget)throw Error("live_request_budget");return fetchImpl(url,init);};
 const keyPromise=crypto.subtle.importKey("raw",decode(encodedKey),{name:"AES-GCM"},false,["encrypt","decrypt"]);
 const headers=()=>({Authorization:"Bearer "+dbAccessToken});
 const dbUrl=(p,query)=>u.origin+"/"+p+".json"+(query?"?"+query:"");
 async function get(p,query){const r=await limitedFetch(dbUrl(p,query),{headers:headers(),redirect:"error",signal:AbortSignal.timeout(12000)});if(!r.ok)throw Error("live_db_read_failed");return boundedJson(r);}
 async function cas(p,update){for(let i=0;i<3;i++){
   const r=await limitedFetch(dbUrl(p),{headers:{...headers(),"X-Firebase-ETag":"true"},redirect:"error",signal:AbortSignal.timeout(12000)});
   if(!r.ok||!r.headers.get("etag"))throw Error("live_db_etag_failed");
   const prior=await boundedJson(r), {next,value}=await update(prior);if(next===null)return value;
   if(jsonSize(next)>700000)throw Error("live_db_document_limit");
   const w=await limitedFetch(dbUrl(p),{method:"PUT",headers:{...headers(),"If-Match":r.headers.get("etag"),"Content-Type":"application/json"},body:JSON.stringify(next),redirect:"error",signal:AbortSignal.timeout(12000)});
   if(w.ok)return value;if(w.status!==412)throw Error("live_db_write_failed");
 }throw Error("live_db_contention");}
 const aad=(hash,b)=>bytes(JSON.stringify(["arena-live-v3",hash,b.uid,b.kind,b.productId,b.orderId]));
 async function seal(hash,b,token){const iv=crypto.getRandomValues(new Uint8Array(12)),ct=await crypto.subtle.encrypt({name:"AES-GCM",iv,additionalData:aad(hash,b)},await keyPromise,bytes(token));return {v:1,iv:encode(iv),ct:encode(new Uint8Array(ct))};}
 async function open(hash,row){if(!row.binding||row.vault?.v!==1||typeof row.vault.iv!=="string"||typeof row.vault.ct!=="string"||row.vault.ct.length>5600)throw Error("live_vault_invalid");try{const token=new TextDecoder().decode(await crypto.subtle.decrypt({name:"AES-GCM",iv:decode(row.vault.iv),additionalData:aad(hash,row.binding)},await keyPromise,decode(row.vault.ct)));if(!tokenOk(token)||await digest(token)!==hash)throw Error();return token;}catch{throw Error("live_vault_integrity");}}
 let access=null;
 async function accessToken(){
  if(publisherToken){const x=await publisherToken();if(typeof x!=="string"||!x)throw Error("publisher_auth_failed");return x;}
  if(access&&access.exp>now()+90000)return access.token;
  let sa;try{sa=JSON.parse(env.ARENA_PLAY_BILLING_SERVICE_ACCOUNT||"");}catch{throw Error("publisher_auth_missing");}
  if(typeof sa?.client_email!=="string"||!sa.client_email.endsWith(".iam.gserviceaccount.com")||typeof sa.private_key!=="string")throw Error("publisher_auth_missing");
  const t=Math.floor(now()/1000),h=encode(bytes(JSON.stringify({alg:"RS256",typ:"JWT"}))),p=encode(bytes(JSON.stringify({iss:sa.client_email,scope:"https://www.googleapis.com/auth/androidpublisher",aud:"https://oauth2.googleapis.com/token",iat:t,exp:t+3500})));
  const key=await crypto.subtle.importKey("pkcs8",decode(sa.private_key.replace(/-----(BEGIN|END) PRIVATE KEY-----|\s/g,"")),{name:"RSASSA-PKCS1-v1_5",hash:"SHA-256"},false,["sign"]);
  const assertion=h+"."+p+"."+encode(new Uint8Array(await crypto.subtle.sign("RSASSA-PKCS1-v1_5",key,bytes(h+"."+p))));
  const r=await limitedFetch("https://oauth2.googleapis.com/token",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:new URLSearchParams({grant_type:"urn:ietf:params:oauth:grant-type:jwt-bearer",assertion}),redirect:"error",signal:AbortSignal.timeout(15000)});
  if(!r.ok)throw Error("publisher_auth_failed");const data=await boundedJson(r);if(typeof data.access_token!=="string")throw Error("publisher_auth_failed");access={token:data.access_token,exp:now()+Math.min(3500,Number(data.expires_in)||3500)*1000};return access.token;
 }
 async function pub(path,method="GET",body){let r;try{r=await limitedFetch("https://androidpublisher.googleapis.com/androidpublisher/v3/applications/"+APK+"/"+path,{method,headers:{Authorization:"Bearer "+await accessToken(),...(body?{"Content-Type":"application/json"}:{})},...(body?{body}:{}),redirect:"error",signal:AbortSignal.timeout(15000)});}catch{throw Error("publisher_unavailable");}if(!r.ok)throw Object.assign(Error("publisher_rejected"),{status:r.status});return method==="GET"?boundedJson(r):true;}
 const verifyBinding=(b)=>obj(b)&&validUid(b.uid)&&productOk(b.productId)&&["inapp","subs"].includes(b.kind)&&(b.orderId===null||b.kind==="inapp"&&orderOk(b.orderId));
 async function claimToken(hash,b,token){
  if(!validHash(hash)||!tokenOk(token)||await digest(token)!==hash||!verifyBinding(b))throw Error("invalid_live_claim");
  return cas(CLAIMS+"/"+hash,async prior=>{
   const row=validateRecord(prior);if(row.binding){
    if(!eq(row.binding,b)||row.binding.orderId!==null&&b.orderId!==null&&row.binding.orderId!==b.orderId)return {next:null,value:false};
    if(await open(hash,row)!==token)throw Error("live_vault_integrity");
    if(row.binding.orderId===null&&b.orderId!==null){const binding={...row.binding,orderId:b.orderId};return {next:{...row,binding,vault:await seal(hash,binding,token),updatedAt:now()},value:true};}
    return {next:null,value:true};
   }
   const binding={uid:b.uid,kind:b.kind,productId:b.productId,orderId:b.orderId};return {next:{...row,binding,vault:await seal(hash,binding,token),updatedAt:now()},value:true};
  });
 }
 async function getClaim(hash){if(!validHash(hash))throw Error("invalid_live_claim");return cleanClaim(validateRecord(await get(CLAIMS+"/"+hash)));}
 async function markSettled(hash,settled){if(!validHash(hash))throw Error("invalid_live_claim");return cas(CLAIMS+"/"+hash,prior=>{const r=validateRecord(prior);if(!r.binding||r.settled===settled)return {next:null,value:false};return {next:{...r,settled,updatedAt:now()},value:true};});}
 // Only invoked with rows returned directly by the authenticated Publisher list call below.
 async function recordVoid(v){
  if(!tokenOk(v?.purchaseToken)||!orderOk(v.orderId)||!safeInt(Number(v.voidedTimeMillis))||Number(v.voidedTimeMillis)>now()+60000||v.voidedQuantity!==undefined&&Number(v.voidedQuantity)!==1)throw Error("invalid_verified_void");
  const hash=await digest(v.purchaseToken),oh=await digest(v.orderId),voided={orderId:v.orderId,voidedTime:Number(v.voidedTimeMillis),quantity:1};
  await cas(CLAIMS+"/"+hash,prior=>{const r=validateRecord(prior),old=r.voids[oh];if(old){if(old.orderId!==voided.orderId)throw Error("void_conflict");return {next:null,value:true};}if(Object.keys(r.voids).length>=256)throw Error("void_limit");return {next:{...r,voids:{...r.voids,[oh]:voided},updatedAt:now()},value:true};});
  return {hash,orderId:v.orderId};
 }
 return {
  mode:"live",rtdnEnabled:false,claimToken,getClaim,markSettled,
  async markCanceled(hash){if(!validHash(hash))throw Error("invalid_live_claim");return cas(CLAIMS+"/"+hash,prior=>{const r=validateRecord(prior);if(r.binding?.kind!=="inapp")throw Error("invalid_cancel_claim");if(r.canceled===true)return {next:null,value:cleanClaim(r)};const next={...r,canceled:true,settled:true,updatedAt:now()};return {next,value:cleanClaim(next)};});},
  async billingHealth(){try{const s=await get(RECON),t=now(),fresh=obj(s)&&s.v===3&&safeInt(s.lastSuccessfulAt)&&s.lastSuccessfulAt<=t&&t-s.lastSuccessfulAt<=3600000&&safeInt(s.lastComplete)&&t-s.lastComplete<=3600000&&s.lastComplete<=t;return {publisherReady:!!fresh,dbReady:true,reconciliationFresh:!!fresh&&s.windowStart==null&&s.pageToken==null&&s.claimFailures===0&&safeInt(s.lastClaimSweepAt)&&s.lastClaimSweepAt<=t&&t-s.lastClaimSweepAt<=3600000};}catch{return {publisherReady:false,dbReady:false,reconciliationFresh:false};}},
  async walletCAS(uid,hash,update){if(!validUid(uid)||hash!==""&&!validHash(hash))throw Error("invalid_live_wallet");return cas(WALLETS+"/"+encodeURIComponent(uid),update);},
  async getPlayPurchase(product,token){if(!productOk(product)||!tokenOk(token))throw Error("invalid_purchase");return pub("purchases/products/"+encodeURIComponent(product)+"/tokens/"+encodeURIComponent(token));},
  async consumePlayPurchase(product,token){if(!productOk(product)||!tokenOk(token))throw Error("invalid_purchase");return pub("purchases/products/"+encodeURIComponent(product)+"/tokens/"+encodeURIComponent(token)+":consume","POST");},
  async getPlaySubscription(token){if(!tokenOk(token))throw Error("invalid_subscription");return pub("purchases/subscriptionsv2/tokens/"+encodeURIComponent(token));},
  async acknowledgePlaySubscription(product,token){if(!productOk(product)||!tokenOk(token))throw Error("invalid_subscription");return pub("purchases/subscriptions/"+encodeURIComponent(product)+"/tokens/"+encodeURIComponent(token)+":acknowledge","POST","{}");},
  async verifiedVoidedPurchase(token,orderId){if(!tokenOk(token)||!orderOk(orderId))return null;const r=validateRecord(await get(CLAIMS+"/"+await digest(token))),v=r.voids[await digest(orderId)];return v?.orderId===orderId?{purchaseToken:token,orderId,voidedQuantity:v.quantity}:null;},
  async listVerifiedVoids({start,end,pageToken,maxResults=20}){
   if(!safeInt(start)||!safeInt(end)||start>end||end>now()||start<now()-30*DAY||!Number.isInteger(maxResults)||maxResults<1||maxResults>50||pageToken!==null&&pageToken!==undefined&&(typeof pageToken!=="string"||!pageToken||pageToken.length>2048))throw Error("invalid_void_window");
   const q=new URLSearchParams({startTime:String(start),endTime:String(end),type:"1",includeQuantityBasedPartialRefund:"true",maxResults:String(maxResults)});if(pageToken)q.set("token",pageToken);
   const r=await pub("purchases/voidedpurchases?"+q);if(!obj(r)||r.voidedPurchases!==undefined&&!Array.isArray(r.voidedPurchases)||r.voidedPurchases?.length>maxResults)throw Error("invalid_void_page");
   const rows=[];for(const v of r.voidedPurchases??[])rows.push(await recordVoid(v));
   const next=r.tokenPagination?.nextPageToken??null;if(next!==null&&(typeof next!=="string"||!next||next.length>2048||next===pageToken))throw Error("invalid_void_cursor");return {rows,next};
  },
  async claimTokenForRequery(hash){if(!validHash(hash))throw Error("invalid_live_claim");const row=validateRecord(await get(CLAIMS+"/"+hash));if(!row.binding)return null;return {claim:cleanClaim(row),token:await open(hash,row)};},
  async claimPage(cursor,limit=8){if(cursor!==null&&cursor!==undefined&&!validHash(cursor)||!Number.isInteger(limit)||limit<1||limit>20)throw Error("invalid_claim_cursor");const q=new URLSearchParams({orderBy:JSON.stringify("$key"),limitToFirst:String(limit+1)});if(cursor)q.set("startAt",JSON.stringify(cursor));const rows=await get(CLAIMS,q);if(rows!==null&&!obj(rows))throw Error("invalid_claim_page");const keys=Object.keys(rows??{}).sort().filter(x=>x!==cursor);if(keys.some(x=>!validHash(x))||keys.length>limit+1)throw Error("invalid_claim_page");const page=keys.slice(0,limit);return {hashes:page,next:page.length===limit?page.at(-1):null};},
  async beginReconciliation(){const id=encode(crypto.getRandomValues(new Uint8Array(24)));return cas(RECON,prior=>{const s=prior===null?{v:3,lastComplete:Math.max(0,now()-29*DAY),windowStart:null,windowEnd:null,pageToken:null,claimCursor:null}:prior;if(!obj(s)||s.v!==3||!safeInt(s.lastComplete))throw Error("invalid_reconcile_state");if(s.lease?.until>now())return {next:null,value:null};if(s.lastComplete<now()-30*DAY)throw Error("void_history_gap_requires_review");const next={...s,lease:{id,until:now()+10*60*1000}};return {next,value:next};});},
  async checkpointReconciliation(id,patch){return cas(RECON,prior=>{if(!obj(prior)||prior.lease?.id!==id||prior.lease.until<=now())throw Error("reconcile_lease_lost");const next={...prior,...patch,lease:{id,until:now()+10*60*1000}};return {next,value:next};});},
  async releaseReconciliation(id){return cas(RECON,prior=>prior?.lease?.id===id?{next:{...prior,lease:null},value:true}:{next:null,value:false});}
 };
}
