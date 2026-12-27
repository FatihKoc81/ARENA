const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
const web=path.resolve(process.env.ARENA_NEW_ROOT||path.join(__dirname,'..')), old=path.resolve(process.env.ARENA_OLD_ROOT||web);
const fixture=`<!doctype html><html lang="tr"><head><meta charset="utf-8"></head><body><div id="arPlayerName">QA</div><script src="/assets/firebase/firebase-app-compat.js"></script><script src="/assets/firebase/firebase-auth-compat.js"></script><script src="/assets/firebase/firebase-database-compat.js"></script><script>
window.ARENA_APP='arena';const params=new URLSearchParams(location.search),name=params.get('name');window.Ekonomi={ad:()=>name,altin:()=>Number(params.get('chips'))||0};localStorage.setItem('arenaMobileProgress',JSON.stringify({seviye:Number(params.get('level'))||1}));localStorage.setItem('arenaOyunPuan',JSON.stringify({bilardo:Number(params.get('score'))||0}));window.ArenaHub={defs:{bilardo:{name:'Bilardo',icon:'🎱'}},launchGame:()=>{window.bot=(window.bot||0)+1},goHome:()=>{}};
firebase.initializeApp({apiKey:'fake-demo',projectId:'demo-arena-bilardo',databaseURL:'https://demo-arena-bilardo-default-rtdb.firebaseio.com',authDomain:'demo-arena-bilardo.firebaseapp.com'});firebase.auth().useEmulator('http://127.0.0.1:19199',{disableWarnings:true});firebase.database().useEmulator('127.0.0.1',19100);window.TEST_READY=(params.get('shared')?(params.get('create')?firebase.auth().createUserWithEmailAndPassword('fixture@example.test','fixture-only-password'):firebase.auth().signInWithEmailAndPassword('fixture@example.test','fixture-only-password')):firebase.auth().signInAnonymously()).then(x=>x.user.uid);
</script><script src="/mini-oyunlar.js"></script><script src="/arena-oyunlar2.js"></script><script src="/arena-oyunlar4.js"></script><script src="/oda-kural.js"></script><script src="/eslesme.js"></script><script src="/oyun-giris-art.js"></script><script src="/oyun-giris.js"></script><script src="/oyun-odasi.js"></script></body></html>`;
const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost');if(u.pathname==='/fixture'){res.setHeader('Content-Type','text/html');return res.end(u.searchParams.get('legacy')?fixture.replace('/oyun-odasi.js','/legacy-oyun-odasi.js'):fixture)};const f=u.pathname==='/legacy-oyun-odasi.js'?path.join(old,'oyun-odasi.js'):path.resolve(web,'.'+u.pathname);if(!(f.startsWith(web+'/')||f.startsWith(old+'/'))||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.statusCode=404;return res.end('missing')};res.setHeader('Content-Type',f.endsWith('.js')?'application/javascript':f.endsWith('.css')?'text/css':f.endsWith('.webp')?'image/webp':'application/octet-stream');fs.createReadStream(f).pipe(res)});
(async()=>{await new Promise(r=>server.listen(19180,'127.0.0.1',r));const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_BINARY||undefined,args:['--no-sandbox']});
try {
const errors=[];
async function client(name,opts={}){const ctx=await browser.newContext({viewport:{width:1100,height:520}});await ctx.route('**/*',r=>{const u=new URL(r.request().url());return ['127.0.0.1','localhost'].includes(u.hostname)?r.continue():r.abort()});const p=await ctx.newPage();p.on('pageerror',e=>errors.push(name+': '+e.message));p.on('console',m=>{if(m.type()==='warning'||m.type()==='error')console.log(name,m.text().slice(0,350));if(m.type()==='warning'&&/permission_denied|PERMISSION_DENIED/.test(m.text()))errors.push(name+': '+m.text())});await p.goto('http://127.0.0.1:19180/fixture?'+new URLSearchParams({name,...opts}));const uid=await p.evaluate(()=>TEST_READY);await p.waitForFunction(()=>new Promise(ok=>{const r=firebase.database().ref('.info/connected'),fn=s=>{if(s.val()===true){r.off('value',fn);ok(true)}};r.on('value',fn)}),{},{timeout:30000});return {p,ctx,uid,name}}
async function start(c){await c.p.evaluate(()=>ArenaOyunGiris.ac('bilardo'));await c.p.getByText('Hemen Oyna',{exact:true}).click();}
async function snapshot(c){return c.p.evaluate(()=>({room:ArenaOda.tani(),game:ArenaOyunlar4.online.acik(),bot:window.bot||0,body:document.body.innerText.slice(0,500)}))}
async function matched(c){await c.p.waitForFunction(()=>{const t=ArenaOda.tani();return t.kod&&t.v?.durum==='oyunda'&&ArenaOyunlar4.online.acik()},{},{timeout:30000});return snapshot(c)}
const ghost=await client('GHOST');
await ghost.p.evaluate(async()=>{const id=firebase.auth().currentUser.uid,root=firebase.database().ref('apps/arena/salon');const k='AAAAA';await root.child('oda/'+k).set({kur:id,oyun:'bilardo',tip:'sira',acik:true,durum:'bekliyor',t:Date.now(),uye:{[id]:{ad:'GHOST',oturum:'ghost',t:Date.now(),foto:''}},koltuk:{0:id},hizli:true});await root.child('ilan/'+k).set({ad:'GHOST',foto:'',oyun:'bilardo',kisi:1,durum:'bekliyor',hizli:true,p:{o:0,s:1,c:0},t:firebase.database.ServerValue.TIMESTAMP});await root.child('oda/'+k+'/uye/'+id).remove();});
const A=await client('PLAYERA',{level:99,chips:99999,score:20000}),B=await client('PLAYERB');assert.notEqual(A.uid,B.uid);
await Promise.all([start(A),start(B)]);
// Double tap/search retries must not create another candidate.
await A.p.evaluate(()=>ArenaOda.hizli('bilardo',()=>{window.bot=(window.bot||0)+1},()=>{}));
if(process.env.ARENA_EXPECT_OLD_FAILURE==='1'){
 await new Promise(r=>setTimeout(r,14000));
 const [a,b]=await Promise.all([snapshot(A),snapshot(B)]);
 assert.ok(!(a.game&&b.game&&a.room.kod===b.room.kod),'The predecessor unexpectedly matched despite the stale listing');
 console.log('EXPECTED REGRESSION: exact predecessor failed to match independent Hemen Oyna clients with disconnected-owner listing in shared RTDB');
 return;
}
let aa,bb;try{[aa,bb]=await Promise.all([matched(A),matched(B)])}catch(e){console.error('FAIL',await snapshot(A),await snapshot(B),errors);throw e;}
assert.equal(aa.room.kod,bb.room.kod);assert.equal(aa.bot+bb.bot,0);assert.deepEqual([...Object.values(aa.room.v.koltuk)].sort(),[A.uid,B.uid].sort());
const rooms=await A.p.evaluate(()=>firebase.database().ref('apps/arena/salon/ilan').once('value').then(s=>s.val()));assert.deepEqual(Object.keys(rooms).filter(k=>k!=="AAAAA"),[aa.room.kod]);
console.log('PASS stale advertisement and highly different profiles: one room, distinct two seats, both real screens, zero bots');
// Exercise both actual host and guest reconnects, irrespective of who won the room race.
const owner=aa.room.v.kur===A.uid?A:B, guest=owner===A?B:A;
for(const c of [guest,owner]) {
 await c.p.evaluate(()=>firebase.database().goOffline());await new Promise(r=>setTimeout(r,350));
 await c.p.evaluate(()=>firebase.database().goOnline());
 await c.p.waitForFunction(()=>{const t=ArenaOda.tani();return t.v?.uye?.[firebase.auth().currentUser.uid]},{},{timeout:10000});
 const re=await snapshot(c);assert.equal(re.room.kod,aa.room.kod);assert.equal(Object.values(re.room.v.koltuk).filter(x=>x===c.uid).length,1);
 // The server must see both active members and a valid two-seat, playing advertisement after either client returns.
 await owner.p.waitForFunction(async(k)=>{const r=firebase.database().ref('apps/arena/salon');const [room,ad]=await Promise.all([r.child('oda/'+k).once('value'),r.child('ilan/'+k).once('value')]);return Object.keys(room.val()?.uye||{}).length===2&&ad.val()?.kisi===2&&ad.val()?.durum==='oyunda';},aa.room.kod,{timeout:10000});
}
console.log('RECONNECT PASS host+guest, server membership restored, two-seat advertisement valid, no orphan');
await A.ctx.close();await B.ctx.close();
// Delete only our synthetic stale listing before mixed version check (production is never touched).
await ghost.p.evaluate(()=>firebase.database().ref('apps/arena/salon/ilan/AAAAA').remove());
await ghost.ctx.close();
const C=await client('SLOW'),D=await client('READY');
await C.p.evaluate(()=>firebase.database().goOffline());
await Promise.all([start(C),start(D)]);
await new Promise(r=>setTimeout(r,10500));
assert.equal((await snapshot(C)).bot,0);assert.equal((await snapshot(D)).bot,0);
assert.match(await C.p.locator('#ooHizli').innerText(),/Sunucu bağlantısı bekleniyor/);
await C.p.evaluate(()=>firebase.database().goOnline());
const [cc,dd]=await Promise.all([matched(C),matched(D)]);
assert.equal(cc.room.kod,dd.room.kod);assert.equal(cc.bot+dd.bot,0);
assert.deepEqual(Object.values(cc.room.v.koltuk).sort(),[C.uid,D.uid].sort());
console.log('PASS simultaneous tap with one client offline 10.5s: countdown starts online, same real room');
await C.ctx.close();await D.ctx.close();
const E=await client('LEGACY',{legacy:1}),F=await client('NEW');
await Promise.all([start(E),start(F)]);
const [ee,ff]=await Promise.all([matched(E),matched(F)]);
assert.equal(ee.room.kod,ff.room.kod);assert.equal(ee.bot+ff.bot,0);
assert.deepEqual(Object.values(ee.room.v.koltuk).sort(),[E.uid,F.uid].sort());
console.log('PASS previous Test303 and candidate same room protocol (healthy queue)');
await E.ctx.close();await F.ctx.close();
const G=await client('ONEACCOUNT',{shared:1,create:1}),H=await client('ONEACCOUNT',{shared:1});
assert.equal(G.uid,H.uid);
await Promise.all([start(G),start(H)]);
await Promise.all([G.p.waitForFunction(()=>document.querySelector('#ooHizli')?.innerText.includes('Aynı hesap iki koltuğa oturamaz'),{},{timeout:10000}),H.p.waitForFunction(()=>document.querySelector('#ooHizli')?.innerText.includes('Aynı hesap iki koltuğa oturamaz'),{},{timeout:10000})]);
await Promise.all([G.p.getByText('Vazgeç',{exact:true}).click(),H.p.getByText('Vazgeç',{exact:true}).click()]);
await Promise.all([G.p.waitForFunction(()=>!document.querySelector('#ooHizli'),{},{timeout:8000}),H.p.waitForFunction(()=>!document.querySelector('#ooHizli'),{},{timeout:8000})]);
assert.equal((await snapshot(G)).bot+(await snapshot(H)).bot,0);
console.log('PASS same authenticated UID rejected with explicit actionable warning; no fake seats or bot');
await G.ctx.close();await H.ctx.close();
const K=await client('OFFLINECANCEL');await K.p.evaluate(()=>firebase.database().goOffline());
await start(K);await K.p.getByText('Vazgeç',{exact:true}).click();
await K.p.waitForFunction(()=>!document.querySelector('#ooHizli'),{},{timeout:3000});
await K.p.evaluate(()=>firebase.database().goOnline());
assert.equal((await snapshot(K)).bot,0);
console.log('PASS offline cancellation returns immediately without silently starting a bot');
await K.ctx.close();
const I=await client('LATE1'),J=await client('LATE2');
await start(I);
await I.p.waitForFunction(()=>document.querySelector('#ooHizli .hz-sn')?.textContent==='2',{},{timeout:22000});
await start(J);
const [ii,jj]=await Promise.all([matched(I),matched(J)]);
assert.equal(ii.room.kod,jj.room.kod);assert.equal(ii.bot+jj.bot,0);
console.log('PASS opponent arrives at end of countdown: actual shared match not torn down');
assert.deepEqual(errors,[]);
}finally{await browser.close();await new Promise(r=>server.close(r));}})().catch(e=>{console.error(e);process.exit(1)})
