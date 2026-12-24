import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
const source=readFileSync(new URL("../arena-billing-license.js",import.meta.url),"utf8");
const account={license:"a".repeat(64),live:"b".repeat(64)},skus=["arena_gold_1000","arena_diamonds_20","arena_premium_monthly","arena_ultra_monthly"];
function setup(mode,{checkout=true,allowed=["arena_premium_monthly"],pending=[],verifyStatus=200,solo=false}={}){
 let auth={uid:"fixture-owner",isAnonymous:false,getIdToken:async force=>{assert.equal(force,true);return "fixture.login.token";}},handler,authChange,orders=pending,verify=verifyStatus,balance=0;
 const calls=[],launches=[],dialogs=[],events={},syncCalls=[];
 const w=()=>({testOnly:mode==="license",gold:balance,diamonds:0,continues:0,premiumUntil:balance?Date.now()+60000:0,ultraUntil:0,adFree:!!balance,premium:!!balance,goldDebt:0,diamondsDebt:0,voiceAvailable:false});
 const plugin={
  listProducts:async()=>({mode,testOnly:mode==="license",checkoutEnabled:mode!=="off",items:skus.map((id,i)=>({id,price:"SDK-"+i,kind:id.includes("monthly")?"subs":"inapp"}))}),
  invalidateSession:async()=>{},addListener:async(n,f)=>{events[n]=f;},
  sync:async args=>{syncCalls.push(args);assert.equal(args.mode,mode);assert.equal(args.accountId,account[mode]);assert.equal(args.firebaseIdToken,"fixture.login.token");return {mode,accountId:account[mode],purchases:orders};},
  launch:async args=>{launches.push(args);}
 };
 const window={ARENA_PLAY:true,Capacitor:{isNativePlatform:()=>true,Plugins:{ArenaBilling:plugin}},firebase:{apps:[{}],auth:()=>({get currentUser(){return auth;},onAuthStateChanged:f=>{authChange=f;}})},Ekonomi:{sor:(title,body,ops)=>dialogs.push({title,body,ops}),altin:()=>77},addEventListener(){}};
 const ctx={window,firebase:window.firebase,Capacitor:window.Capacitor,document:{readyState:"complete"},setTimeout,crypto:{randomUUID:()=>"fixture-action"},fetch:async(url,opts)=>{
  calls.push([url,opts]);assert.equal(opts.headers.Authorization,"Bearer fixture.login.token");
  const path=url.split("/billing/")[1],expected=mode==="license"?"v2/":"live/v1/";assert.ok(path.startsWith(expected));
  const end=path.slice(expected.length),testOnly=mode==="license";
  if(end==="config")return {ok:true,json:async()=>({testOnly,checkoutEnabled:checkout,accountId:account[mode],allowedProducts:allowed,soloEnabled:solo})};
  if(end==="balance")return {ok:true,json:async()=>w()};
  if(end==="verify"||end==="subscription"){assert.deepEqual(Object.keys(JSON.parse(opts.body)).sort(),["productId","purchaseToken"]);if(verify!==200)return {ok:false,status:verify};balance=100;orders=[];return {ok:true,json:async()=>({testOnly,ok:true})};}
  if(end==="solo/state"){return {ok:true,json:async()=>({...w(),ok:true,run:null})};}
  if(end==="spend"){assert.equal(mode,"license");return {ok:true,json:async()=>w()};}throw Error(end);
 }};
 vm.runInNewContext(source,ctx);const api=window.ArenaBillingMarket;
 return {api,window,calls,launches,dialogs,syncCalls,events,setOrders:x=>orders=x,setVerify:x=>verify=x,setAuth:async u=>{auth=u;await authChange();},setCheckout:x=>checkout=x};
}
const p=(id="arena_premium_monthly",state="purchased")=>({productId:id,kind:id.includes("monthly")?"subs":"inapp",state,...(state==="purchased"?{purchaseToken:"fixture-only-receipt"}:{})});
const options=x=>x.dialogs.at(-1).ops;
test("off mode does not request network, expose checkout or change free wallet",async()=>{const x=setup("off");await x.api.refresh();assert.equal(x.api.available(),false);assert.equal(x.calls.length,0);assert.equal(x.launches.length,0);assert.equal(x.window.Ekonomi.altin(),77);assert.equal(x.api.ultraVoice(),false);});
test("license checkout retains separate mode, explicit test instrument and actual SDK price",async()=>{const x=setup("license");await x.api.refresh();x.api.open();assert.match(x.dialogs.at(-1).title,/lisans testi/);const gold=options(x).find(x=>x.t.includes("1.000 altın"));assert.match(gold.t,/SDK-0/);gold.f();assert.match(x.dialogs.at(-1).body,/TEST kartını seç/);await options(x)[0].f();assert.equal(x.launches.length,1);const a=x.launches[0];assert.equal(a.mode,"license");assert.equal(a.testCardConfirmed,true);assert.equal(a.livePurchaseConfirmed,false);assert.equal(a.accountId,account.license);assert.equal(x.window.Ekonomi.altin(),77);});
test("live only explicitly deliverable SKU, actual SDK price, explicit real confirmation, no test route",async()=>{const x=setup("live");await x.api.refresh();x.api.open();const ops=options(x);assert.ok(ops.some(x=>x.t.includes("Premium (aylık) · SDK-2")));assert.ok(!ops.some(x=>/Ultra|SDK-0|SDK-1|devam hakkı/.test(x.t)));ops.find(x=>x.t.includes("Premium")).f();assert.match(x.dialogs.at(-1).body,/Gerçek ödeme/);await options(x)[0].f();assert.equal(x.launches[0].livePurchaseConfirmed,true);assert.equal(x.launches[0].testCardConfirmed,false);assert.equal(x.launches[0].accountId,account.live);assert.ok(x.calls.every(([u])=>u.includes("/billing/live/v1/")));});
test("checkout kill still displays authoritative balance/restore, no payment launch",async()=>{const x=setup("live",{checkout:false});await x.api.refresh();x.api.open();assert.ok(!options(x).some(x=>x.t.includes("SDK-")));assert.match(x.dialogs.at(-1).body,/Satın alma şu anda kapalı/);assert.ok(options(x).some(x=>x.t.includes("geri yükle")));assert.equal(x.launches.length,0);});
test("pending payment has no verify, blocks duplicate; restore verifies only server receipt and balance",async()=>{const x=setup("live",{pending:[p("arena_premium_monthly","pending")]});await x.api.refresh();x.api.open();assert.ok(!options(x).some(x=>x.t.includes("SDK-")));assert.ok(!x.calls.some(([u])=>u.endsWith("/subscription")));x.setOrders([p()]);await x.api.refresh();x.api.open();assert.equal(x.api.adFree(),true);assert.equal(x.api.adEligibility(),"ad-free");assert.match(x.dialogs.at(-1).body,/100 altın/);assert.equal(x.window.Ekonomi.altin(),77);assert.equal(x.calls.filter(([u])=>u.endsWith("/subscription")).length,1);assert.equal(x.launches.length,0);});
test("failed receipt remains retryable, no grant or duplicate checkout; cancel does not credit",async()=>{const x=setup("live",{pending:[p()],verifyStatus:503});await x.api.refresh();x.api.open();assert.equal(x.api.adFree(),false);assert.equal(x.api.adEligibility(),"unknown");assert.match(x.dialogs.at(-1).body,/yeniden satın alma yapma/);assert.ok(!options(x).some(x=>x.t.includes("SDK-")));x.setVerify(200);await x.api.refresh();assert.equal(x.api.adFree(),true);await x.events.purchasesUpdated({mode:"live",accountId:account.live,code:1,purchases:[]});assert.equal(x.window.Ekonomi.altin(),77);assert.equal(x.launches.length,0);});
test("cross-mode or mismatched account callbacks cannot verify or expose Ultra",async()=>{const x=setup("live");await x.api.refresh();const n=x.calls.length;await x.events.purchasesUpdated({mode:"license",accountId:account.license,code:0,purchases:[p()]});await x.events.purchasesUpdated({mode:"live",accountId:"c".repeat(64),code:0,purchases:[p()]});assert.equal(x.calls.length,n);await x.events.purchasesUpdated({mode:"live",accountId:account.live,code:0,purchases:[p("arena_ultra_monthly")]});assert.equal(x.calls.filter(([u])=>u.endsWith("/subscription")).length,0);assert.equal(x.api.ultraVoice(),false);});
test("signed-out or anonymous account cannot access previous market",async()=>{const x=setup("live");await x.api.refresh();assert.equal(x.api.available(),true);await x.setAuth({uid:"guest",isAnonymous:true});assert.equal(x.api.available(),false);assert.equal(x.api.adFree(),false);});

test("verified solo entry is server-gated, mode-scoped and fresh-token-only",async()=>{const x=setup("live",{solo:true});let context;x.window.ArenaSoloMarket={open:c=>{context=c;}};await x.api.refresh();x.api.open();options(x).find(x=>x.t.includes("Güvenli tek kişilik")).f();assert.equal(context.mode,"live");assert.equal(context.valid(),true);await context.request("/solo/state");assert.ok(x.calls.at(-1)[0].endsWith("/billing/live/v1/solo/state"));await assert.rejects(()=>context.request("/spend",{}));await x.setAuth({uid:"guest",isAnonymous:true});assert.equal(context.valid(),false);await assert.rejects(()=>context.request("/solo/state"));});
