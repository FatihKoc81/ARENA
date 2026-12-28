'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const ads=fs.readFileSync('packaged-tests/ads.js','utf8');
const bills=fs.readFileSync('packaged-tests/arena-billing-license.js','utf8');
test('precise eligibility, fail closed and verified entitlement distinct from checkout',()=>{
 const {reklamErisim}=require('../../ads.js');
 const w=(u,b)=>({firebase:{apps:[{}],auth:()=>({currentUser:u})},ArenaBillingLicenseTest:b});
 assert.equal(reklamErisim(w(null)).code,'account');
 assert.equal(reklamErisim(w({uid:'g',isAnonymous:true})).code,'allow');
 assert.equal(reklamErisim(w({uid:'a'},{available:()=>false})).code,'entitlement');
 assert.equal(reklamErisim(w({uid:'a'},{available:()=>true,adFree:()=>false,adEntitlement:()=> 'unknown'})).code,'entitlement');
 assert.equal(reklamErisim(w({uid:'a'},{available:()=>false,adEntitlement:()=> 'allow'})).code,'allow');
 assert.equal(reklamErisim(w({uid:'a'},{available:()=>false,adEntitlement:()=> 'ad-free'})).code,'ad-free');
});
test('actual packaged server-read entitlement is independent of checkout and cannot cross users or accept unverified/invalid wallets',async()=>{
 let u={uid:'A',getIdToken:async()=> 'fixture'}, response={testOnly:true,adFree:false,gold:1,diamonds:2,continues:0,premiumUntil:0,ultraUntil:0}; const paths=[];
 const f={apps:[{}],auth:()=>({currentUser:u,onAuthStateChanged(){}})};
 const native={listProducts:async()=>({checkoutEnabled:false}),launch(){throw Error('checkout called')},sync(){throw Error('sync called')}};
 const w={ARENA_PLAY:true,firebase:f,Capacitor:{isNativePlatform:()=>true,Plugins:{ArenaBilling:native}},addEventListener(){}};
 vm.runInNewContext(bills,{window:w,firebase:f,Capacitor:w.Capacitor,document:{readyState:'complete'},fetch:async(url,opts)=>{paths.push([url,opts.method]);return {ok:true,json:async()=>url.endsWith('/balance')?response:{testOnly:true,accountId:'Fixture'}}},Date,Number,Math,Object});
 const m=w.ArenaBillingLicenseTest;
 await m.refresh();assert.equal(m.available(),false);assert.equal(m.adEntitlement(),'allow');assert.ok(paths.every(p=>p[1]===undefined));
 response={...response,adFree:true,premiumUntil:Date.now()+60000};await m.refresh();assert.equal(m.adEntitlement(),'ad-free');
 u={uid:'B',getIdToken:async()=> 'fixture'};assert.equal(m.adEntitlement(),'unknown');
 response={...response,testOnly:false};await m.refresh();assert.equal(m.adEntitlement(),'unknown');
 response={...response,testOnly:true,adFree:undefined};await m.refresh();assert.equal(m.adEntitlement(),'unknown');
});
test('actual packaged reward entry gives a persistent notice and never requests ad or credits for all denied conditions',async()=>{
 for(const [user,lic,reason] of [[null,null,/Hesap bağlantısı/],[{uid:'A'},{available:()=>false},/Reklam hakkı/],[{uid:'A'},{available:()=>true,adFree:()=>true},/reklamsız/],[{uid:'G',isAnonymous:true},null,/gizlilik/]]){
 const els=[],calls=[],store=new Map(),node=()=>({style:{cssText:''},textContent:'',appendChild(){},setAttribute(){},remove(){}}); const doc={getElementById:()=>null,createElement:node,body:{appendChild(e){els.push(e);}}};
 const w={firebase:{apps:[{}],auth:()=>({currentUser:user})},ArenaBillingLicenseTest:lic,addEventListener(){},Capacitor:{isNativePlatform:()=>true,Plugins:{AdMob:{requestConsentInfo:async()=>({status:'NOT_REQUIRED'}),initialize(){calls.push('init')},prepareRewardVideoAd(){calls.push('request')},showRewardVideoAd(){calls.push('show')}},ArenaAdConsent:{canRequestAds:async()=>({canRequestAds:false})}}}};
 vm.runInNewContext(ads,{window:w,document:doc,localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)},Date,Promise,setTimeout,clearTimeout});
 const reward=await new Promise(r=>w.cemberReklam('odul',r));assert.equal(reward,false);assert.equal(calls.length,0);assert.ok(els.some(e=>e.id==='arenaAdUnavailableNotice'&&reason.test(e.textContent)));assert.ok(reason.test(store.get('arenaReklamSonHata')));
 }
});
