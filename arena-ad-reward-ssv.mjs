// Isolated production ads SSV contract. No Worker mount, live activation, or wallet writes.
const KEY_URL='https://www.gstatic.com/ads/reward/verifier-keys.json';
const SOLE_PURPOSE='solo_continue';
const NETWORKS=new Set(['5450213213286189855','1215381445328257950','7069338991535737586']);
const BODY_KEYS=['ad_network','ad_unit','custom_data','reward_amount','reward_item','timestamp','transaction_id'];
const b64u=b=>Array.from(b).map(x=>String.fromCharCode(x)).join('');
export function randomOpaque(){return btoa(b64u(crypto.getRandomValues(new Uint8Array(32)))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');}
const opaque=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{43}$/.test(x);
const plainUid=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(x);
const fail=c=>Object.assign(new Error(c),{code:c});
export function readSsv(rawUrl) {
 if(typeof rawUrl!=='string'||rawUrl.length>4096||rawUrl.includes('#'))throw fail('malformed_callback');
 const q=rawUrl.indexOf('?');if(q<0)throw fail('malformed_callback');
 const raw=rawUrl.slice(q+1),parts=raw.split('&');
 // All supported values use unreserved ASCII; never normalize/reorder signature content.
 if(parts.length!==9)throw fail('malformed_callback');
 const v={};
 for(let i=0;i<BODY_KEYS.length;i++){
   const k=BODY_KEYS[i],p=parts[i];if(!p.startsWith(k+'='))throw fail('malformed_callback');
   const val=p.slice(k.length+1);if(!/^[A-Za-z0-9_.~-]+$/.test(val))throw fail('malformed_callback');v[k]=val;
 }
 const sig=/^signature=([A-Za-z0-9_-]{64,128})$/.exec(parts[7]),key=/^key_id=(\d{1,10})$/.exec(parts[8]);
 if(!sig||!key||!NETWORKS.has(v.ad_network)||!/^\d{10}$/.test(v.ad_unit)||!opaque(v.custom_data)||
    !/^[1-9]\d{0,5}$/.test(v.reward_amount)||!/^[a-z0-9_]{1,40}$/.test(v.reward_item)||
    !/^(?:\d{13}|\d{16})$/.test(v.timestamp)||!/^[a-fA-F0-9]{24,64}$/.test(v.transaction_id))throw fail('malformed_callback');
 const t=Number(v.timestamp);if(!Number.isSafeInteger(t))throw fail('malformed_callback');
 // Official parameter is described in ms; some documented examples are microseconds.
 const timestamp=v.timestamp.length===16?Math.floor(t/1000):t;
 return {content:parts.slice(0,7).join('&'),signature:sig[1],keyId:key[1],network:v.ad_network,unit:v.ad_unit,
         nonce:v.custom_data,amount:Number(v.reward_amount),item:v.reward_item,timestamp,transaction:v.transaction_id.toLowerCase()};
}
function base64Bytes(s,url=false){
 if(url)s=s.replace(/-/g,'+').replace(/_/g,'/');
 if(!/^[A-Za-z0-9+/]+={0,2}$/.test(s))throw fail('invalid_encoding');
 const pad='='.repeat((4-s.length%4)%4);return Uint8Array.from(atob(s+pad),x=>x.charCodeAt(0));
}
export function derEcdsaToRaw(der){
 const bytes=der instanceof Uint8Array?der:new Uint8Array(der);
 // P-256 DER uses a short-form sequence len of 68-72.
 if(bytes.length<8||bytes.length>72||bytes[0]!==0x30||bytes[1]!==bytes.length-2)throw fail('invalid_signature');
 let p=2;
 function integer(){
  if(bytes[p++]!==2)throw fail('invalid_signature');let len=bytes[p++];
  if(len<1||len>33||p+len>bytes.length)throw fail('invalid_signature');
  let a=bytes.slice(p,p+len);p+=len;
  if(a[0]&0x80)throw fail('invalid_signature');
  if(a.length>1&&a[0]===0){if(!(a[1]&0x80))throw fail('invalid_signature');a=a.slice(1);}
  if(a.length>32||a.every(x=>x===0))throw fail('invalid_signature');
  const out=new Uint8Array(32);out.set(a,32-a.length);return out;
 }
 const r=integer(),s=integer();if(p!==bytes.length)throw fail('invalid_signature');
 const out=new Uint8Array(64);out.set(r);out.set(s,32);return out;
}
export function googleKeyResolver({fetcher=fetch,clock=Date.now}={}){
 let keys=new Map(),expires=0,loading=null;
 async function refresh(){
  const res=await fetcher(KEY_URL,{redirect:'error',headers:{accept:'application/json'}});
  if(!res||res.status!==200)throw fail('key_unavailable');
  const len=Number(res.headers?.get('content-length')||0);if(len>65536)throw fail('key_unavailable');
  const text=await res.text();if(text.length>65536)throw fail('key_unavailable');
  const data=JSON.parse(text);if(!Array.isArray(data.keys)||!data.keys.length||data.keys.length>20)throw fail('key_unavailable');
  const map=new Map();
  for(const k of data.keys){
   const id=String(k.keyId);if(!/^\d{1,10}$/.test(id)||map.has(id)||typeof k.base64!=='string')throw fail('key_unavailable');
   const buf=base64Bytes(k.base64);if(buf.length>256)throw fail('key_unavailable');
   const key=await crypto.subtle.importKey('spki',buf,{name:'ECDSA',namedCurve:'P-256'},false,['verify']);
   map.set(id,key);
  }
  keys=map;expires=clock()+6*3600000;
 }
 return async id=>{
  if(clock()>=expires||!keys.has(id)){
    if(!loading)loading=refresh().finally(()=>{loading=null;});
    await loading;
  }
  const key=keys.get(id);if(!key||clock()>=expires)throw fail('key_unavailable');return key;
 };
}
export async function verifySsv(rawUrl,keyResolver){
 const x=readSsv(rawUrl);const key=await keyResolver(x.keyId);
 const ok=await crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},key,derEcdsaToRaw(base64Bytes(x.signature,true)),new TextEncoder().encode(x.content));
 if(!ok)throw fail('invalid_signature');return x;
}
// Store contract: issueAtomic serializes per owner and checks caps; claimAtomic atomically
// enforces global Google transaction uniqueness AND immutable ticket ownership/status.
// No memory store may be supplied to a production Worker. Round entitlement application
// must be a separate atomic verified server action (not editable client gold).
export function createAdRewardService({enabled=()=>false, fulfillmentEnabled=()=>false, releaseEligible, entitlement, store, signPermit, verify=verifySsv, resolveKey, clock=Date.now, nonce=randomOpaque, config}={}){
 const configured=()=>Number.isSafeInteger(config?.productionVersion)&&config.productionVersion>1453&&config?.rewardUnit==='6187125931'&&
   config?.rewardItem===SOLE_PURPOSE&&config?.rewardAmount===1&&config?.storeReady===true&&config?.ssvReady===true&&config?.privacyReady===true&&config?.realNetworkApproved===true;
 const active=()=>enabled()===true&&configured();
 const validAuth=a=>a?.verified===true&&plainUid(a.uid);
 async function allowed(auth,version,purpose){
   if(!active())throw fail('ads_disabled');
   if(!validAuth(auth)||version!==config.productionVersion||!await releaseEligible?.(auth,version))throw fail('release_not_approved');
   const e=await entitlement?.(auth,purpose);
   if(e?.allow!==true||e?.adFree!==false||e?.fresh!==true||e?.nonTransferable!==true)throw fail('ad_entitlement_unknown');
   return e;
 }
 return {
  async issue(auth,version,round){
   if(!round||!/^[a-f0-9]{32}$/.test(round.runId)||!/^[a-f0-9]{32}$/.test(round.lossId))throw fail('invalid_round');
   const e=await allowed(auth,version,SOLE_PURPOSE);
   if(e.runId!==round.runId||e.lossId!==round.lossId||e.nonRanked!==true||e.solo!==true||e.canContinue!==true)throw fail('round_ineligible');
   const created=clock(),n=nonce();if(!opaque(n)||!store?.issueAtomic||!signPermit)throw fail('reward_unavailable');
   const ticket={nonce:n,uid:auth.uid,runId:round.runId,lossId:round.lossId,purpose:SOLE_PURPOSE,unit:config.rewardUnit,item:config.rewardItem,amount:config.rewardAmount,
     issuedAt:created,expiresAt:created+10*60000,state:'issued',version};
   const permit=await signPermit({iss:'arena-ads-production-v1',aud:'com.fatihkoc.arena.mobile',purpose:SOLE_PURPOSE,
     jti:n,version,iat:created,exp:created+2*60000});
   if(typeof permit!=='string'||permit.length>4096||!await store.issueAtomic(ticket,{minimumSpacingMs:30000,maxDaily:10}))throw fail('reward_unavailable');
   return {ticket:n,permit,expiresAt:ticket.expiresAt};
  },
  async callback(rawUrl){
   if(fulfillmentEnabled()!==true||!configured())throw fail('ads_disabled');
   const x=await verify(rawUrl,resolveKey);
   if(x.unit!==config.rewardUnit||x.item!==config.rewardItem||x.amount!==config.rewardAmount||!NETWORKS.has(x.network))throw fail('callback_scope_mismatch');
   const t=await store.find(x.nonce);const now=clock();
   if(!t||t.purpose!==SOLE_PURPOSE||t.version!==config.productionVersion||t.unit!==x.unit||t.item!==x.item||t.amount!==x.amount||
      x.timestamp<t.issuedAt-30000||x.timestamp>t.expiresAt||x.timestamp>now+30000||now-x.timestamp>24*3600000)throw fail('ticket_invalid');
   const result=await store.claimAtomic({nonce:t.nonce,uid:t.uid,runId:t.runId,lossId:t.lossId,transaction:x.transaction,timestamp:x.timestamp});
   if(result!=='verified'&&result!=='duplicate_same')throw fail('reward_conflict');
   // Verified entitlement only. Never increments gold, currency, purchase or ranking.
   return {ok:true};
  },
  async status(auth,nonceValue){
   if(!validAuth(auth)||!opaque(nonceValue))throw fail('not_found');
   const t=await store.find(nonceValue);
   if(!t||t.uid!==auth.uid)throw fail('not_found');
   return {state:t.state==='verified'?'verified':t.state==='consumed'?'consumed':clock()>t.expiresAt?'expired':'pending',purpose:SOLE_PURPOSE};
  },
  async interstitialPermit(auth,version){
   await allowed(auth,version,'interstitial_break');
   const now=clock(),jti=nonce();if(!opaque(jti)||!store?.permitInterstitialAtomic||!signPermit)throw fail('ads_disabled');
   if(!await store.permitInterstitialAtomic(auth.uid,now,180000))throw fail('frequency_limited');
   const permit=await signPermit({iss:'arena-ads-production-v1',aud:'com.fatihkoc.arena.mobile',purpose:'interstitial_break',jti,version,iat:now,exp:now+15000});
   if(typeof permit!=='string'||permit.length>4096)throw fail('ads_disabled');
   return {permit};
  }
 };
}
