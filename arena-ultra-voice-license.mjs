// Local-only server-authorized Ultra voice signaling core; no production route.
// Never trust client-writable room membership, and never store audio.
import {accountId} from "./arena-billing-server.mjs";
import {ULTRA} from "./arena-market-v2.mjs";
const MAX_TTL=300000,INVITE_TTL=60000,MAX_SIGNALS=80,MAX_SIGNAL_BYTES=18000;
const uidOK=x=>typeof x==="string"&&!["__proto__","constructor","prototype"].includes(x)&&x.length>0&&x.length<=128&&!/[.#$\[\]/\x00-\x20]/.test(x);
const idOK=x=>typeof x==="string"&&/^[a-f0-9]{32}$/.test(x);
const timeOK=x=>Number.isSafeInteger(x)&&x>0;
const result=(status,value)=>({status,result:value});
const allowedTypes=new Set(["offer","answer","ice"]);
function gate(env,uid){
 return env.ARENA_ULTRA_VOICE_LICENSE_TEST==="true" &&
  (env.ARENA_PLAY_LICENSE_TESTER_VERIFIED_UIDS||"").split(",").map(x=>x.trim()).includes(uid);
}
// The trusted adapter receives an account-bound token lookup from the
// private server ledger/token vault, not a browser or public Firebase field.
// Google Publisher must be queried fresh here; cache-only entitlement denied.
async function entitledUntil(uid,d,now){
 const v=await d.freshUltraPurchase(uid);
 if(!v||!v.testPurchase||v.externalAccountIdentifiers?.obfuscatedExternalAccountId!==await accountId(uid)||!["SUBSCRIPTION_STATE_ACTIVE","SUBSCRIPTION_STATE_IN_GRACE_PERIOD","SUBSCRIPTION_STATE_CANCELED"].includes(v.subscriptionState)||v.acknowledgementState!=="ACKNOWLEDGEMENT_STATE_ACKNOWLEDGED"||!Array.isArray(v.lineItems)||v.lineItems.length!==1)return 0;
 const item=v.lineItems[0],expiry=Date.parse(item.expiryTime||"");
 if(item.productId!==ULTRA.id||item.offerDetails?.basePlanId!==ULTRA.basePlan||!timeOK(expiry)||expiry<=now)return 0;
 return Math.min(expiry,now+MAX_TTL);
}
function expire(s,now){
 if(!s||s.revoked||s.expires<=now)return null;
 return s;
}
function peerOf(s,u){return u===s.owner?s.peer:u===s.peer?s.owner:null;}
function active(s,u,now){return expire(s,now)&&s.accepted===true&&s.consent?.[u]===true&&s.consent?.[peerOf(s,u)]===true&&!!peerOf(s,u);}
function freshId(){return [...crypto.getRandomValues(new Uint8Array(16))].map(x=>x.toString(16).padStart(2,"0")).join("");}
// Invites use an exact explicit named recipient: no public room guessing,
// no automatic acceptance; both participants must be license test subscribers.
export async function inviteVoice({uid,peer,consent},env,d,now=Date.now()){
 if(!uidOK(uid)||!uidOK(peer)||uid===peer||consent!==true||!timeOK(now)||!gate(env,uid)||!gate(env,peer))return result(403,{error:"voice_invite_denied"});
 let ownerUntil;try{ownerUntil=await entitledUntil(uid,d,now);}catch{return result(503,{error:"voice_verification_unavailable"});}
 if(ownerUntil<=now)return result(403,{error:"ultra_required"});
 const id=freshId(),expires=Math.min(ownerUntil,now+INVITE_TTL);
 const state={id,owner:uid,peer,ownerUntil,expires,accepted:false,revoked:false,consent:{[uid]:true},last:{[uid]:0,[peer]:0},signals:[]};
 try{await d.createSession(id,state);}catch{return result(503,{error:"voice_session_unavailable"});}
 return result(200,{id,expires,muted:true});
}
export async function acceptVoice({uid,id,consent},env,d,now=Date.now()){
 if(!uidOK(uid)||!idOK(id)||consent!==true||!timeOK(now)||!gate(env,uid))return result(403,{error:"voice_accept_denied"});
 let until;try{until=await entitledUntil(uid,d,now);}catch{return result(503,{error:"voice_verification_unavailable"});}
 if(until<=now)return result(403,{error:"ultra_required"});
 try{return await d.casSession(id,s=>{
  if(!expire(s,now)||s.peer!==uid||s.accepted||!gate(env,s.owner))return {next:null,value:result(403,{error:"voice_accept_denied"})};
  const next={...s,accepted:true,expires:Math.min(s.ownerUntil,until,now+MAX_TTL),consent:{...s.consent,[uid]:true}};
  return {next,value:result(200,{id,peer:s.owner,expires:next.expires,muted:true})};
 });}catch{return result(503,{error:"voice_session_unavailable"});}
}
export async function sendVoiceSignal({uid,id,to,seq,type,payload},env,d,now=Date.now()){
 if(!uidOK(uid)||!uidOK(to)||!idOK(id)||!timeOK(seq)||!allowedTypes.has(type)||typeof payload!=="string"||payload.length<1||new TextEncoder().encode(payload).length>MAX_SIGNAL_BYTES||!timeOK(now)||!gate(env,uid))return result(400,{error:"voice_signal_invalid"});
 try{return await d.casSession(id,s=>{
  if(!active(s,uid,now)||peerOf(s,uid)!==to||!gate(env,to)||s.last[uid]+1!==seq||s.signals.length>=MAX_SIGNALS)return {next:null,value:result(403,{error:"voice_signal_denied"})};
  const next={...s,last:{...s.last,[uid]:seq},signals:[...s.signals,{from:uid,to,seq,type,payload}]};
  return {next,value:result(200,{ok:true})};
 });}catch{return result(503,{error:"voice_signal_unavailable"});}
}
export async function readVoiceSignals({uid,id,after=0},env,d,now=Date.now()){
 if(!uidOK(uid)||!idOK(id)||!Number.isSafeInteger(after)||after<0||!timeOK(now)||!gate(env,uid))return result(403,{error:"voice_read_denied"});
 try{return await d.casSession(id,s=>{
  if(!active(s,uid,now)||!gate(env,peerOf(s,uid)))return {next:null,value:result(403,{error:"voice_read_denied"})};
  // Recipient-specific signaling only. No audio, no public session lists.
  return {next:null,value:result(200,{expires:s.expires,signals:s.signals.filter(m=>m.to===uid&&m.seq>after)})};
 });}catch{return result(503,{error:"voice_read_unavailable"});}
}
export async function leaveVoice({uid,id},env,d,now=Date.now()){
 if(!uidOK(uid)||!idOK(id)||!timeOK(now))return result(403,{error:"voice_leave_denied"});
 try{return await d.casSession(id,s=>{
  if(!s||!peerOf(s,uid))return {next:null,value:result(403,{error:"voice_leave_denied"})};
  return {next:{...s,revoked:true,expires:now,consent:{},signals:[]},value:result(200,{ok:true})};
 });}catch{return result(503,{error:"voice_leave_unavailable"});}
}
