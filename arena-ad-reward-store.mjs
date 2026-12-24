// Isolated Firebase REST ETag store for future ad SSV tickets. No deployment/rules changes.
// Two/three ordered CAS markers are crash-safe: immutable tx and round-loss ownership
// are claimed before verifying ticket. A retry with identical binding resumes; conflicts never grant.
const ROOT='arenaAdRewardsPrivateV1',DAY=86400000;
const opaque=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{43}$/.test(x);
const uidOk=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(x);
const hex=x=>typeof x==='string'&&/^[a-f0-9]{32}$/.test(x);
const txn=x=>typeof x==='string'&&/^[a-f0-9]{24,64}$/.test(x);
const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const integer=x=>Number.isSafeInteger(x)&&x>=0;
const hexDigest=async x=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(x))),b=>b.toString(16).padStart(2,'0')).join('');
const same=(a,b)=>a?.nonce===b.nonce&&a.uid===b.uid&&a.runId===b.runId&&a.lossId===b.lossId&&a.transaction===b.transaction;
function validTicket(t){return obj(t)&&opaque(t.nonce)&&uidOk(t.uid)&&hex(t.runId)&&hex(t.lossId)&&t.purpose==='solo_continue'&&t.unit==='6187125931'&&t.item==='solo_continue'&&t.amount===1&&integer(t.issuedAt)&&integer(t.expiresAt)&&t.expiresAt===t.issuedAt+600000&&Number.isSafeInteger(t.version)&&['issued','verified','consumed'].includes(t.state);}
export function createRewardRtdbStore({enabled=false,databaseUrl,adminToken,fetcher=fetch,clock=Date.now,requestBudget=30}={}){
 if(enabled!==true)throw Error('reward_store_disabled');
 const u=new URL(databaseUrl);
 if(u.protocol!=='https:'||u.port||u.username||u.password||u.pathname!=='/'||u.search||u.hash||!(/^[a-z0-9-]+\.firebaseio\.com$|^[a-z0-9-]+(?:\.[a-z0-9-]+)?\.firebasedatabase\.app$/i.test(u.hostname)))throw Error('reward_db_invalid');
 if(typeof adminToken!=='string'||!adminToken||adminToken.length>8192||!Number.isInteger(requestBudget)||requestBudget<5||requestBudget>40)throw Error('reward_db_auth');
 let requests=0;
 const headers={Authorization:'Bearer '+adminToken};
 async function req(path,init={}){
  if(++requests>requestBudget)throw Error('reward_db_budget');
  if(!path.startsWith(ROOT+'/')||!/^arenaAdRewardsPrivateV1\/[A-Za-z0-9_/-]+$/.test(path))throw Error('reward_db_path');
  return fetcher(u.origin+'/'+path+'.json',{...init,headers:{...headers,...init.headers},redirect:'error',signal:AbortSignal.timeout(8000)});
 }
 async function body(r){if(Number(r.headers?.get('content-length')||0)>100000)throw Error('reward_db_bound');const s=await r.text();if(s.length>100000)throw Error('reward_db_bound');return JSON.parse(s);}
 async function get(path){const r=await req(path);if(!r.ok)throw Error('reward_db_read');return body(r);}
 async function cas(path,update){
   for(let i=0;i<3;i++){
    const r=await req(path,{headers:{'X-Firebase-ETag':'true'}}),tag=r.headers?.get('etag');
    if(!r.ok||!tag)throw Error('reward_db_etag');
    const old=await body(r),x=update(old);if(!x.write)return x.result;
    const value=JSON.stringify(x.next);if(value.length>95000)throw Error('reward_db_bound');
    const w=await req(path,{method:'PUT',headers:{'Content-Type':'application/json','If-Match':tag},body:value});
    if(w.ok)return x.result;if(w.status!==412)throw Error('reward_db_write');
   }throw Error('reward_db_contention');
 }
 const userPath=async uid=>ROOT+'/users/'+await hexDigest('arena-ads-user-v1:'+uid);
 const ticketPath=n=>ROOT+'/tickets/'+n;
 const lossPath=async t=>ROOT+'/losses/'+await hexDigest('arena-ads-loss-v1:'+t.uid+':'+t.runId+':'+t.lossId);
 function userState(old,now){
   if(old!==null&&(!obj(old)||old.v!==1||!integer(old.day)||!integer(old.count)||!integer(old.lastIssued)||!integer(old.lastInterstitial)||!obj(old.losses)||Object.keys(old.losses).length>80))throw Error('reward_db_state');
   let row=old||{v:1,day:Math.floor(now/DAY),count:0,lastIssued:0,lastInterstitial:0,losses:{}};
   const day=Math.floor(now/DAY),losses={};
   for(const [k,v] of Object.entries(row.losses)){if(!/^[a-f0-9]{64}$/.test(k)||!integer(v))throw Error('reward_db_state');if(now-v<2*DAY)losses[k]=v;}
   return {...row,day,count:row.day===day?row.count:0,losses};
 }
 async function claimMarker(path,binding){
  return cas(path,old=>{
   if(old!==null)return {write:false,result:same(old,binding)};
   return {write:true,next:{v:1,...binding,createdAt:clock()},result:true};
  });
 }
 return {
  async issueAtomic(t,{minimumSpacingMs,maxDaily}){
   if(!validTicket(t)||t.state!=='issued'||t.issuedAt!==clock()&&Math.abs(t.issuedAt-clock())>5000||minimumSpacingMs<30000||maxDaily>10)return false;
   const lp=await lossPath(t);if(await get(lp)!==null)return false;
   const p=await userPath(t.uid),lock=await hexDigest(t.runId+':'+t.lossId);
   const reserved=await cas(p,old=>{
    const row=userState(old,t.issuedAt);
    if(row.count>=maxDaily||t.issuedAt-row.lastIssued<minimumSpacingMs||row.losses[lock]&&t.issuedAt-row.losses[lock]<600000)return {write:false,result:false};
    if(Object.keys(row.losses).length>=80)return {write:false,result:false};
    return {write:true,next:{...row,count:row.count+1,lastIssued:t.issuedAt,losses:{...row.losses,[lock]:t.issuedAt}},result:true};
   });
   if(!reserved)return false;
   return cas(ticketPath(t.nonce),old=>({write:old===null,next:t,result:old===null}));
  },
  async find(n){if(!opaque(n))return null;const t=await get(ticketPath(n));if(t===null)return null;if(!validTicket(t)||t.nonce!==n)throw Error('reward_ticket_invalid');return t;},
  async claimAtomic(b){
    if(!opaque(b.nonce)||!uidOk(b.uid)||!hex(b.runId)||!hex(b.lossId)||!txn(b.transaction)||!integer(b.timestamp))return 'conflict';
    const t=await this.find(b.nonce);
    if(!t||t.uid!==b.uid||t.runId!==b.runId||t.lossId!==b.lossId)return 'conflict';
    if(t.state!=='issued')return same(t,b)?'duplicate_same':'conflict';
    // A single rewarded event can never authorize more than one loss, even after retry/crash.
    if(!await claimMarker(ROOT+'/transactions/'+b.transaction,b))return 'conflict';
    if(!await claimMarker(await lossPath(b),b))return 'conflict';
    return cas(ticketPath(b.nonce),old=>{
      if(!validTicket(old)||old.uid!==b.uid||old.runId!==b.runId||old.lossId!==b.lossId)return {write:false,result:'conflict'};
      if(old.state!=='issued')return {write:false,result:same(old,b)?'duplicate_same':'conflict'};
      return {write:true,next:{...old,state:'verified',transaction:b.transaction,rewardedAt:b.timestamp,verifiedAt:clock()},result:'verified'};
    });
  },
  async permitInterstitialAtomic(uid,now,spacing){
    if(!uidOk(uid)||!integer(now)||spacing<180000)return false;
    return cas(await userPath(uid),old=>{
     const row=userState(old,now);
     if(row.lastInterstitial&&now-row.lastInterstitial<spacing)return {write:false,result:false};
     return {write:true,next:{...row,lastInterstitial:now},result:true};
    });
  }
 };
}
