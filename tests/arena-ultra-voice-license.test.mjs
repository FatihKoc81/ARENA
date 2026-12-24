import {test} from "node:test";import assert from "node:assert/strict";
import {inviteVoice,acceptVoice,sendVoiceSignal,readVoiceSignals,leaveVoice} from "../arena-ultra-voice-license.mjs";
import {accountId} from "../arena-billing-server.mjs";
const now=Date.now(),owner="owner_fixture",peer="peer_fixture",third="third_fixture";
const env={ARENA_ULTRA_VOICE_LICENSE_TEST:"true",ARENA_PLAY_LICENSE_TESTER_VERIFIED_UIDS:[owner,peer,third].join(",")};
async function setup(){
 const records=new Map(), purchases=new Map();
 for(const uid of [owner,peer,third])purchases.set(uid,{testPurchase:{},externalAccountIdentifiers:{obfuscatedExternalAccountId:await accountId(uid)},subscriptionState:"SUBSCRIPTION_STATE_ACTIVE",acknowledgementState:"ACKNOWLEDGEMENT_STATE_ACKNOWLEDGED",lineItems:[{productId:"arena_ultra_monthly",offerDetails:{basePlanId:"monthly"},expiryTime:new Date(now+900000).toISOString()}]});
 let q=Promise.resolve();
 const d={freshUltraPurchase:async u=>purchases.get(u),createSession:async(id,s)=>{assert.ok(!records.has(id));records.set(id,structuredClone(s));},
 async casSession(id,fn){let out;const job=q.then(()=>{let a=fn(structuredClone(records.get(id)));if(a.next)records.set(id,a.next);out=a.value;});q=job.catch(()=>{});await job;return out;}};
 return {d,records,purchases};
}
test("closed default, invite requires verified owner/test subscription and consent",async()=>{const f=await setup();for(const g of [{},env])assert.equal((await inviteVoice({uid:owner,peer,consent:false},g,f.d,now)).status,403);assert.equal((await inviteVoice({uid:owner,peer,consent:true},{},f.d,now)).status,403);f.purchases.get(owner).testPurchase=undefined;assert.equal((await inviteVoice({uid:owner,peer,consent:true},env,f.d,now)).status,403);assert.equal(f.records.size,0);});
test("two-party fresh verified entitlement, explicit accept and muted default; third party denied",async()=>{
 const f=await setup();let i=await inviteVoice({uid:owner,peer,consent:true},env,f.d,now);assert.equal(i.status,200);assert.equal(i.result.muted,true);
 const id=i.result.id;
 assert.equal((await sendVoiceSignal({uid:owner,id,to:peer,seq:1,type:"offer",payload:"test"},env,f.d,now+1)).status,403);
 assert.equal((await acceptVoice({uid:third,id,consent:true},env,f.d,now+2)).status,403);
 assert.equal((await acceptVoice({uid:peer,id,consent:false},env,f.d,now+3)).status,403);
 let a=await acceptVoice({uid:peer,id,consent:true},env,f.d,now+4);assert.equal(a.status,200);assert.equal(a.result.muted,true);
 let q={uid:owner,id,to:peer,seq:1,type:"offer",payload:"fixture SDP"};
 assert.equal((await sendVoiceSignal(q,env,f.d,now+5)).status,200);
 assert.equal((await sendVoiceSignal(q,env,f.d,now+6)).status,403);
 assert.equal((await readVoiceSignals({uid:third,id},env,f.d,now+7)).status,403);
 assert.equal((await readVoiceSignals({uid:owner,id},env,f.d,now+8)).result.signals.length,0);
 assert.equal((await readVoiceSignals({uid:peer,id},env,f.d,now+9)).result.signals[0].payload,"fixture SDP");
 assert.equal((await sendVoiceSignal({...q,to:third,seq:2},env,f.d,now+10)).status,403);
 assert.equal((await sendVoiceSignal({...q,seq:2,payload:"x".repeat(18001)},env,f.d,now+11)).status,400);
 assert.equal((await leaveVoice({uid:peer,id},env,f.d,now+12)).status,200);
 assert.equal(f.records.get(id).signals.length,0);
 assert.equal((await readVoiceSignals({uid:owner,id},env,f.d,now+13)).status,403);
});
test("pending/expired/mismatched recipient rejected, session expires without renewal",async()=>{
 const f=await setup();const i=await inviteVoice({uid:owner,peer,consent:true},env,f.d,now);const id=i.result.id;
 f.purchases.get(peer).subscriptionState="SUBSCRIPTION_STATE_ON_HOLD";
 assert.equal((await acceptVoice({uid:peer,id,consent:true},env,f.d,now+1)).status,403);
 f.purchases.get(peer).subscriptionState="SUBSCRIPTION_STATE_ACTIVE";
 assert.equal((await acceptVoice({uid:peer,id,consent:true},env,f.d,now+60001)).status,403);
 const i2=await inviteVoice({uid:owner,peer,consent:true},env,f.d,now);
 assert.equal((await acceptVoice({uid:peer,id:i2.result.id,consent:true},env,f.d,now+1)).status,200);
 assert.equal((await readVoiceSignals({uid:owner,id:i2.result.id},env,f.d,now+300001)).status,403);
});

