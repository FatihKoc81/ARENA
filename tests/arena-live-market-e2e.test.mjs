import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
import {serveLiveBilling} from "../arena-billing-live-routes.mjs";
import {liveAccountId} from "../arena-market-v3.mjs";
import {SOLO_QUESTIONS} from "../arena-solo-milyoner-questions.mjs";
const market=readFileSync(new URL("../arena-billing-license.js",import.meta.url),"utf8"),solo=readFileSync(new URL("../arena-solo-market.js",import.meta.url),"utf8"),uid="fixture_owner",token="fixture_only_purchase_token_123",productId="arena_gold_1000";
async function waitFor(f,label){for(let i=0;i<300;i++){if(f())return;await new Promise(r=>setTimeout(r,2));}throw Error(label);}
test("actual market WebView logic + actual live route/core: synthetic verified receipt -> isolated balance -> explicit solo exchange -> server loss -> one continuation despite lost response",async()=>{
 let account=await liveAccountId(uid),wallet=null,claim=null,consumed=0,drop=true,launches=0;
 let adapter={mode:"live",billingHealth:async()=>({publisherReady:false,dbReady:true,reconciliationFresh:false}),getClaim:async()=>claim,claimToken:async(h,m,t)=>{assert.equal(t,token);claim=claim??m;return true;},markSettled:async()=>true,getPlayPurchase:async(p,t)=>{assert.equal(p,productId);assert.equal(t,token);return {purchaseState:0,consumptionState:consumed?1:0,productId,quantity:1,obfuscatedExternalAccountId:account,orderId:"GPA.1234-5678-1234-56789"};},consumePlayPurchase:async()=>{consumed++;},walletCAS:async(u,h,f)=>{assert.equal(u,uid);let v=f(wallet);if(v.next!==null)wallet=v.next;return v.value;}};
 const env={ARENA_MARKET_V3_LIVE_FULFILLMENT:"true"},events={},dialogs=[],continueBodies=[];
 const native={listProducts:async()=>({mode:"live",testOnly:false,checkoutEnabled:true,items:[{id:productId,kind:"inapp",price:"SDK"}]}),invalidateSession:async()=>{},addListener:async(n,f)=>{events[n]=f;},sync:async()=>({mode:"live",accountId:account,purchases:consumed?[]:[{productId,kind:"inapp",state:"purchased",purchaseToken:token}]}),launch:async()=>{launches++;}};
 const user={uid,isAnonymous:false,getIdToken:async force=>{assert.equal(force,true);return "fixture.login.token";}};
 const window={ARENA_PLAY:true,Capacitor:{isNativePlatform:()=>true,Plugins:{ArenaBilling:native}},firebase:{apps:[{}],auth:()=>({currentUser:user,onAuthStateChanged(){}})},Ekonomi:{altin:()=>77,sor:(title,body,ops)=>dialogs.push({title,body,ops})},addEventListener(){}};
 const context={window,firebase:window.firebase,Capacitor:window.Capacitor,document:{readyState:"complete"},setTimeout,crypto:globalThis.crypto,fetch:async(url,opts)=>{
  assert.equal(opts.headers.Authorization,"Bearer fixture.login.token");let r=await serveLiveBilling(new Request(url,opts),env,{uid,adapter});
  if(url.endsWith("/solo/continue")){continueBodies.push(JSON.parse(opts.body));if(drop&&r.status===200){drop=false;throw Error("simulated dropped response after durable debit");}}
  return new Response(JSON.stringify(r.result),{status:r.status});
 }};
 vm.runInNewContext(solo,context);vm.runInNewContext(market,context);const api=window.ArenaBillingMarket;await api.refresh();
 assert.equal(wallet.gold,1000);assert.equal(consumed,1);assert.equal(launches,0);api.open();const last=()=>dialogs.at(-1),click=s=>{const o=last().ops.find(o=>o.t===s||o.t.startsWith(s));assert.ok(o,s+" missing: "+last().ops.map(x=>x.t));o.f();};
 assert.equal(last().ops.some(x=>x.t.includes("SDK")),false);click("Milyoner · Güvenli tek kişilik");await waitFor(()=>last().ops.some(x=>x.t==="Ücretsiz başla"),"solo start");
 click("Güvenli devam hakları");click("5 devam hakkı · 200 altın");click("Onayla");await waitFor(()=>wallet.continues===5&&last().ops.some(x=>x.t==="Ücretsiz başla"),"exchange");
 assert.equal(wallet.gold,800);click("Ücretsiz başla");await waitFor(()=>wallet.soloRun&&last().ops.some(x=>/^A\./.test(x.t)),"question");
 for(let i=0;i<3;i++){
  let r=wallet.soloRun,q=SOLO_QUESTIONS[r.order[r.cursor]],wrong=(q.answer+1)%4;click("ABCD"[wrong]+". ");await waitFor(()=>wallet.soloRun.cursor===i+1&&(i===2?last().ops.some(x=>x.t==="1 devam hakkı kullan"):last().ops.some(x=>/^A\./.test(x.t))),"server incorrect answer");
 }
 assert.equal(wallet.soloRun.phase,"lost");assert.equal(wallet.soloRun.lives,0);assert.equal(wallet.continues,5);
 click("1 devam hakkı kullan");click("Onayla");await waitFor(()=>last().ops.some(x=>x.t==="Aynı isteği yeniden dene"),"pending after lost response");assert.equal(wallet.continues,4);
 click("Aynı isteği yeniden dene");await waitFor(()=>last().ops.some(x=>/^A\./.test(x.t)),"restored continuation");
 assert.equal(continueBodies.length,2);assert.equal(continueBodies[0].actionId,continueBodies[1].actionId);assert.equal(wallet.continues,4);assert.equal(wallet.soloRun.lives,3);assert.equal(window.Ekonomi.altin(),77);assert.equal(launches,0);
});
