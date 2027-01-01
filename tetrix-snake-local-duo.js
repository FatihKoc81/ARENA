/* ARENA Gamepad Plus — local, two independently assigned physical controllers.
   Separate Tetrix score-race boards and simultaneous two-snake arena.
   No networking, persistent score writes, bots, account rewards or single-player state reuse. */
(function(w){
'use strict';
let session=null;
const el=(t,c,txt)=>{const e=document.createElement(t);if(c)e.className=c;if(txt!=null)e.textContent=txt;return e};
const txt=(e,v)=>{if(e.textContent!==String(v))e.textContent=String(v)};
const TC=12,TR=22,TH=2,TV=TR-TH;
const COLORS=['','#ff7a3d','#2fd6b0','#ffc93a','#ff5fa8','#6f8bff','#b6e04a','#b67aff','#5fd0ff','#ff5a5a'];
const RAW=[[[0,0,0,0],[1,1,1,1],[0,0,0,0],[0,0,0,0]],[[1,1],[1,1]],[[0,1,0],[1,1,1],[0,0,0]],[[0,1,1],[1,1,0],[0,0,0]],[[1,1,0],[0,1,1],[0,0,0]],[[1,0,0],[1,1,1],[0,0,0]],[[0,0,1],[1,1,1],[0,0,0]],[[1,0],[1,1]],[[0,0,0],[1,1,1],[0,0,0]]];
const PIECES=RAW.map((m,k)=>m.map(r=>r.map(v=>v?k+1:0)));
const K_JLSTZ={'01':[[0,0],[-1,0],[-1,-1],[0,2],[-1,2]],'10':[[0,0],[1,0],[1,1],[0,-2],[1,-2]],'12':[[0,0],[1,0],[1,1],[0,-2],[1,-2]],'21':[[0,0],[-1,0],[-1,-1],[0,2],[-1,2]],'23':[[0,0],[1,0],[1,-1],[0,2],[1,2]],'32':[[0,0],[-1,0],[-1,1],[0,-2],[-1,-2]],'30':[[0,0],[-1,0],[-1,1],[0,-2],[-1,-2]],'03':[[0,0],[1,0],[1,-1],[0,2],[1,2]]};
const K_I={'01':[[0,0],[-2,0],[1,0],[-2,1],[1,-2]],'10':[[0,0],[2,0],[-1,0],[2,-1],[-1,2]],'12':[[0,0],[-1,0],[2,0],[-1,-2],[2,1]],'21':[[0,0],[1,0],[-2,0],[1,2],[-2,-1]],'23':[[0,0],[2,0],[-1,0],[2,-1],[-1,2]],'32':[[0,0],[-2,0],[1,0],[-2,1],[1,-2]],'30':[[0,0],[1,0],[-2,0],[1,2],[-2,-1]],'03':[[0,0],[-1,0],[2,0],[-1,-2],[2,1]]};
const rng=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
const copy=m=>m.map(r=>r.slice());
function tetrix(seed){
 const random=rng(seed),b=Array.from({length:TR},()=>Array(TC).fill(0));let bag=[],x=0,y=0,p=[],kind=-1,rotation=0,hold=-1,used=false,score=0,lines=0,level=1,combo=-1,b2b=false,done=false,placed=0,t=0,lockTime=0,lockReset=0,lastRotate=false,lastKick=0,next=-1;
 function pull(){if(!bag.length){bag=[0,1,2,3,4,5,6,7,8];for(let i=8;i>0;i--){let j=Math.floor(random()*(i+1));[bag[i],bag[j]]=[bag[j],bag[i]]}}return bag.pop()}
 function fits(m,nx,ny){return m.every((r,j)=>r.every((v,i)=>!v||(nx+i>=0&&nx+i<TC&&ny+j<TR&&(ny+j<0||!b[ny+j][nx+i]))))}
 function spawn(k){kind=k;p=copy(PIECES[k]);x=Math.floor((TC-p[0].length)/2);y=0;rotation=0;t=0;lockTime=0;lockReset=0;lastRotate=false;if(!fits(p,x,y))done=true;else if(fits(p,x,y+1))y++}
 function advance(){spawn(next);next=pull();used=false}
 next=pull();advance();
 function renew(){if(lockReset<15&&!fits(p,x,y+1)){lockTime=0;lockReset++}}
 function move(dx,dy){if(done||!fits(p,x+dx,y+dy))return false;x+=dx;y+=dy;lastRotate=false;if(dx)renew();return true}
 function rot(cw){if(done||kind===1)return;const n=(rotation+(cw?1:3))%4,q=Array.from({length:p[0].length},(_,i)=>Array.from({length:p.length},(_,j)=>cw?p[p.length-1-j][i]:p[j][p[0].length-1-i]));const kicks=(kind===0?K_I:K_JLSTZ)[''+rotation+n];for(let i=0;i<kicks.length;i++){const [dx,dy]=kicks[i];if(fits(q,x+dx,y+dy)){p=q;x+=dx;y+=dy;rotation=n;lastRotate=true;lastKick=i;renew();return}}}
 function spin(){if(kind!==2||!lastRotate)return 0;const pts=[[x,y],[x+2,y],[x+2,y+2],[x,y+2]],corners=pts.map(([cx,cy])=>cx<0||cx>=TC||cy>=TR||(cy>=0&&!!b[cy][cx]));if(corners.filter(Boolean).length<3)return 0;const front=[[0,1],[1,2],[2,3],[3,0]][rotation];return corners[front[0]]&&corners[front[1]]||lastKick===4?2:1}
 function lock(){if(done)return;const ts=spin();let fullyHidden=true;p.forEach((r,j)=>r.forEach((v,i)=>{if(v){if(y+j>=TH)fullyHidden=false;if(y+j>=0)b[y+j][x+i]=v}}));if(fullyHidden){done=true;return}placed++;let removed=0;for(let i=TR-1;i>=0;){if(b[i].every(Boolean)){b.splice(i,1);b.unshift(Array(TC).fill(0));removed++}else i--}let points=ts===2?[400,800,1200,1600][removed]||0:ts===1?[100,200,400][Math.min(removed,2)]:[0,100,300,500,800][removed]||0;const difficult=removed>0&&(removed===4||ts>0);if(removed){if(difficult&&b2b)points*=1.5;b2b=difficult;combo++;if(combo>0)points+=50*combo}else combo=-1;score+=Math.round(points*level);lines+=removed;level=1+Math.floor(lines/10);if(removed&&b.every(r=>r.every(v=>!v)))score+=3000*level;advance()}
 function drop(){if(done)return;let n=0;while(move(0,1))n++;score+=2*n;lock()}
 function swap(){if(done||used)return;const k=kind,h=hold;hold=k;if(h<0){spawn(next);next=pull()}else spawn(h);used=true}
 function update(dt){if(done)return;t+=dt;const L=Math.min(level,20),gap=Math.pow(.8-(L-1)*.007,L-1)*1000;if(t>=gap){t-=gap;move(0,1)}if(!fits(p,x,y+1)){lockTime+=dt;if(lockTime>=500||lockReset>=15&&lockTime>=60)lock()}else lockTime=0}
 return {move,rot,drop,swap,soft(){if(move(0,1)){score++;t=0}},update,get state(){return{board:copy(b),visibleRows:TV,cols:TC,piece:copy(p),kind,rotation,x,y,hold,next,score,lines,level,placed,done}}};
}
const SW=24,SH=16,DIR={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]},OP={up:'down',down:'up',left:'right',right:'left'};
function snake(seed){
 const random=rng(seed);let players=[{body:[5+5*SW,4+5*SW,3+5*SW],dir:'right',next:'right',score:0,alive:true},{body:[18+10*SW,19+10*SW,20+10*SW],dir:'left',next:'left',score:0,alive:true}],foods=[9+5*SW,14+10*SW],done=false,winner=null,tickNo=0;
 function turn(i,d){const p=players[i];if(p.alive&&DIR[d]&&OP[d]!==p.dir)p.next=d}
 function replaceFood(){const taken=new Set([...players.flatMap(p=>p.body),...foods]);const free=[];for(let i=0;i<SW*SH;i++)if(!taken.has(i))free.push(i);if(free.length)foods.push(free[Math.floor(random()*free.length)])}
 function tick(){if(done)return;tickNo++;let heads=[],eats=[],valid=[];
  players.forEach((p,i)=>{p.dir=p.next;let h=p.body[0],d=DIR[p.dir],x=h%SW+d[0],y=Math.floor(h/SW)+d[1];heads[i]=y*SW+x;valid[i]=x>=0&&x<SW&&y>=0&&y<SH;eats[i]=valid[i]&&foods.includes(heads[i])});
  let occupied=players.map((p,i)=>new Set(eats[i]?p.body:p.body.slice(0,-1)));
  let swap=heads[0]===players[1].body[0]&&heads[1]===players[0].body[0],headOn=valid.every(Boolean)&&heads[0]===heads[1];
  players.forEach((p,i)=>p.alive=valid[i]&&!headOn&&!swap&&!occupied.some(o=>o.has(heads[i])));
  players.forEach((p,i)=>{if(!p.alive)return;p.body.unshift(heads[i]);if(eats[i]){p.score+=10;foods=foods.filter(f=>f!==heads[i])}else p.body.pop()});
  while(foods.length<2){let n=foods.length;replaceFood();if(foods.length===n)break}
  if(!players.every(p=>p.alive)){done=true;winner=players[0].alive?0:players[1].alive?1:null}
  else if(!foods.length){done=true;winner=players[0].score===players[1].score?null:players[0].score>players[1].score?0:1}
 }
 return {turn,tick,get state(){return{players:players.map(p=>({...p,body:p.body.slice()})),foods:foods.slice(),done,winner,tickNo}}};
}
function drawTet(cv,s){const sz=window.ArenaRenderQuality.tile(30),W=TC*sz,H=TV*sz;if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H}const c=cv.getContext('2d');c.fillStyle='#071024';c.fillRect(0,0,W,H);const block=(v,x,y)=>{y-=TH;if(!v||y<0)return;c.fillStyle=COLORS[v];c.fillRect(x*sz+1,y*sz+1,sz-2,sz-2);c.fillStyle='#ffffff40';c.fillRect(x*sz+3,y*sz+3,sz-6,4)};for(let y=TH;y<TR;y++)for(let x=0;x<TC;x++){c.strokeStyle='#21314c';c.strokeRect(x*sz,(y-TH)*sz,sz,sz);block(s.board[y][x],x,y)};if(!s.done)s.piece.forEach((r,j)=>r.forEach((v,i)=>block(v,s.x+i,s.y+j)))}
function drawSnake(cv,s){const sz=window.ArenaRenderQuality.tile(30),W=SW*sz,H=SH*sz;if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H}const c=cv.getContext('2d');c.fillStyle='#061c24';c.fillRect(0,0,W,H);c.strokeStyle='#183b43';for(let i=0;i<SW;i++)for(let j=0;j<SH;j++)c.strokeRect(i*sz,j*sz,sz,sz);s.foods.forEach(i=>{c.beginPath();c.fillStyle='#ff6b64';c.arc((i%SW+.5)*sz,(Math.floor(i/SW)+.5)*sz,sz*.36,0,Math.PI*2);c.fill()});s.players.forEach((p,k)=>p.body.slice().reverse().forEach((i,j)=>{c.fillStyle=p.alive?(k?'#62cffa':'#68f1a5'):'#748090';c.fillRect(i%SW*sz+2,Math.floor(i/SW)*sz+2,sz-4,sz-4);if(j===p.body.length-1){c.fillStyle='#e8f7ff';c.fillRect(i%SW*sz+8,Math.floor(i/SW)*sz+8,5,5);c.fillRect(i%SW*sz+17,Math.floor(i/SW)*sz+8,5,5)}}))}
let orientGeneration=0;
function requestLandscape(active){
 const generation=++orientGeneration;
 if(w.parent!==w){try{w.parent.postMessage({type:'arena-local-landscape',active},location.origin)}catch(_){}return}
 try{const C=w.Capacitor,p=C&&(C.Plugins&&C.Plugins.ScreenOrientation||(typeof C.registerPlugin==='function'&&C.registerPlugin('ScreenOrientation')));
  if(p&&p.lock){Promise.resolve(p.lock({orientation:active?'landscape':'portrait'})).then(()=>{if(active&&generation!==orientGeneration&&(!session||session.kind!=='tetrix'))Promise.resolve(p.lock({orientation:'portrait'})).catch(()=>{})}).catch(()=>{});return}
 }catch(_){}
 try{if(w.screen.orientation){if(active&&w.screen.orientation.lock)w.screen.orientation.lock('landscape').then(()=>{if(generation!==orientGeneration&&!session)w.screen.orientation.unlock()}).catch(()=>{});else if(!active&&w.screen.orientation.unlock)w.screen.orientation.unlock()}}catch(_){}
}
function close(notify=true){const s=session;if(!s)return;session=null;cancelAnimationFrame(s.raf);s.pad.setActive(false);s.root.remove();w.removeEventListener('keydown',s.keys,true);w.removeEventListener('keyup',s.keys,true);document.removeEventListener('visibilitychange',s.vis);document.removeEventListener('anasayfa',s.home);w.removeEventListener('pagehide',s.home);if(s.kind==='tetrix')requestLandscape(false);if(notify&&s.onClose)s.onClose()}
function open(kind,opts={}){
 if(session||!w.ArenaLocalPads||!['tetrix','snake'].includes(kind))return false;
 const root=el('section','arena-ts-duo '+kind),bar=el('header','ts-bar'),back=el('button','ts-btn','‹'),title=el('strong','','Gamepad Plus · '+(kind==='tetrix'?'Tetrix':'Yılan Oyunu')),time=el('span','ts-time','02:00'),pause=el('button','ts-btn','Ⅱ'),stage=el('div','ts-stage'),status=el('div','ts-status'),gate=el('div','ts-gate'),panel=el('div','ts-panel'),msg=el('h2','','İki oyuncu hazır mı?'),note=el('p','',''),join=el('div','ts-join'),start=el('button','ts-action','BAŞLA'),again=el('button','ts-action','YENİDEN BAŞLA');
 back.setAttribute('aria-label','Geri');pause.setAttribute('aria-label','Duraklat');start.disabled=true;again.hidden=true;bar.append(back,title,time,pause);const cal=el('button','ts-action ts-cal','Genel kolu yeniden kalibre et'),skip=el('button','ts-action ts-cal','İsteğe bağlı tuşu atla');cal.hidden=true;skip.hidden=true;panel.append(msg,note,join,start,again,cal,skip);gate.append(panel);status.textContent=kind==='tetrix'?'← → Konum · ↓ Yavaş düşür · A/B Döndür · X/LB/RB Tut · Y/↑ Hızlı düşür':'Yön tuşları/sol analog · Yemi topla · Duvar ve yılanlara çarpma';status.setAttribute('aria-live','polite');
 const heads=[0,1].map(i=>{let h=el('div','ts-player p'+i,(i+1)+'P · 0 PUAN');return h});
 const previews=[];
 const cvs=kind==='tetrix'?heads.map((h,i)=>{const box=el('div','ts-board p'+i),cv=el('canvas','ts-tet-board'),inner=el('div','ts-tet-inner'),aside=el('aside','ts-preview'),next=el('canvas'),hold=el('canvas');cv.setAttribute('aria-label',(i+1)+'. oyuncu Tetrix tahtası');next.setAttribute('aria-label','Sıradaki parça');hold.setAttribute('aria-label','Tutulan parça');aside.append(el('span','','SIRADAKİ'),next,el('span','','TUTULAN'),hold);inner.append(cv,aside);box.append(h,inner);stage.append(box);previews.push({next,hold,last:[]});return cv}):(()=>{const row=el('div','ts-players');row.append(...heads);const cv=el('canvas');cv.setAttribute('aria-label','İki oyunculu yılan tahtası');stage.append(row,cv);return [cv]})();
 root.append(bar,stage,status,gate);document.body.append(root);if(kind==='tetrix')requestLandscape(true);
 const s=session={root,kind,stage,heads,cvs,gate,msg,note,join,start,again,time,status,pause,pad:ArenaLocalPads.create(),phase:'lobby',last:[ArenaLocalPads.empty(),ArenaLocalPads.empty()],rep:[{},{}],elapsed:0,clock:0,snakeTime:0,engine:null,onClose:opts.onClose};
 const rules=kind==='tetrix'?'İki eşit parça dizisi, ayrı tahtalar. İlk taşan kaybeder; 2 dakika sonunda yüksek puan kazanır.':'Ayrı yılanlar, ortak saha. Diğer yılan veya duvara çarpan kaybeder; aynı anda çarpma beraberlik. 2 dakika sonunda yüksek puan kazanır.';
 txt(note,rules);
 function show(t,n){gate.hidden=false;txt(msg,t);txt(note,n)}
 function fresh(){if(!s.pad.ready())return;const seed=(Math.random()*0xffffffff)>>>0;s.engine=kind==='tetrix'?[tetrix(seed),tetrix(seed)]:snake(seed);s.elapsed=0;s.snakeTime=0;s.clock=0;s.phase='playing';s.rep=[{},{}];s.pad.clear();gate.hidden=true;start.hidden=true;again.hidden=true}
 function pauseRound(message){if(s.phase!=='playing')return;s.phase='paused';s.rep=[{},{}];s.pad.clear();show(message,'İki kol hazırken devam et. Süre ve oyun durdu.');start.hidden=false;start.textContent='DEVAM ET';start.disabled=true;again.hidden=true}
 function resume(){if(s.phase!=='paused'||!s.pad.ready())return;s.phase='playing';s.clock=0;s.pad.clear();gate.hidden=true;start.hidden=true}
 function result(winner){s.phase='result';s.pad.clear();start.hidden=true;again.hidden=false;const pts=kind==='tetrix'?s.engine.map(v=>v.state.score):s.engine.state.players.map(p=>p.score);show(winner===null?'BERABERE!':(winner+1)+'. OYUNCU KAZANDI',pts[0]+' · '+pts[1]+' PUAN');}
 let drawn=[null,null];
 function preview(cv,k){cv.width=80;cv.height=62;const c=cv.getContext('2d');c.fillStyle='#071024';c.fillRect(0,0,80,62);if(k<0)return;const m=PIECES[k],size=15,ox=(80-m[0].length*size)/2,oy=(62-m.length*size)/2;m.forEach((r,j)=>r.forEach((v,i)=>{if(v){c.fillStyle=COLORS[v];c.fillRect(ox+i*size+1,oy+j*size+1,size-2,size-2)}}))}
 function paint(){if(!s.engine)return;if(kind==='tetrix'){s.engine.forEach((g,i)=>{const q=g.state,k=JSON.stringify(q),pv=previews[i];if(drawn[i]!==k){drawTet(cvs[i],q);drawn[i]=k}if(pv.last[0]!==q.next){preview(pv.next,q.next);pv.last[0]=q.next}if(pv.last[1]!==q.hold){preview(pv.hold,q.hold);pv.last[1]=q.hold}txt(heads[i],(i+1)+'P · '+q.score+' PUAN · '+q.lines+' SATIR'+(q.done?' · BİTTİ':''))})}else{const q=s.engine.state,k=JSON.stringify(q);if(drawn[0]!==k){drawSnake(cvs[0],q);drawn[0]=k}q.players.forEach((p,i)=>txt(heads[i],(i+1)+'P · '+p.score+' PUAN'+(p.alive?'':' · BİTTİ')))}}
 function winnerScore(p){return p[0]===p[1]?null:p[0]>p[1]?0:1}
 function rep(i,key,d,dt,fn){const r=s.rep[i];if(!d){delete r[key];return}if(r[key]==null){r[key]=0;fn()}else{r[key]+=dt;if(r[key]>=180){r[key]=110;fn()}}}
 function tick(now){if(session!==s)return;if(!root.isConnected){close(false);return}const dt=s.clock?Math.min(60,now-s.clock):0;s.clock=now;const d=s.pad.poll(),both=d.every(p=>p.connected),ready=d.every(p=>p.ready),edge=k=>d.some((p,i)=>p[k]&&!s.last[i][k]);
  txt(join,s.pad.describe());cal.hidden=!s.pad.hasGeneric();skip.hidden=!s.pad.canSkip();
  if(s.phase==='lobby'){start.disabled=!ready;if(ready&&(edge('start')||edge('a')))fresh()}
  else if(s.phase==='paused'){start.disabled=!ready;if(ready&&edge('start'))resume()}
  else if(s.phase==='result'){again.disabled=!ready;if(ready&&edge('start'))fresh()}
  else if(s.phase==='playing'){
   if(!both)pauseRound('KOL BAĞLANTISI KESİLDİ');else if(edge('start'))pauseRound('DURAKLATILDI');else if(ready){
    s.elapsed+=dt;
    if(kind==='tetrix'){
     s.engine.forEach((g,i)=>{const p=d[i],old=s.last[i],is=k=>p[k]&&!old[k];rep(i,'left',p.left&&!p.right,dt,()=>g.move(-1,0));rep(i,'right',p.right&&!p.left,dt,()=>g.move(1,0));rep(i,'down',p.down,dt,()=>g.soft());if(is('a'))g.rot(true);if(is('b'))g.rot(false);if(is('x')||is('l1')||is('r1'))g.swap();if(is('y')||is('up'))g.drop();g.update(dt)});
     let q=s.engine.map(g=>g.state);if(q.some(p=>p.done))result(q[0].done&&q[1].done?winnerScore(q.map(p=>p.score)):q[0].done?1:0);else if(s.elapsed>=120000)result(winnerScore(q.map(p=>p.score)));
    }else{
     d.forEach((p,i)=>{for(const k of ['up','down','left','right'])if(p[k]&&!s.last[i][k]){s.engine.turn(i,k);break}});
     s.snakeTime+=dt;if(s.snakeTime>=190){s.snakeTime-=190;s.engine.tick()}
     const q=s.engine.state;if(q.done)result(q.winner);else if(s.elapsed>=120000)result(winnerScore(q.players.map(p=>p.score)));
    }
   }
  }
  const sec=Math.max(0,Math.ceil((120000-s.elapsed)/1000));txt(time,String(Math.floor(sec/60)).padStart(2,'0')+':'+String(sec%60).padStart(2,'0'));
  if(edge('select')){close();return}paint();s.last=d;s.raf=requestAnimationFrame(tick)
 }
 back.onclick=()=>close();pause.onclick=()=>s.phase==='playing'?pauseRound('DURAKLATILDI'):resume();start.onclick=()=>s.phase==='lobby'?fresh():resume();again.onclick=fresh;cal.onclick=()=>s.pad.recalibrate();skip.onclick=()=>s.pad.skip();
 s.keys=e=>{if(!session)return;if(e.key==='Escape'||e.key==='BrowserBack'||e.key==='GoBack'||e.key==='Backspace'){e.preventDefault();e.stopImmediatePropagation();if(e.type==='keydown'&&e.isTrusted)close();return}if(/^(Arrow|Gamepad|Button|Enter| )/.test(e.key||'')){e.preventDefault();e.stopImmediatePropagation()}};
 s.vis=()=>{if(document.hidden)pauseRound('DURAKLATILDI')};s.home=()=>close(false);
 w.addEventListener('keydown',s.keys,true);w.addEventListener('keyup',s.keys,true);document.addEventListener('visibilitychange',s.vis);document.addEventListener('anasayfa',s.home);w.addEventListener('pagehide',s.home);s.raf=requestAnimationFrame(tick);return true;
}
const style=el('style');style.textContent=`.arena-ts-duo{position:fixed!important;inset:0!important;z-index:1000000!important;background:#080f20;color:#f4f8ff;display:flex;flex-direction:column;overflow:hidden;font:700 14px system-ui;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left);box-sizing:border-box}.arena-ts-duo *{box-sizing:border-box}.arena-ts-duo [hidden]{display:none!important}.ts-bar{display:flex;align-items:center;gap:8px;min-height:44px;padding:5px 10px;background:#18223b;border-bottom:1px solid #597fbc}.ts-bar strong{flex:1;font-size:clamp(12px,3vw,19px);min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ts-btn{min-width:38px;min-height:33px;border:1px solid #84a9e6;background:#273e65;color:white;border-radius:11px;font:bold 22px system-ui}.ts-time{color:#ffd879;font-variant-numeric:tabular-nums}.ts-stage{flex:1;min-height:0;display:flex;justify-content:center;gap:8px;padding:8px;align-items:stretch}.ts-board{display:flex;min-width:0;flex:1;flex-direction:column;align-items:center;border:1px solid #63c3ff;border-radius:10px;background:#121c31;padding:4px;overflow:hidden}.ts-board.p1{border-color:#ffcb70}.ts-player{flex:none;padding:5px 6px;color:#8edcff;font-size:clamp(10px,2.5vw,15px);white-space:nowrap;font-weight:900;text-align:center}.ts-player.p1{color:#ffdc8c} .ts-tet-inner{display:flex;flex:1;min-height:0;width:100%;align-items:center;justify-content:center;gap:7px}.ts-tet-board{max-height:100%;height:100%;width:100%;min-width:0;flex:1;object-fit:contain;display:block}.ts-preview{width:clamp(40px,8vw,100px);align-self:flex-start;display:flex;flex-direction:column;gap:5px;text-align:center;font-size:clamp(8px,1.6vw,12px);color:#cfddf6}.ts-preview canvas{width:100%;border:1px solid #42608f;border-radius:5px;display:block}@media(orientation:portrait){.ts-tet-inner{flex-direction:column-reverse;gap:3px}.ts-preview{width:100%;display:grid;grid-template-columns:1fr 1fr;align-items:center;gap:2px}.ts-preview canvas{max-height:44px;object-fit:contain}.ts-tet-board{height:auto;flex:1;min-height:0}}.arena-ts-duo.snake .ts-stage{flex-direction:column;align-items:center}.arena-ts-duo.snake canvas{flex:1;min-height:0;width:100%;max-width:1050px;object-fit:contain;display:block}.ts-players{display:flex;justify-content:space-between;width:min(100%,1050px);border:1px solid #427480;background:#11252e;border-radius:10px}.ts-players .p0{color:#68f1a5}.ts-players .p1{color:#62cffa}.ts-status{text-align:center;padding:6px;color:#d2dff8;font-size:clamp(10px,2.3vw,14px);background:#17233c;flex:none}.ts-gate{position:absolute;inset:44px 0 0;display:grid;place-items:center;background:#061020e8;padding:12px}.ts-panel{width:min(92%,650px);text-align:center;background:linear-gradient(145deg,#263b61,#0b1428);border:1px solid #7797da;border-radius:18px;padding:12px}.ts-panel h2{margin:3px 0;color:#ffdb81;font-size:clamp(19px,5vw,29px)}.ts-panel p{margin:8px 0;line-height:1.4}.ts-join{overflow-wrap:anywhere;font-size:13px;color:#bde8ff;margin:9px 0}.ts-action{padding:10px 18px;border:1px solid #ffe4a1;color:#152134;background:#ffce6b;border-radius:12px;font:900 15px system-ui}.ts-action:disabled{opacity:.35}.ts-cal{font-size:11px;padding:5px 8px;margin:4px}.ts-panel{max-height:100%;overflow:auto}.ts-join{font-size:clamp(10px,2.6vh,13px)}@media(max-height:420px){.ts-bar{min-height:36px}.ts-gate{inset:36px 0 0}.ts-stage{padding:3px}.ts-status{padding:4px}.ts-panel{padding:7px}.ts-panel p{margin:5px 0}}`;document.head.append(style);
w.ArenaTetrixSnakeDuo=Object.freeze({open,close,active:()=>!!session,state:()=>session&&({phase:session.phase,kind:session.kind,elapsed:session.elapsed,pads:session.pad.states(),data:!session.engine?null:session.kind==='tetrix'?session.engine.map(v=>v.state):session.engine.state})});
})(window);
