const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const p=require('../tools/arena-owner-1451.cjs');
const r=n=>fs.readFileSync(n,'utf8');
function fixtureHtml(){return r('index.html').replace(/<head>/i,'<head>\n<script>window.ARENA_PLAY=true;</script>').replace(/<\/head>/i,'<script src="arena-solo-market.js"></script><script src="arena-billing-license.js"></script></head>');}
test('unique entry and exact packed paths, no native service worker registration',()=>{
 const h=p.patchHtml(fixtureHtml());assert(p.START==='/arena-owner-1451.html');assert(!h.includes('navigator.serviceWorker.register("sw.js"'));for(const item of ['arena-owner-boot-1451.js','arena-billing-owner-1451.js','menu-owner-1451.js','ekonomi-owner-1451.js'])assert(h.includes(item)&&h.includes('arenaBuild=1451'));assert(h.includes('window.ARENA_PLAY=true'));
});
test('clears only own legacy worker/cache, leaves account storage untouched',async()=>{
 const removed=[],cache=[],window={};const own={scope:'https://localhost/',active:{scriptURL:'https://localhost/sw.js'},unregister:async()=>{removed.push('own')}}, other={scope:'https://localhost/other/',active:{scriptURL:'https://localhost/other/sw.js'},unregister:async()=>{removed.push('other')}}, mixed={scope:'https://localhost/',active:{scriptURL:'https://localhost/other.js'},unregister:async()=>{removed.push('mixed')}};
 window.caches={delete:async n=>{cache.push(n);return true}};
 const c={window,caches:window.caches,location:new URL('https://localhost/arena-owner-1451.html'),URL,navigator:{serviceWorker:{getRegistrations:async()=>[own,other,mixed]}},localStorage:new Proxy({}, {get(){throw Error('must not read storage')}})};
 vm.runInNewContext(p.bootstrap,c);await new Promise(setImmediate);assert.deepEqual(removed,['own']);assert.deepEqual(cache,['arena-20261126-telefon1']);assert.equal(window.ARENA_OWNER_BUILD.build,1451);assert.equal(Object.getOwnPropertyDescriptor(window,'ARENA_OWNER_BUILD').writable,false);
});
test('non-loopback origin does not remove any caches or workers',async()=>{
 let n=0,window={caches:{delete:async()=>n++}};vm.runInNewContext(p.bootstrap,{window,location:new URL('https://example.org/'),URL,navigator:{serviceWorker:{getRegistrations:async()=>{n++;return[]}}}});await new Promise(setImmediate);assert.equal(n,0);
});
const account='a'.repeat(64), user={uid:'fake-owner',isAnonymous:false,getIdToken:async()=> 'fixture-not-real'};
function fixture({mode='license',nativeVersion='1451',auth=true,configError=null,balanceError=false,unknown=false}={}){
 const req=[],nativeCalls=[],w={ARENA_PLAY:true,Capacitor:{isNativePlatform:()=>true,Plugins:{App:{getInfo:async()=>({id:'com.fatihkoc.arena.mobile',build:nativeVersion,version:'1.0.292'})},ArenaBilling:{listProducts:async()=>({mode,testOnly:mode==='license',checkoutEnabled:true,items:[]}),addListener:async()=>{},sync:async()=>{nativeCalls.push('sync');return{}},launch:async()=>{nativeCalls.push('launch')}}}}};
 const firebase={apps:[{}],auth:()=>({currentUser:auth?user:null,onAuthStateChanged(){}})};w.firebase=firebase;w.addEventListener=()=>{};
 const c={window:w,Capacitor:w.Capacitor,firebase,document:{readyState:'complete'},fetch:async(url,opts)=>{
  req.push({path:new URL(url).pathname,method:opts.method||'GET'});
  if(url.endsWith('/config'))return configError?{ok:false,status:configError.status,json:async()=>({error:unknown?'raw-secret-fixture':configError.code})}:{ok:true,json:async()=>({testOnly:true,publisherReady:true,checkoutEnabled:false,allowedProducts:[],accountId:account,soloEnabled:false})};
  if(balanceError)return{ok:false,status:503,json:async()=>({error:'wallet_unavailable'})};
  return {ok:true,json:async()=>({testOnly:true,gold:0,diamonds:0,continues:0,premiumUntil:0,ultraUntil:0,adFree:false})};
 },setTimeout(){},setInterval(){},clearInterval(){},Date,Math,Set,URL};
 vm.runInNewContext(p.patchBilling(r('arena-billing-license.js')),c);return {bridge:w.ArenaBillingMarket,req,nativeCalls};
}
test('read-only exact native login, positive publisher and zero balance; no receipt or checkout calls',async()=>{
 let {bridge,req,nativeCalls}=fixture();await bridge.refresh();assert.equal(bridge.diagnostic().stage,'read_only_ready');assert.equal(bridge.diagnostic().nativeBuild,'matched');assert.equal(bridge.diagnostic().publisherReady,true);assert(bridge.available());assert.deepEqual(req,[{path:'/billing/v2/config',method:'GET'},{path:'/billing/v2/balance',method:'GET'}]);assert.deepEqual(nativeCalls,[]);
});
test('wrong build, anonymous user or nonlicense mode causes no backend calls',async()=>{
 for(const [opt,stage] of [[{nativeVersion:'1447'},'native_version_mismatch'],[{auth:false},'login_required'],[{mode:'live'},'native_mode_denied']]){
 let f=fixture(opt);await f.bridge.refresh();assert.equal(f.bridge.diagnostic().stage,stage);assert.equal(f.req.length,0);assert.equal(f.bridge.available(),false);
 }
});
test('config denial/publisher errors and wallet denial have distinct sanitized states',async()=>{
 for(const [code,status,expected] of [['billing_login_required',401,'config_billing_login_required'],['license_tester_required',403,'config_license_tester_required'],['billing_not_enabled',503,'config_billing_not_enabled'],['publisher_not_ready',503,'config_publisher_not_ready']]){
 let f=fixture({configError:{code,status}});await f.bridge.refresh();assert.equal(f.bridge.diagnostic().stage,expected);assert.equal(f.bridge.diagnostic().publisherReady,false);
 }
 let f=fixture({configError:{status:503},unknown:true});await f.bridge.refresh();assert.equal(f.bridge.diagnostic().stage,'config_http_503');assert(!JSON.stringify(f.bridge.diagnostic()).includes('raw-secret-fixture'));
 f=fixture({balanceError:true});await f.bridge.refresh();assert.equal(f.bridge.diagnostic().stage,'wallet_wallet_unavailable');assert.equal(f.bridge.diagnostic().publisherReady,true);assert.equal(f.bridge.available(),false);
});
test('exact packed Market handler cannot fall through generic placeholder when owner overlay is present',()=>{
 const s=p.patchMenu(r('menu.js'));const line=s.split('\n').find(l=>l.startsWith("home.addEventListener('click'")&&l.includes("k==='market'"));
 let calls=[],cb;const w={ARENA_OWNER_BUILD:{build:1451},ARENA_PLAY:true,Ekonomi:{dukkan:()=>calls.push('shop')}};const c={window:w,Ekonomi:w.Ekonomi,home:{addEventListener(t,h){cb=h}},soon:t=>calls.push('placeholder'),alert:t=>calls.push(t)};
 vm.runInNewContext(line,c);let evt={target:{closest(s){return s==='[data-action]'?{dataset:{action:'market'}}:null}}};cb(evt);assert.deepEqual(calls,['shop']);delete w.Ekonomi;cb(evt);assert(calls[1].includes('market_ui_missing'));assert(!calls.includes('placeholder'));
 new vm.Script(p.patchEconomy(r('ekonomi.js')));
});
