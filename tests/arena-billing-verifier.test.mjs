import {test} from 'node:test';import assert from 'node:assert/strict';import {accountId,verifyAndGrant,spendLicenseGold,readLicenseWallet} from '../arena-billing-server.mjs';
const uid="real_user",token="purchase_token_fixture_001",productId="altin100";
async function harness(overrides={}){
 let data=null,calls=0,consumeFail=false,lock=Promise.resolve(),p={purchaseState:0,consumptionState:0,quantity:1,purchaseType:0,obfuscatedExternalAccountId:await accountId(uid),productId,...overrides};
 const deps={async getPlayPurchase(){return {...p}},async walletCAS(u,h,fn){let resolve;const old=lock;lock=new Promise(r=>resolve=r);await old;try{const x=fn(data);if(x.next!==null)data=x.next;return x.value;}finally{resolve();}},async consumePlayPurchase(){calls++;if(consumeFail)throw Error("fixture timeout");p.consumptionState=1;}};
 return {p,deps,read:()=>data,calls:()=>calls,fail:v=>consumeFail=v};
}
const verify=(h,b={})=>verifyAndGrant({uid,token,productId,testOnly:true,...b},h.deps);
test("verified account-bound license receipt grants once; retries and duplicates stable",async()=>{const h=await harness(); assert.equal((await verify(h)).status,200);assert.equal((await verify(h)).status,200);assert.equal(h.read().gold,100);assert.equal(h.calls(),1);});
test("concurrent retries do not double grant",async()=>{const h=await harness();await Promise.all([verify(h),verify(h),verify(h)]);assert.equal(h.read().gold,100);});
test("consume retry survives network failure without double grant",async()=>{const h=await harness();h.fail(true);assert.equal((await verify(h)).status,503);assert.equal(h.read().gold,100);h.fail(false);assert.equal((await verify(h)).status,200);assert.equal(h.read().gold,100);});
test("wrong uid, pending, refunded, production, consumed unknown, quantity and unsupported reject",async()=>{for(const config of [{obfuscatedExternalAccountId:"wrong"},{purchaseState:2},{purchaseState:1},{purchaseType:undefined},{consumptionState:1},{quantity:2}]){const h=await harness(config);assert.notEqual((await verify(h)).status,200);assert.equal(h.read(),null);}const h=await harness();assert.notEqual((await verify(h,{productId:"premium"})).status,200);assert.notEqual((await verify(h,{testOnly:false})).status,200);assert.equal(h.read(),null);});
test("ledger failure prevents consume",async()=>{const h=await harness();h.deps.walletCAS=async()=>{throw Error("db unavailable")};assert.equal((await verify(h)).status,503);assert.equal(h.calls(),0);});

test("authoritative test spend is fixed price, concurrent, retry-safe and cannot overdraw",async()=>{
 const h=await harness();await verify(h);
 const spend=(id,item="quiz_continue_fixture")=>spendLicenseGold({uid,actionId:id,item,testOnly:true},h.deps);
 const a="same_fixture_action_id_001",b="other_fixture_action_id_002",c="third_fixture_action_id_003";
 await Promise.all([spend(a),spend(a),spend(a)]);
 assert.equal(h.read().gold,50);assert.equal((await spend(b)).status,200);assert.equal((await spend(c)).status,409);
 assert.equal((await spend("fake_stake_action_identifier","poker_stake")).status,400);
 assert.equal((await readLicenseWallet(uid,h.deps)).gold,0);
});
test("Google verified cancellation reverses once, creates debt when already spent, and next credit first repays debt",async()=>{
 const h=await harness();await verify(h);
 await spendLicenseGold({uid,actionId:"test_spend_before_refund_001",item:"quiz_continue_fixture",testOnly:true},h.deps);
 h.p.purchaseState=1;
 assert.equal((await verify(h)).status,409);
 assert.equal(h.read().gold,0);assert.equal(h.read().debt,50);
 assert.equal((await verify(h)).status,409);assert.equal(h.read().debt,50);
 h.p.purchaseState=0;h.p.consumptionState=0;
 assert.equal((await verify(h,{token:"next_license_purchase_token_002"})).status,200);
 assert.equal(h.read().debt,0);assert.equal(h.read().gold,50);
 assert.notEqual((await verify(h)).status,200);
});

