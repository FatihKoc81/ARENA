const {chromium}=require('playwright'),fs=require('node:fs'),http=require('node:http'),path=require('node:path'),assert=require('node:assert/strict');
const roots={old:path.resolve(process.env.ARENA_OLD_ROOT),next:path.resolve(process.env.ARENA_NEW_ROOT)},removed=['blokbulmaca','halkalar'];
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.svg':'image/svg+xml','.png':'image/png','.json':'application/json'};
const server=http.createServer((req,res)=>{let u=new URL(req.url,'http://localhost'),match=/^\/(old|next)\/(.*)$/.exec(decodeURIComponent(u.pathname));if(!match)return res.writeHead(404).end();const root=roots[match[1]],f=path.resolve(root,match[2]);if(!f.startsWith(root+'/')||!fs.existsSync(f)||!fs.statSync(f).isFile())return res.writeHead(404).end();res.setHeader('content-type',mime[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(res)});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_BINARY||undefined,args:['--no-sandbox']});try{
const history={arenaBlokRekor:'1830',arenaHalka2Seviye:'74',arenaHalka2Rekor:'73',arenaHalka2Guc:'{"ipucu":3}',arenaZorluk_blokbulmaca:'3',arenaZorluk_halkalar:'4'};
async function load(which){const p=await browser.newPage({viewport:{width:393,height:873},isMobile:true,hasTouch:true,serviceWorkers:'block'});await p.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());await p.addInitScript(hist=>{for(const [k,v] of Object.entries(hist))if(localStorage.getItem(k)===null)localStorage.setItem(k,v);localStorage.setItem('azSonOyun','halkalar');localStorage.setItem('arenaOdaDavetler',JSON.stringify([{kod:'OLDAA',oyun:'halkalar',ad:'OLDH',t:Date.now()},{kod:'OLDBB',oyun:'blokbulmaca',ad:'OLDW',t:Date.now()},{kod:'NEWCC',oyun:'bilardo',ad:'LIVE',t:Date.now()}]));},history);await p.goto(origin+'/'+which+'/index.html',{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>document.readyState==='complete'&&window.ArenaHub&&window.ArenaOda&&window.ArenaOyunGiris&&window.ArenaMiniOyunlar&&window.ArenaZorluk&&document.querySelector('[data-az-oyun="tetrisPro"]'),{},{timeout:30000});return p}
async function snapshot(p){return p.evaluate(()=>({active:ArenaHub.oyunlar(),defs:Object.keys(ArenaHub.defs),categories:ArenaHub.cats.map(c=>({id:c.id,games:c.games.slice()})),cards:[...document.querySelectorAll('[data-az-oyun]')].map(e=>e.dataset.azOyun),mini:ArenaMiniOyunlar.liste(),rooms:ArenaOda.oyunlar().map(o=>o.id)}))}
const old=await load('old');const before=await snapshot(old);await old.close();for(const id of removed)assert(!before.active.includes(id)&&!before.cards.includes(id)&&!before.rooms.includes(id)&&!before.mini.includes(id),id+' predecessor expected retired');assert.equal(before.active.length,30);
const p=await load('next');const after=await snapshot(p);
for(const k of ['active','defs','cards','mini','rooms','categories'])assert.deepEqual(after[k],before[k],'No unrelated active/order/registration change: '+k);
assert.equal(after.active.length,30);assert.equal(new Set(after.cards).size,30);
for(const id of removed){
 const rejected=await p.evaluate(id=>({launch:ArenaHub.launchGame(id),direct:ArenaOyunAc(id),entry:ArenaOyunGiris.ac(id),entryVar:ArenaOyunGiris.var(id),mini:ArenaMiniOyunlar.ac(id),miniVar:ArenaMiniOyunlar.varMi(id),room:ArenaOda.ac(id),create:ArenaOda.kurKod(id),fast:ArenaOda.hizli(id),invite:ArenaOda.davetGeldi({oyun:id,kod:'ABCDE'}),inviteOpen:ArenaOda.davetAc({oyun:id,kod:'ABCDE'}),difficulty:ArenaZorluk.var(id),reRegister:ArenaOyunlar2.ekle(id,{ad:'should not exist'},()=>{},()=>{}),duelRegister:Arena.kaydet(id,{ad:'should not exist'}),tankDirect:ArenaTankBattleCity.ac(id)}),id);
 for(const [k,v] of Object.entries(rejected))assert.equal(v,false,id+' '+k);
 assert.equal(await p.evaluate(()=>typeof window.ArenaHalkalar?.oyna), 'undefined');
}
const saved=await p.evaluate(hist=>Object.fromEntries(Object.keys(hist).map(k=>[k,localStorage.getItem(k)])),history);
assert.deepEqual(saved,history,'historical scores, levels, powers and settings must not be erased');
await p.evaluate(()=>ArenaOda.davetler());
assert.equal(await p.locator('[data-kod=OLDAA]').count(),0);assert.equal(await p.locator('[data-kod=OLDBB]').count(),0);assert.equal(await p.locator('[data-kod=NEWCC]').count(),1);
assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('arenaOdaDavetler')).length),3,'Legacy invite records retained, hidden only');
await p.evaluate(()=>ArenaOda.kapat());
for(const [id,title] of [['bilardo','Bilardo'],['renkYolu','Renk Yolu'],['ipUstasi','İp Ustası'],['blokKaydir','SlideKey']]){
 await p.evaluate(id=>document.querySelector('[data-az-oyun="'+id+'"]').click(),id);await p.locator('#ogEkran.ac').waitFor();assert.equal(await p.locator('#ogEkran h2').textContent(),title);if(['ipUstasi','renkYolu'].includes(id))assert.equal(await p.locator('#ogEkran [data-zr]').count(),0,'Campaign difficulty progresses by stage, not manual selector');await p.evaluate(()=>ArenaOyunGiris.kapat());
}
console.log('PASS exact Test304→305 active catalog 30 unchanged, order/category/definitions/mini/rooms retained except WoodFit+Halkalar; direct routes and re-registration blocked, stored historical scores/levels and stale invites intact, other actual entries reachable');await p.close();
}finally{await browser.close();server.close()}})().catch(e=>{console.error(e);server.close();process.exitCode=1});
