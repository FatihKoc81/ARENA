import {test} from "node:test";import assert from "node:assert/strict";import worker from "../worker.js";
for (const path of ["/billing/config","/billing/verify","/billing/balance","/billing/spend","/billing/v2/config","/billing/v2/balance","/billing/v2/verify","/billing/v2/spend","/billing/v2/subscription","/billing/v2/preflight"]) {
  test("closed by default: "+path,async()=>{const response=await worker.fetch(new Request("https://test.fixture"+path),{});assert.equal(response.status,503);assert.equal((await response.json()).error,"billing_not_enabled");});
  test("authenticated license tester required: "+path,async()=>{const response=await worker.fetch(new Request("https://test.fixture"+path),{ARENA_PLAY_BILLING_LICENSE_TEST:"true"});assert.equal(response.status,401);});
}

