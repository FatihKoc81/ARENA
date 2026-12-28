// Separate ARENA Test-only entitlement reader. NO Play credentials, wallet writes,
// payment/verify/spend routes, ads, ad callbacks, or normal Worker bindings.
const PROJECT='arena-mobile-1453';
const SOURCE='arenaMarketV2LicenseTest';
const SCHEMA='arena-test-ad-entitlement-v1';
const GOOGLE_JWKS='https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';
const ORIGINS=new Set(['https://localhost','capacitor://localhost']);
const UID=/^[A-Za-z0-9_-]{6,128}$/;
const SNAPSHOT_MS=120000;
const b64=s=>Uint8Array.from(atob(String(s).replace(/-/g,'+').replace(/_/g,'/').padEnd(Math.ceil(s.length/4)*4,'=')),c=>c.charCodeAt(0));
const decode=s=>JSON.parse(new TextDecoder().decode(b64(s)));
const int=n=>Number.isSafeInteger(n)&&n>=0;
const object=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
export async function keyForUid(uid){
 if(typeof uid!=='string'||!UID.test(uid))throw Error('invalid_uid');
 const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('arena-test-ad-entitlement-v1:'+uid));
 return 'v1:'+Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
}
function reply(origin,status,data,extra={}){
 const headers={'Cache-Control':'no-store','Vary':'Origin','X-Content-Type-Options':'nosniff',...extra};
 if(ORIGINS.has(origin)){headers['Access-Control-Allow-Origin']=origin;headers['Access-Control-Allow-Methods']='GET, OPTIONS';headers['Access-Control-Allow-Headers']='Authorization';headers['Access-Control-Max-Age']='60';}
 if(data!==null)headers['Content-Type']='application/json; charset=utf-8';
 return new Response(data===null?null:JSON.stringify(data),{status,headers});
}
function parseAllowlist(s){
 if(typeof s!=='string')return null;
 const ids=s.split(',').map(x=>x.trim());
 return ids.length>0&&ids.length<=100&&ids.every(x=>UID.test(x))?new Set(ids):null;
}
function validSnapshot(x,uid,now){
 if(!object(x)||x.schema!==SCHEMA||x.source!==SOURCE||x.testOnly!==true||x.uid!==uid||
  !['present','absent'].includes(x.observation)||typeof x.sourceRevision!=='string'||!x.sourceRevision||x.sourceRevision.length>256||
  !int(x.observedAt)||x.observedAt>now||now-x.observedAt>=SNAPSHOT_MS||
  !int(x.premiumUntil)||!int(x.ultraUntil)||typeof x.adFree!=='boolean')return null;
 const end=Math.max(x.premiumUntil,x.ultraUntil);
 if(x.adFree!==(end>x.observedAt))return null;
 if(x.observation==='absent'&&(x.adFree||end!==0))return null;
 if(x.adFree&&end<=now)return null; // stale paid proof NEVER becomes ad-eligible automatically
 const expiresAt=Math.min(x.observedAt+SNAPSHOT_MS,x.adFree?end:Number.MAX_SAFE_INTEGER);
 if(expiresAt<=now)return null;
 return {testOnly:true,verified:true,adFree:x.adFree,premiumUntil:x.premiumUntil,ultraUntil:x.ultraUntil,expiresAt};
}
async function defaultJwks(){
 const r=await fetch(GOOGLE_JWKS,{redirect:'error',signal:AbortSignal.timeout(5000)});
 if(!r.ok)throw Error('identity_unavailable');
 const j=await r.json(),match=/max-age=(\d+)/i.exec(r.headers.get('Cache-Control')||'');
 return {keys:j?.keys,maxAge:match?Number(match[1]):300};
}
async function defaultAccountLookup(token,apiKey){
 // Official end-user account lookup is read-only despite POST; no admin OAuth or
 // RTDB credentials. Discard the provider's other account fields immediately.
 const r=await fetch('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key='+encodeURIComponent(apiKey),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({idToken:token}),redirect:'error',signal:AbortSignal.timeout(5000)});
 if(r.status===400||r.status===401)return null;
 if(!r.ok)throw Error('identity_unavailable');
 const body=await r.json(),users=body?.users;
 if(!Array.isArray(users)||users.length!==1)return null;
 const u=users[0];return {uid:u?.localId,disabled:u?.disabled===true,validSince:u?.validSince};
}
// Tests inject local keys/lookup/clock only by constructing a separate module object; live export
// has a fixed official key source, fixed Firebase project, fixed endpoint and no override.
export function createWorker({fetchJwks=defaultJwks,accountLookup=defaultAccountLookup,now=Date.now}={}){
 let keys=null,keysUntil=0,keyFetchAt=0,loading=null;
 async function jwks(force=false){
  const stamp=now();
  if(keys&&stamp<keysUntil&&(!force||stamp-keyFetchAt<15000))return keys;
  if(loading)return loading;
  loading=Promise.resolve().then(fetchJwks).then(x=>{
   if(!Array.isArray(x?.keys)||x.keys.length<1||x.keys.length>100)throw Error('identity_unavailable');
   const k=x.keys.filter(v=>v?.kty==='RSA'&&typeof v.kid==='string'&&typeof v.n==='string'&&typeof v.e==='string'&&(!v.alg||v.alg==='RS256'));
   if(!k.length)throw Error('identity_unavailable');
   keys=k;keyFetchAt=now();keysUntil=keyFetchAt+1000*Math.max(60,Math.min(3600,Number(x.maxAge)||300));return k;
  }).finally(()=>{loading=null;});
  return loading;
 }
 async function identity(auth){
  if(typeof auth!=='string'||auth.length>8192)return null;
  const m=/^Bearer ([A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)$/.exec(auth);if(!m)return null;
  const [a,b,c]=m[1].split('.');
  let h,p;try{h=decode(a);p=decode(b);}catch{return null;}
  if(!object(h)||h.alg!=='RS256'||typeof h.kid!=='string'||h.kid.length>256||!object(p))return null;
  const t=Math.floor(now()/1000);
  if(p.aud!==PROJECT||p.iss!=='https://securetoken.google.com/'+PROJECT||!UID.test(typeof p.sub==='string'?p.sub:'')||
   !int(p.exp)||p.exp<=t||!int(p.iat)||p.iat>t||p.iat<t-900||p.exp>p.iat+3660||
   !int(p.auth_time)||p.auth_time>p.iat||p.firebase?.sign_in_provider!=='google.com')return null;
  let list=await jwks(),k=list.find(x=>x.kid===h.kid);
  if(!k){list=await jwks(true);k=list.find(x=>x.kid===h.kid);}if(!k)return null;
  try{
   const key=await crypto.subtle.importKey('jwk',{kty:'RSA',n:k.n,e:k.e,alg:'RS256',ext:true},{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['verify']);
   if(!await crypto.subtle.verify('RSASSA-PKCS1-v1_5',key,b64(c),new TextEncoder().encode(a+'.'+b)))return null;
  }catch{return null;}
  return {uid:p.sub,token:m[1],authTime:p.auth_time};
 }
 function hasReader(env){
  if(env.ARENA_TEST_AD_READER_MODE==='service')return typeof env.ARENA_TEST_LEDGER_READER?.fetch==='function';
  if(env.ARENA_TEST_AD_READER_MODE==='snapshot')return typeof env.ARENA_TEST_ENTITLEMENT_READS?.get==='function';
  return false;
 }
 async function readObserved(env,uid){
  // Explicitly selected private reader. No fallback to a different provider or legacy wallet.
  // No client-facing writer or credential. Service mode forwards UID ONLY, not user token.
  let timer;const key=await keyForUid(uid);
  const read=async()=>{
   if(env.ARENA_TEST_AD_READER_MODE==='service'){
    const r=await env.ARENA_TEST_LEDGER_READER.fetch(new Request('https://arena-test-ledger.internal/v1/observation',{method:'GET',headers:{'X-Arena-Test-Uid':uid}}));
    if(r.status!==200)throw Error('reader_failed');return r.json();
   }
   return env.ARENA_TEST_ENTITLEMENT_READS.get(key,'json');
  };
  try{
   const value=await Promise.race([read(),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('timeout')),5000);})]);
   return validSnapshot(value,uid,now());
  }finally{clearTimeout(timer);}
 }
 return {async fetch(request,env={}){
  const u=new URL(request.url),origin=request.headers.get('Origin')||'';
  if(origin&&!ORIGINS.has(origin))return reply('',403,{error:'server_forbidden'});
  if(u.pathname!=='/v1/ad-entitlement'||u.search)return reply(origin,404,{error:'not_found'});
  if(request.method==='OPTIONS'){
   if(request.headers.get('Access-Control-Request-Method')!=='GET')return reply(origin,405,{error:'method_not_allowed'},{Allow:'GET, OPTIONS'});
   return reply(origin,204,null);
  }
  if(request.method!=='GET')return reply(origin,405,{error:'method_not_allowed'},{Allow:'GET, OPTIONS'});
  const permitted=parseAllowlist(env.ARENA_TEST_AD_UIDS);
  const webKey=env.ARENA_TEST_FIREBASE_WEB_API_KEY;
  if(env.ARENA_TEST_AD_ENABLED!=='true'||!permitted||!hasReader(env)||typeof webKey!=='string'||!/^[A-Za-z0-9_-]{20,200}$/.test(webKey))return reply(origin,503,{error:'billing_not_enabled'});
  let auth;try{auth=await identity(request.headers.get('Authorization'));}catch{return reply(origin,502,{error:'identity_unavailable'});}
  if(!auth)return reply(origin,401,{error:'authentication'});
  const uid=auth.uid;
  if(!permitted.has(uid))return reply(origin,403,{error:'license_tester_required'});
  // Signed token alone cannot prove a currently active account. Confirm current status
  // from this user's official read-only identity record before touching the Test reader.
  let account;try{account=await accountLookup(auth.token,webKey);}catch{return reply(origin,502,{error:'identity_unavailable'});}
  if(!account||account.uid!==uid||account.disabled===true||
    !/^\d{1,14}$/.test(String(account.validSince))||!Number.isSafeInteger(Number(account.validSince))||Number(account.validSince)>auth.authTime)return reply(origin,401,{error:'authentication'});
  let entitlement;try{entitlement=await readObserved(env,uid);}catch{return reply(origin,503,{error:'wallet_unavailable'});}
  if(!entitlement)return reply(origin,503,{error:'wallet_unavailable'});
  return reply(origin,200,entitlement);
 }};
}
export default createWorker();
