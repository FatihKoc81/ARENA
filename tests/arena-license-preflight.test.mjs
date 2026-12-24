import {test} from "node:test";
import assert from "node:assert/strict";
import {checkoutArmed,checkoutPreflight,accountId,serveBilling} from "../arena-billing-server.mjs";
const uid="owner_fixture";
const gate={ARENA_PLAY_BILLING_LICENSE_TEST:"true",ARENA_MARKET_V2_LICENSE_TEST:"true",ARENA_PLAY_BILLING_CHECKOUT_ARMED:"true",ARENA_PLAY_BILLING_SERVICE_ACCOUNT:"fixture-only",ARENA_PLAY_BILLING_LICENSE_UIDS:uid,ARENA_PLAY_LICENSE_TESTER_VERIFIED_UIDS:uid,ARENA_PLAY_BILLING_LICENSE_TEST_PRODUCTS:"arena_gold_1000,arena_premium_monthly"};
test("each independently required flag fails closed, wrong owner UID blocked",async()=>{
 for(const key of Object.keys(gate)){
  const env={...gate};delete env[key];
  assert.equal(checkoutArmed(env,uid),false,key);
  assert.equal((await checkoutPreflight(env,uid,"arena_gold_1000")).status,403);
 }
 assert.equal((await checkoutPreflight(gate,"unauthorized","arena_gold_1000")).status,403);
});
test("eligible owner preflight binds product/uid with no wallet and blocks Ultra/unlisted",async()=>{
 const good=await checkoutPreflight(gate,uid,"arena_gold_1000");
 assert.deepEqual(good,{status:200,result:{testOnly:true,checkoutEnabled:true,accountId:await accountId(uid),productId:"arena_gold_1000"}});
 for(const id of ["arena_ultra_monthly","fraud","constructor",null])assert.equal((await checkoutPreflight(gate,uid,id)).status,403);
 assert.equal((await checkoutPreflight(gate,uid,"arena_premium_monthly")).status,200);
});
test("actual server handler gate and malformed payload",async()=>{
 const req=body=>new Request("https://test.fixture/billing/v2/preflight",{method:"POST",body});
 const ctx={uid};
 assert.equal((await serveBilling(req(JSON.stringify({productId:"arena_gold_1000"})),gate,ctx)).status,200);
 assert.equal((await serveBilling(req("not json"),gate,ctx)).status,400);
 assert.equal((await serveBilling(req("x".repeat(513)),gate,ctx)).status,413);
 assert.equal((await serveBilling(req(JSON.stringify({productId:"arena_gold_1000"})),{...gate,ARENA_PLAY_BILLING_CHECKOUT_ARMED:"false"},ctx)).status,403);
});


test("staged no-charge owner only explicitly allowlisted SKU, no default or Ultra",async()=>{const env={...gate,ARENA_PLAY_BILLING_LICENSE_TEST_PRODUCTS:"arena_gold_1000,arena_ultra_monthly,fraud"};assert.equal((await checkoutPreflight(env,uid,"arena_gold_1000")).status,200);assert.equal((await checkoutPreflight(env,uid,"arena_premium_monthly")).status,403);assert.equal((await checkoutPreflight(env,uid,"arena_ultra_monthly")).status,403);const r=await serveBilling(new Request("https://fixture.test/billing/v2/config"),env,{uid});assert.deepEqual(r.result.allowedProducts,["arena_gold_1000"]);assert.equal(checkoutArmed({...gate,ARENA_PLAY_BILLING_LICENSE_TEST_PRODUCTS:""},uid),false);});
