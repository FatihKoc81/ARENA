const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
const web=path.resolve(process.env.ARENA_NEW_ROOT||path.join(__dirname,'..'));
const fixture=`<!doctype html><html lang="tr"><head><meta charset="utf-8"></head><body><div id="arPlayerName">QA</div><script src="/assets/firebase/firebase-app-compat.js"></script><script src="/assets/firebase/firebase-auth-compat.js"></script><script src="/assets/firebase/firebase-database-compat.js"></script><script>
window.ARENA_APP='arena';const name=new URLSearchParams(location.search).get('name');window.Ekonomi={ad:()=>name,altin:()=>0};window.ArenaHub={defs:{bilardo:{name:'Bilardo',icon:'🎱'}},launchGame:()=>{window.bot=(window.bot||0)+1},goHome:()=>{}};
firebase.initializeApp({apiKey:'fake-demo',projectId:'demo-arena-bilardo',databaseURL:'https://demo-arena-bilardo-default-rtdb.firebaseio.com',authDomain:'demo-arena-bilardo.firebaseapp.com'});firebase.auth().useEmulator('http://127.0.0.1:19199',{disableWarnings:true});firebase.database().useEmulator('127.0.0.1',19100);window.TEST_READY=firebase.auth().signInAnonymously().then(x=>x.user.uid);
</script><script src="/mini-oyunlar.js"></script><script src="/arena-oyunlar2.js"></script><script src="/arena-oyunlar4.js"></script><script src="/oda-kural.js"></script><script src="/eslesme.js"></script><script src="/oyun-giris-art.js"></script><script src="/oyun-giris.js"></script><script src="/oyun-odasi.js"></script></body></html>`;
const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost');if(u.pathname==='/fixture'){res.setHeader('Content-Type','text/html');return res.end(fixture)};const f=path.resolve(web,'.'+u.pathname);if(!f.startsWith(web+'/')||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.statusCode=404;return res.end('missing')};res.setHeader('Content-Type',f.endsWith('.js')?'application/javascript':f.endsWith('.css')?'text/css':f.endsWith('.webp')?'image/webp':'application/octet-stream');fs.createReadStream(f).pipe(res)});
(async()=>{await new Promise(r=>server.listen(19180,'127.0.0.1',r));const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_BINARY||undefined,args:['--no-sandbox']});
try {
const errors=[];
async function client(name){const ctx=await browser.newContext({viewport:{width:1100,height:520}});await ctx.route('**/*',r=>{const u=new URL(r.request().url());return ['127.0.0.1','localhost'].includes(u.hostname)?r.continue():r.abort()});const p=await ctx.newPage();p.on('pageerror',e=>errors.push(name+': '+e.message));p.on('console',m=>{if(m.type()==='warning'||m.type()==='error')console.log(name,m.text().slice(0,350));if(m.type()==='warning'&&/permission_denied|PERMISSION_DENIED/.test(m.text()))errors.push(name+': '+m.text())});await p.goto('http://127.0.0.1:19180/fixture?name='+name);const uid=await p.evaluate(()=>TEST_READY);await p.waitForFunction(()=>new Promise(ok=>{const r=firebase.database().ref('.info/connected'),fn=s=>{if(s.val()===true){r.off('value',fn);ok(true)}};r.on('value',fn)}),{},{timeout:30000});return {p,ctx,uid,name}}
async function start(c){await c.p.evaluate(()=>ArenaOyunGiris.ac('bilardo'));await c.p.getByText('Hemen Oyna',{exact:true}).click();}
async function snapshot(c){return c.p.evaluate(()=>({room:ArenaOda.tani(),game:ArenaOyunlar4.online.acik(),bot:window.bot||0,body:document.body.innerText.slice(0,500)}))}
async function matched(c){await c.p.waitForFunction(()=>{const t=ArenaOda.tani();return t.kod&&t.v?.durum==='oyunda'&&ArenaOyunlar4.online.acik()},{},{timeout:14000});return snapshot(c)}
const A=await client('PLAYERA'),B=await client('PLAYERB');assert.notEqual(A.uid,B.uid);
await Promise.all([start(A),start(B)]);
// Double tap/search retries must not create another candidate.
await A.p.evaluate(()=>ArenaOda.hizli('bilardo',()=>{window.bot=(window.bot||0)+1},()=>{}));
let aa,bb;try{[aa,bb]=await Promise.all([matched(A),matched(B)])}catch(e){console.error('FAIL',await snapshot(A),await snapshot(B),errors);throw e;}
assert.equal(aa.room.kod,bb.room.kod);assert.equal(aa.bot+bb.bot,0);assert.deepEqual([...Object.values(aa.room.v.koltuk)].sort(),[A.uid,B.uid].sort());
const rooms=await A.p.evaluate(()=>firebase.database().ref('apps/arena/salon/ilan').once('value').then(s=>s.val()));assert.deepEqual(Object.keys(rooms),[aa.room.kod]);
console.log('MATCH',aa.room.kod,'seats',aa.room.v.koltuk,'game',aa.game,bb.game);
await B.p.evaluate(()=>firebase.database().goOffline());await new Promise(r=>setTimeout(r,250));await B.p.evaluate(()=>firebase.database().goOnline());
await B.p.waitForFunction(()=>{const t=ArenaOda.tani();return t.v?.uye?.[firebase.auth().currentUser.uid]},{},{timeout:10000});
const re=await snapshot(B);assert.equal(re.room.kod,aa.room.kod);assert.equal(Object.values(re.room.v.koltuk).filter(x=>x===B.uid).length,1);
console.log('RECONNECT PASS, no orphan');assert.deepEqual(errors,[]);
}finally{await browser.close();await new Promise(r=>server.close(r));}})().catch(e=>{console.error(e);process.exit(1)})
