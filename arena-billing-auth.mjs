// Strict billing identity; legacy notification auth behavior is deliberately unchanged.
const UID=/^[A-Za-z0-9_-]{6,128}$/;
const allowedProvider=new Set(["google.com","phone","password"]);
const decode=s=>JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g,"+").replace(/_/g,"/").padEnd(Math.ceil(s.length/4)*4,"=")),c=>c.charCodeAt(0))));
export async function billingIdentity(token,{verifySignedToken,apiKey,projectId,fetchImpl=fetch,now=Date.now()}={}){
 if(typeof token!=="string"||token.length>8192||!/^[-_A-Za-z0-9]+\.[-_A-Za-z0-9]+\.[-_A-Za-z0-9]+$/.test(token)||!apiKey||!projectId)return null;
 try{
  // No fallback to unverified JWT claims or alternate Firebase project.
  const uid=await verifySignedToken(token);if(typeof uid!=="string"||!UID.test(uid))return null;
  const p=decode(token.split(".")[1]),t=Math.floor(now/1000),provider=p.firebase?.sign_in_provider;
  if(p.sub!==uid||p.aud!==projectId||p.iss!=="https://securetoken.google.com/"+projectId||
   !Number.isSafeInteger(p.exp)||p.exp<=t||!Number.isSafeInteger(p.iat)||p.iat>t+30||p.iat<t-3600||
   !Number.isSafeInteger(p.auth_time)||p.auth_time>t+30||p.auth_time>p.iat+30||!allowedProvider.has(provider))return null;
  // The signed token alone cannot tell whether account access was recently revoked/disabled.
  const r=await fetchImpl("https://identitytoolkit.googleapis.com/v1/accounts:lookup?key="+encodeURIComponent(apiKey),
   {method:"POST",headers:{"Content-Type":"application/json",Referer:"https://arenagame.com.tr/"},body:JSON.stringify({idToken:token}),redirect:"error",signal:AbortSignal.timeout(10000)});
  if(!r.ok)return null;const body=await r.json(),users=body?.users;
  if(!Array.isArray(users)||users.length!==1||users[0].localId!==uid||users[0].disabled===true)return null;
  const since=users[0].validSince;
  if(since!==undefined&&(!/^\d{1,14}$/.test(String(since))||!Number.isSafeInteger(Number(since))||Number(since)>p.auth_time))return null;
  return {uid,provider,issuedAt:p.iat};
 }catch{return null;}
}
export function bearerBillingToken(request){const h=request.headers.get("Authorization")||"";return /^Bearer ([-_A-Za-z0-9]+\.[-_A-Za-z0-9]+\.[-_A-Za-z0-9]+)$/.exec(h)?.[1]??null;}
