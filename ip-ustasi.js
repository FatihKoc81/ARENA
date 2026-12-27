(function(){
'use strict';
const NS='http://www.w3.org/2000/svg', KEY='arenaIpUstasi_v1', MAX_LEVEL=1000, SCHEMA=2, $=id=>document.getElementById(id);
const PTS=[];for(let i=0;i<8;i++)PTS.push([27+i*(306/7),27]);for(let i=1;i<7;i++)PTS.push([333,27+i*(306/7)]);for(let i=7;i>=0;i--)PTS.push([27+i*(306/7),333]);for(let i=6;i>0;i--)PTS.push([27,27+i*(306/7)]);
const COLORS=[['#b35be6','#6931a0','#edd1ff','mor'],['#06cbd7','#007d8a','#b1faff','turkuaz'],['#ff9e20','#b65a08','#fff1a5','turuncu'],['#6bc63a','#327416','#ddffb3','yeşil'],['#fa6268','#a22938','#ffced1','kırmızı'],['#4d8df1','#2251a2','#b7d8ff','mavi'],['#ec64bd','#952c79','#ffd3ee','pembe'],['#f2d23b','#a18005','#fff8b2','sarı'],['#5263b8','#27336d','#d5dbff','lacivert'],['#b6784d','#79452c','#f7dbbd','kahverengi'],['#b5c6d8','#596b84','#ffffff','gümüş'],['#7b8995','#3e484f','#e4ecf1','füme']];
const difficulty=2;
function cross(a,b,c,d){const o=(p,q,r)=>(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]);const between=(p,q,r)=>Math.min(p[0],q[0])-1e-6<=r[0]&&r[0]<=Math.max(p[0],q[0])+1e-6&&Math.min(p[1],q[1])-1e-6<=r[1]&&r[1]<=Math.max(p[1],q[1])+1e-6;let x=o(a,b,c),y=o(a,b,d),z=o(c,d,a),w=o(c,d,b),eps=1e-6;return(x*y<0&&z*w<0)||(Math.abs(x)<eps&&between(a,b,c))||(Math.abs(y)<eps&&between(a,b,d))||(Math.abs(z)<eps&&between(c,d,a))||(Math.abs(w)<eps&&between(c,d,b))}
function crossed(p){let pairs=[];for(let i=0;i<p.length/2;i++)for(let j=i+1;j<p.length/2;j++)if(cross(PTS[p[2*i]],PTS[p[2*i+1]],PTS[p[2*j]],PTS[p[2*j+1]]))pairs.push([i,j]);return pairs}
function rng(seed){return()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}}
function hintPath(current,target){let p=current.slice(),out=[];for(let t=0;t<target.length;t++){if(p[t]===target[t])continue;let blocker=p.indexOf(target[t]);if(blocker>=0){let free=PTS.findIndex((_,idx)=>!p.includes(idx)&&!target.includes(idx));if(free<0)free=PTS.findIndex((_,idx)=>!p.includes(idx));out.push([blocker,free]);p[blocker]=free}out.push([t,target[t]]);p[t]=target[t]}return out}
function buildLegacyLevel(level,z=difficulty){let count=Math.min(7,Math.max(4,3+z+Math.floor((level-1)/5))),random=rng(((level*1103515245)^(z*7549))>>>0),target=[];let columns=[0,1,2,3,4,5,6,7];for(let i=columns.length-1;i>0;i--){let j=Math.floor(random()*(i+1));[columns[i],columns[j]]=[columns[j],columns[i]]}columns=columns.slice(0,count).sort((a,b)=>a-b);let rotate=Math.floor(random()*4)*7;for(let x of columns){target.push((x+rotate)%28,(21-x+rotate)%28)}// The bottom segment starts at index 14 (right), bottom-left index 21.
if(crossed(target).length)throw Error('invalid solution');let start=null,minimum=Math.max(1,count-2),steps=Math.min(18,4+level+z*2);for(let attempt=0;attempt<60;attempt++){let candidate=target.slice();for(let n=0;n<steps;n++){let i=Math.floor(random()*candidate.length),empties=PTS.map((_,j)=>j).filter(j=>!candidate.includes(j));candidate[i]=empties[Math.floor(random()*empties.length)]}if(crossed(candidate).length>=minimum){start=candidate;break}}if(!start){start=target.slice();let empty=PTS.findIndex((_,j)=>!start.includes(j)),a=start[1],b=start[3];start[1]=empty;start[3]=a;start[1]=b}if(!crossed(start).length)throw Error('invalid scramble');
let solution=hintPath(start,target);return {level,count,target,start,limit:Math.max(15,solution.length+3,2*count+2),solution}}
// Campaign levels are generated only when needed. A permutation of two disjoint
// half-perimeters creates exactly the requested number of crossing pairs;
// reversing its order provides a non-crossing constructive solution.
const CROSS_BANDS=[3,5,9,14,19,26,34,43,53,65];
function shuffled(a,random){a=a.slice();for(let i=a.length-1;i>0;i--){let j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function increasingPairsPermutation(n,k,random){
 let slots=[],left=k;
 for(let i=n-1;i>=0;i--){const min=Math.max(0,left-i*(i-1)/2),max=Math.min(i,left),at=min+Math.floor(random()*(max-min+1));slots[i]=at;left-=at}
 let p=[];for(let i=0;i<n;i++)p.splice(slots[i],0,i);return p
}
// The crossing graph is a permutation graph. Its largest non-crossing rope
// subset is a longest decreasing subsequence; moving at least one endpoint
// of each rope in a minimum cover is a genuine lower bound on required moves.
function moveLowerBound(perm){
 const longest=perm.map(()=>1);
 for(let i=0;i<perm.length;i++)for(let j=0;j<i;j++)if(perm[j]>perm[i])longest[i]=Math.max(longest[i],longest[j]+1);
 return perm.length-Math.max(...longest)
}
function buildLevel(level,z=difficulty){
 if(!Number.isInteger(level)||level<1||level>MAX_LEVEL||!Number.isInteger(z)||z<1||z>4)throw Error('invalid level');
 const band=Math.min(8,Math.floor((level-1)/111)),count=4+band,begin=band*111+1,end=band===8?MAX_LEVEL:begin+110;
 const maxCross=count*(count-1)/2,desired=Math.min(maxCross,Math.max(2,Math.floor(CROSS_BANDS[band]+(CROSS_BANDS[band+1]-CROSS_BANDS[band])*(level-begin)/(end-begin))+[-1,0,1,2][z-1]));
 const random=rng(((Math.imul(level,1103515245))^(z*7549)^0x6a09e667)>>>0);
 // Exclude corners: each chord's endpoints are on distinct sides of the
 // board, so the cyclic order predicts crossings without collinear overlap.
 const half=[1,2,3,4,5,6,8,9,10,11,12,13],rotate=Math.floor(random()*4)*7;
 const a=shuffled(half,random).slice(0,count).sort((x,y)=>x-y).map(x=>(x+rotate)%28);
 const b=shuffled(half,random).slice(0,count).sort((x,y)=>x-y).map(x=>(x+14+rotate)%28);
 const goal=(n,k)=>Math.min(n-1,Math.max(2,Math.floor((n-1)*Math.pow(k/(n*(n-1)/2),.7))));let minimum=goal(count,desired);for(let prior=0;prior<band;prior++){const n=4+prior,k=Math.min(n*(n-1)/2,Math.max(2,CROSS_BANDS[prior+1]+[-1,0,1,2][z-1]));minimum=Math.max(minimum,goal(n,k))}
 let perm=null,bound=-1;
 for(let i=0;i<256;i++){const candidate=increasingPairsPermutation(count,desired,random),score=moveLowerBound(candidate);if(!perm||Math.abs(score-minimum)<Math.abs(bound-minimum)){perm=candidate;bound=score}if(score===minimum)break}
 let start=[],target=[];
 for(let i of shuffled([...Array(count).keys()],random)){
   const p=[a[i],b[perm[i]]],t=[a[i],b[count-1-i]];
   if(random()<.5){p.reverse();t.reverse()}start.push(...p);target.push(...t)
 }
 if(crossed(target).length||crossed(start).length!==desired)throw Error('invalid campaign geometry');
 const solution=hintPath(start,target),margin=Math.max(2,7-Math.floor((level-1)/200)-(z-2));
 return {level,count,target,start,limit:Math.max(8,solution.length+margin),solution,crossings:desired,minMoves:bound,free:PTS.length-start.length}
}
function validPositions(p,n){return Array.isArray(p)&&p.length===n&&p.every(x=>Number.isInteger(x)&&x>=0&&x<PTS.length)&&new Set(p).size===p.length}
function saved(){try{let s=JSON.parse(localStorage.getItem(KEY)||'null');return s&&typeof s==='object'?s:null}catch(_){return null}}
let old=saved(),oldLevel=old&&Number.isInteger(old.level)&&old.level>0?old.level:1;
let level=Math.min(MAX_LEVEL,oldLevel),puzzleDifficulty=old&&Number.isInteger(old.difficulty)&&old.difficulty>=1&&old.difficulty<=4?old.difficulty:difficulty;
let legacyLevel=old&&old.schema!==SCHEMA?oldLevel:old&&Number.isInteger(old.legacyLevel)&&old.legacyLevel>0?old.legacyLevel:null;
let puzzle;
try{puzzle=legacyLevel?buildLegacyLevel(legacyLevel,puzzleDifficulty):buildLevel(level,puzzleDifficulty)}catch(_){legacyLevel=null;puzzle=buildLevel(level,puzzleDifficulty)}
// Finish a valid saved board on its original geometry and difficulty first.
// New campaign generation applies on the next level, without dropping records.
if(legacyLevel&&(!old||!validPositions(old.pos,puzzle.start.length))){legacyLevel=null;puzzleDifficulty=difficulty;puzzle=buildLevel(level,puzzleDifficulty)}
let pos=puzzle.start.slice(),moves=0,history=[],won=false,records=old&&old.records&&typeof old.records==='object'?old.records:{},selected=-1,highlight=null,drag=null,message='Uçları taşı, ipleri birbirinden ayır.';
let previousHigh=Math.max(oldLevel,old&&Number.isInteger(old.highestLevel)?old.highestLevel:1,old&&Number.isInteger(old.legacyHighestLevel)?old.legacyHighestLevel:1);
let highestLevel=Math.min(MAX_LEVEL,previousHigh),legacyHighestLevel=previousHigh>MAX_LEVEL?previousHigh:null;
if(old&&validPositions(old.pos,puzzle.start.length)&&Number.isInteger(old.moves)&&old.moves>=0&&old.moves<=100000){pos=old.pos.slice();moves=old.moves;history=Array.isArray(old.history)?old.history.filter(h=>h&&validPositions(h.pos,pos.length)&&Number.isInteger(h.moves)&&h.moves>=0&&h.moves<moves).slice(-200):[];won=crossed(pos).length===0}
function save(){try{highestLevel=Math.max(highestLevel,level);localStorage.setItem(KEY,JSON.stringify({schema:SCHEMA,level,highestLevel,legacyHighestLevel,legacyLevel,difficulty:puzzleDifficulty,pos,moves,history,records}))}catch(_){}}
function svg(tag,atts={}){let el=document.createElementNS(NS,tag);for(let [k,v] of Object.entries(atts))el.setAttribute(k,String(v));return el}
const defs=$('board').querySelector('defs');
const reducedMotion=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
for(let i=0;i<COLORS.length;i++){
 const c=COLORS[i],peg=svg('radialGradient',{id:'pin'+i,cx:'.32',cy:'.24',r:'.77'});
 for(const [offset,color] of [['0%',c[2]],['24%',c[0]],['70%',c[0]],['100%',c[1]]])peg.append(svg('stop',{offset,'stop-color':color}));
 const tube=svg('linearGradient',{id:'rope'+i,x1:'0%',y1:'0%',x2:'0%',y2:'100%'});
 for(const [offset,color,opacity] of [['0%',c[1],1],['15%',c[0],1],['30%',c[2],1],['49%',c[0],1],['75%',c[0],1],['100%',c[1],1]])tube.append(svg('stop',{offset,'stop-color':color,'stop-opacity':opacity}));
 const braid=svg('pattern',{id:'braid'+i,x:0,y:-7,width:11,height:14,patternUnits:'userSpaceOnUse'});
 // Opposed braided strands and a slim highlight, repeated along the tube.
 braid.append(svg('path',{d:'M-5 -2 C-4 2 1 10 5 16 M6 -2 C7 2 12 10 16 16',fill:'none',stroke:c[1],'stroke-width':2.6,opacity:.62,'stroke-linecap':'round'}),svg('path',{d:'M-3 1 C-1 4 3 9 7 13 M8 1 C10 4 14 9 18 13',fill:'none',stroke:c[2],'stroke-width':.9,opacity:.9,'stroke-linecap':'round'}),svg('path',{d:'M2 0 C5 4 3 10 -2 14 M13 0 C16 4 14 10 9 14',fill:'none',stroke:c[1],'stroke-width':1.25,opacity:.55,'stroke-linecap':'round'}));
 defs.append(peg,tube,braid)
}
let motion=null,frameId=0;
const now=()=>performance.now();
function scheduleRender(){if(!frameId)frameId=requestAnimationFrame(()=>{frameId=0;render()})}
function point(i){
 if(drag&&drag.i===i&&drag.moved)return drag.point;
 if(motion&&motion.i===i){const t=Math.min(1,(now()-motion.at)/motion.ms),e=1-Math.pow(1-t,3);return [motion.from[0]+(motion.to[0]-motion.from[0])*e,motion.from[1]+(motion.to[1]-motion.from[1])*e]}
 return PTS[pos[i]]
}
function socketVisual(p,n,hover){
 const state=(highlight&&highlight.to===n?' hint':'')+(hover===n?' target':'');
 const g=svg('g',{class:'socket'+state,'data-socket':n,role:'button',tabindex:selected>=0?'0':'-1','aria-label':(n+1)+'. boş yuva',transform:'translate('+p[0]+','+p[1]+')'});
 g.append(svg('circle',{r:19,fill:'transparent'}),svg('circle',{r:12.9,cy:1.1,fill:'#6b3922',opacity:.45}),svg('circle',{r:12.2,class:'socket-rim'}),svg('circle',{r:9.3,cy:.15,class:'socket-cavity'}),svg('path',{d:'M-7 4 Q0 11 7 4',class:'socket-highlight'}));return g
}
function drawRope(i){
 const a=point(i*2),b=point(i*2+1),c=COLORS[i],len=Math.hypot(b[0]-a[0],b[1]-a[1]);if(!(len>.001))return [];
 const angle=Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI,active=!!drag&&Math.floor(drag.i/2)===i&&drag.moved,selectedRope=selected>=0&&Math.floor(selected/2)===i;
 const width=14.5-(len/460)*1.4-(active?.85:0),shadow=svg('line',{x1:a[0]+1.4,y1:a[1]+3,x2:b[0]+1.4,y2:b[1]+3,class:'rope-shadow','stroke-width':width+3.5,opacity:active?.3:.48});
 const g=svg('g',{transform:'translate('+a[0]+' '+a[1]+') rotate('+angle+')',class:active?'rope-active':'','pointer-events':'none'});
 if(selectedRope)g.append(svg('line',{x1:1,y1:0,x2:len-1,y2:0,class:'rope-outline','stroke-width':width+3}));
 g.append(svg('rect',{x:0,y:-width/2,width:len,height:width,rx:width/2,fill:'url(#rope'+i+')',class:'rope-body',stroke:c[1],'stroke-width':.6}),svg('rect',{x:1,y:-width/2+.5,width:Math.max(.1,len-2),height:width-1,rx:width/2,fill:'url(#braid'+i+')',class:'rope-braid'}));
 if(len>20)g.append(svg('line',{x1:8,y1:-width*.26,x2:len-8,y2:-width*.26,stroke:c[2],'stroke-width':.75,opacity:.65,'stroke-linecap':'round',class:'rope-sheen'}));
 return [shadow,g]
}
function drawPeg(i){
 const p=point(i),color=Math.floor(i/2),c=COLORS[color],active=!!drag&&drag.i===i&&drag.moved;
 const g=svg('g',{class:'pin'+(selected===i?' selected':'')+(highlight&&highlight.i===i?' hint':'')+(active?' dragging':''),'data-pin':i,role:'button',tabindex:'0','aria-label':c[3]+' '+(color+1)+'. ipin '+(i%2?'ikinci':'birinci')+' ucu','aria-pressed':selected===i,transform:'translate('+p[0]+','+p[1]+')'});
 g.append(svg('circle',{r:19,fill:'transparent'}),svg('circle',{r:13.4,cx:1.1,cy:3.4,fill:'#432315',opacity:.63}),svg('circle',{r:13.4,cy:1.3,fill:'#44352a',class:'pin-stem'}),svg('circle',{r:13,fill:'url(#pegMetal)',stroke:'#5f4430',class:'pin-ring'}),svg('circle',{r:10.7,fill:'url(#pin'+color+')',stroke:c[1],'stroke-width':1}),svg('path',{d:'M-7 -4 Q-4 -9 4 -7',fill:'none',stroke:'#fffef5','stroke-width':1.4,opacity:.82,'stroke-linecap':'round',class:'pin-shine'}),svg('circle',{r:5.5,cy:.4,fill:c[1],opacity:.28}),svg('text',{x:0,y:3.2,class:'pin-label'}));
 g.lastChild.textContent=color+1;return g
}
function render(){
 if(motion&&now()-motion.at>=motion.ms)motion=null;
 const intersections=crossed(pos);
 $('level').textContent=level+' / '+MAX_LEVEL;$('moves').textContent=moves+'/'+puzzle.limit;$('movesBox').classList.toggle('over',moves>puzzle.limit);
 $('ropeCount').textContent=pos.length/2;$('crossCount').textContent=intersections.length;
 const progress=Math.min(MAX_LEVEL,level-1+(won?1:0));$('campaignProgress').style.width=(progress/MAX_LEVEL*100)+'%';$('progress').setAttribute('aria-valuenow',progress);
 $('feedback').textContent=message;
 $('crossings').textContent=intersections.length?(moves>puzzle.limit?'Hedef aşıldı, yine de devam edebilirsin.':'Boş yuva: '+(PTS.length-pos.length)+' · Aynı numaralı uçlar bir ipe aittir.'):'Bütün ipler ayrıldı!';
 $('undo').disabled=!history.length||won;$('hint').disabled=won;
 const sockets=$('sockets'),ropes=$('ropes'),pins=$('pins');sockets.replaceChildren();ropes.replaceChildren();pins.replaceChildren();
 const hover=drag&&drag.moved?nearestFree(drag.point):-1;
 PTS.forEach((p,n)=>{if(pos.includes(n)&&!(drag&&drag.moved&&pos[drag.i]===n))return;sockets.append(socketVisual(p,n,hover))});
 let order=[...Array(pos.length/2).keys()];const top=drag&&drag.moved?Math.floor(drag.i/2):selected>=0?Math.floor(selected/2):-1;
 if(top>=0){order=order.filter(i=>i!==top);order.push(top)}for(let i of order)ropes.append(...drawRope(i));
 let pinOrder=[...Array(pos.length).keys()];if(drag&&drag.moved){pinOrder=pinOrder.filter(i=>i!==drag.i);pinOrder.push(drag.i)}for(let i of pinOrder)pins.append(drawPeg(i));
 $('win').hidden=!won||!!motion;
 if(won){$('stars').textContent=moves<=puzzle.limit?'★★★':'★☆☆';$('winText').textContent=level===MAX_LEVEL?'1000 seviyeyi tamamladın! '+moves+' hamlede son düğümü çözdün.':'Seviye '+level+' tamamlandı! '+moves+' hamlede bütün ipleri ayırdın.';$('winTitle').textContent=level===MAX_LEVEL?'İp Ustası Oldun!':'Harika!';$('next').hidden=level===MAX_LEVEL;$('next').disabled=level===MAX_LEVEL}
 if(motion)scheduleRender()
}
function finishIfSolved(){if(crossed(pos).length)return;won=true;const prior=records[puzzleDifficulty+':'+(legacyLevel||level)];if(!Number.isInteger(prior)||moves<prior)records[puzzleDifficulty+':'+(legacyLevel||level)]=moves;message='Tebrikler, bütün ipleri ayırdın!'}
function move(i,to,releasePoint){
 if(won||i<0||i>=pos.length||!Number.isInteger(to)||to<0||to>=PTS.length||pos.includes(to))return false;
 const from=releasePoint||point(i),before=crossed(pos).length;
 history.push({pos:pos.slice(),moves});if(history.length>200)history.shift();
 pos[i]=to;moves++;selected=-1;highlight=null;
 if(!reducedMotion)motion={i,from:from.slice(),to:PTS[to].slice(),at:now(),ms:145};
 const after=crossed(pos).length;
 message=after<before?(before-after)+' kesişim çözüldü. Güzel!':after>before?'Başka bir boş yuvayı dene.':'Hamle yapıldı. İpleri ayırmaya devam et.';
 finishIfSolved();save();render();return true
}
function select(i){if(won)return;selected=selected===i?-1:i;highlight=null;message=selected<0?'Uçları taşı, ipleri birbirinden ayır.':'Şimdi boş bir yuva seç veya ucu sürükle.';render()}
function hint(){if(won)return;const next=hintPath(pos,puzzle.target)[0];if(!next)return;highlight={i:next[0],to:next[1]};selected=next[0];message='Parlayan ucu, işaretli boş yuvaya taşı.';render()}
function undo(){if(won||!history.length)return;let p=history.pop();motion=null;pos=p.pos.slice();moves=p.moves;selected=-1;highlight=null;message='Son hamle geri alındı.';save();render()}
function start(n,keepCurrent=false){level=Math.min(MAX_LEVEL,Math.max(1,n));if(!keepCurrent){legacyLevel=null;puzzleDifficulty=difficulty;puzzle=buildLevel(level,puzzleDifficulty)}pos=puzzle.start.slice();moves=0;history=[];won=false;selected=-1;highlight=null;drag=null;motion=null;message='Uçları taşı, ipleri birbirinden ayır.';save();render()}
function locationPoint(e){let box=$('board').getBoundingClientRect();return [(e.clientX-box.left)*360/box.width,(e.clientY-box.top)*360/box.height]}
function nearestFree(p){let closest=-1,best=23*23;PTS.forEach((pt,i)=>{if(pos.includes(i))return;let d=(pt[0]-p[0])**2+(pt[1]-p[1])**2;if(d<=best){closest=i;best=d}});return closest}
const board=$('board');board.addEventListener('pointerdown',e=>{if(won||drag||e.button>0)return;let g=e.target.closest('[data-pin]');if(g){e.preventDefault();let i=Number(g.getAttribute('data-pin'));drag={i,id:e.pointerId,start:locationPoint(e),point:locationPoint(e),moved:false};try{board.setPointerCapture(e.pointerId)}catch(_){}return}let hole=e.target.closest('[data-socket]');if(hole&&selected>=0){e.preventDefault();move(selected,Number(hole.getAttribute('data-socket')))}});
board.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;let p=locationPoint(e);if(Math.hypot(p[0]-drag.start[0],p[1]-drag.start[1])>4)drag.moved=true;if(drag.moved){drag.point=[Math.max(3,Math.min(357,p[0])),Math.max(3,Math.min(357,p[1]))];scheduleRender()}});
board.addEventListener('pointerup',e=>{if(!drag||e.pointerId!==drag.id)return;let d=drag;drag=null;try{board.releasePointerCapture(e.pointerId)}catch(_){}if(d.moved){let to=nearestFree(locationPoint(e));if(to<0||!move(d.i,to,d.point)){selected=d.i;message='Boş bir yuvaya bırakmalısın.';render()}}else select(d.i)});
board.addEventListener('pointercancel',e=>{if(drag&&drag.id===e.pointerId){drag=null;render()}});
board.addEventListener('keydown',e=>{if(e.key!=='Enter'&&e.key!==' ')return;let pin=e.target.closest('[data-pin]'),socket=e.target.closest('[data-socket]');if(pin){e.preventDefault();let i=Number(pin.getAttribute('data-pin'));select(i);let focus=board.querySelector('[data-pin="'+i+'"]');if(focus)focus.focus()}else if(socket&&selected>=0){e.preventDefault();move(selected,Number(socket.getAttribute('data-socket')))}});
$('hint').onclick=hint;$('undo').onclick=undo;$('reset').onclick=$('resetTop').onclick=()=>start(level,true);$('replay').onclick=()=>start(level,true);$('next').onclick=()=>{if(won&&level<MAX_LEVEL)start(level+1)};
$('back').onclick=$('winBack').onclick=()=>{if(parent!==window){parent.postMessage({type:'arena-iframe-back'},location.origin);return}if(window.history.length>1)window.history.back();else location.href='index.html'};
window.ArenaIpUstasi=Object.freeze({state:()=>({schema:SCHEMA,level,difficulty:puzzleDifficulty,highestLevel,legacyHighestLevel,legacyLevel,pos:pos.slice(),moves,limit:puzzle.limit,crossingCount:crossed(pos).length,target:puzzle.target.slice(),hint:highlight?{...highlight}:null,won,historySize:history.length,records:{...records}}),buildLevel:(l,z)=>{if(!Number.isInteger(l)||l<1||l>MAX_LEVEL||!Number.isInteger(z)||z<1||z>4)throw Error('invalid level');return buildLevel(l,z)},countCrossings:p=>crossed(p).length,solutionPath:(p,t)=>hintPath(p,t).map(s=>s.slice()),sockets:()=>PTS.map(p=>p.slice())});
save();render();
})();
