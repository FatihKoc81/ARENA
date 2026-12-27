(function(){
'use strict';
const NS='http://www.w3.org/2000/svg', KEY='arenaIpUstasi_v1', MAX_LEVEL=1000, SCHEMA=3, $=id=>document.getElementById(id);
const LEGACY_PTS=[];for(let i=0;i<8;i++)LEGACY_PTS.push([27+i*(306/7),27]);for(let i=1;i<7;i++)LEGACY_PTS.push([333,27+i*(306/7)]);for(let i=7;i>=0;i--)LEGACY_PTS.push([27+i*(306/7),333]);for(let i=6;i>0;i--)LEGACY_PTS.push([27,27+i*(306/7)]);
const COLORS=[['#b35be6','#6931a0','#edd1ff','mor'],['#06cbd7','#007d8a','#b1faff','turkuaz'],['#ff9e20','#b65a08','#fff1a5','turuncu'],['#6bc63a','#327416','#ddffb3','yeşil'],['#fa6268','#a22938','#ffced1','kırmızı'],['#4d8df1','#2251a2','#b7d8ff','mavi'],['#ec64bd','#952c79','#ffd3ee','pembe'],['#f2d23b','#a18005','#fff8b2','sarı'],['#5263b8','#27336d','#d5dbff','lacivert'],['#b6784d','#79452c','#f7dbbd','kahverengi'],['#b5c6d8','#596b84','#ffffff','gümüş'],['#7b8995','#3e484f','#e4ecf1','füme']];
const difficulty=2;
function cross(a,b,c,d){const o=(p,q,r)=>(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]);const between=(p,q,r)=>Math.min(p[0],q[0])-1e-6<=r[0]&&r[0]<=Math.max(p[0],q[0])+1e-6&&Math.min(p[1],q[1])-1e-6<=r[1]&&r[1]<=Math.max(p[1],q[1])+1e-6;let x=o(a,b,c),y=o(a,b,d),z=o(c,d,a),w=o(c,d,b),eps=1e-6;return(x*y<0&&z*w<0)||(Math.abs(x)<eps&&between(a,b,c))||(Math.abs(y)<eps&&between(a,b,d))||(Math.abs(z)<eps&&between(c,d,a))||(Math.abs(w)<eps&&between(c,d,b))}
function crossedLegacy(p){let pairs=[];for(let i=0;i<p.length/2;i++)for(let j=i+1;j<p.length/2;j++)if(cross(LEGACY_PTS[p[2*i]],LEGACY_PTS[p[2*i+1]],LEGACY_PTS[p[2*j]],LEGACY_PTS[p[2*j+1]]))pairs.push([i,j]);return pairs}
function rng(seed){return()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}}
function legacyHintPath(current,target){let p=current.slice(),out=[];for(let t=0;t<target.length;t++){if(p[t]===target[t])continue;let blocker=p.indexOf(target[t]);if(blocker>=0){let free=LEGACY_PTS.findIndex((_,idx)=>!p.includes(idx)&&!target.includes(idx));if(free<0)free=LEGACY_PTS.findIndex((_,idx)=>!p.includes(idx));out.push([blocker,free]);p[blocker]=free}out.push([t,target[t]]);p[t]=target[t]}return out}
function buildLegacyLevel(level,z=difficulty){let count=Math.min(7,Math.max(4,3+z+Math.floor((level-1)/5))),random=rng(((level*1103515245)^(z*7549))>>>0),target=[];let columns=[0,1,2,3,4,5,6,7];for(let i=columns.length-1;i>0;i--){let j=Math.floor(random()*(i+1));[columns[i],columns[j]]=[columns[j],columns[i]]}columns=columns.slice(0,count).sort((a,b)=>a-b);let rotate=Math.floor(random()*4)*7;for(let x of columns){target.push((x+rotate)%28,(21-x+rotate)%28)}// The bottom segment starts at index 14 (right), bottom-left index 21.
if(crossedLegacy(target).length)throw Error('invalid solution');let start=null,minimum=Math.max(1,count-2),steps=Math.min(18,4+level+z*2);for(let attempt=0;attempt<60;attempt++){let candidate=target.slice();for(let n=0;n<steps;n++){let i=Math.floor(random()*candidate.length),empties=LEGACY_PTS.map((_,j)=>j).filter(j=>!candidate.includes(j));candidate[i]=empties[Math.floor(random()*empties.length)]}if(crossedLegacy(candidate).length>=minimum){start=candidate;break}}if(!start){start=target.slice();let empty=LEGACY_PTS.findIndex((_,j)=>!start.includes(j)),a=start[1],b=start[3];start[1]=empty;start[3]=a;start[1]=b}if(!crossedLegacy(start).length)throw Error('invalid scramble');
let solution=legacyHintPath(start,target);return {level,count,target,start,limit:Math.max(15,solution.length+3,2*count+2),solution}}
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
function build304Level(level,z=difficulty){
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
 if(crossedLegacy(target).length||crossedLegacy(start).length!==desired)throw Error('invalid campaign geometry');
 const solution=legacyHintPath(start,target),margin=Math.max(2,7-Math.floor((level-1)/200)-(z-2));
 return {level,count,target,start,limit:Math.max(8,solution.length+margin),solution,crossings:desired,minMoves:bound,free:LEGACY_PTS.length-start.length}
}

// Schema 3 campaign coordinates: exactly six columns and five rows.
const GRID_PTS=Array.from({length:30},(_,i)=>[35+58*(i%6),35+58*Math.floor(i/6)]);
const GRID_TEMPLATE={"4:2:2":"trf8e29s","4:3:2":"3nt0k946","4:4:2":"7ajgteq4","5:4:2":"jmfqt9p4sb","5:5:2":"edfg5qolr0","5:6:2":"kiajbe9f1s","5:7:3":"ibn6ljp4ef","5:8:3":"5efr9km7gd","6:8:3":"7fp3jbeitar6","6:9:3":"1cner76t5j2k","6:10:3":"k96n5cs1gdim","6:11:4":"n1chs98ik6gd","6:12:4":"3q0rch9kt2mi","6:13:4":"0tchbi4l8o5p","7:13:4":"nis0h2jdq4o3ac","7:14:4":"l89ko5m3q7efib","7:15:4":"lg3oq4m0i5f1s8","7:16:4":"en3ol8jat0gdfs","7:17:5":"2qchr4l8n63jap","7:18:5":"iljg7t4o3kmer9","8:18:5":"k9r2hqt3cg0dm76n","8:19:5":"9b3o4k8npaf0t26g","8:20:5":"gdja3q2s7tphrmef","8:21:5":"jmn7k91s0rq32tch","8:22:5":"a6jmefk9gdq3l7s1","8:23:6":"jfk92n3q0setg6o5","8:24:6":"4p6ndgl71s8ieft0","8:25:6":"k2dhjbl6go0m3q4p","9:25:6":"m7gdp2t0ia4f9kres1","9:26:6":"q24ocf65r03dpt7ms1","9:27:6":"5op4s619r8q3dg7mef","9:28:6":"6bp4nea8f01gm32so5","9:29:6":"hct0n62rs1apmq4egj","9:30:7":"ajebk4dts1h09pgcfi","9:31:7":"l6cnk8t0ja1refdgm7","9:32:7":"m72rjaibfech6nd34p","9:33:7":"k9dgbif70rchq3e5p4","10:33:7":"fi0kgctej5p98rm6h7al","10:34:7":"n6r28h1so5gd9keflc7m","10:35:7":"r28fe59ql4jh1s6ncak3","10:36:7":"t0hj3r4lof5pian9bc7s","10:37:7":"0tch6n1qi5m73so24rl8","10:38:7":"hcebl6qadgr10t2j9k4o","10:39:8":"dg2s0tj5aq3rm6k4ibcl","10:40:8":"8raj0tl2p46n7mkhfeo5","10:41:8":"k9aj1shct62ro5e4dg8q","10:42:8":"gd3ql8kfjaibt0ner2p4","11:42:8":"r1d5cni96m4jf83qoap2se","11:43:8":"l81sa0ch5iob2rq3jtn6gd","11:44:8":"7mr9ajn6l8fec24p0tdgkh","11:45:8":"ndp82lofk4chjgai5rs7te","11:46:8":"p4f7n0me5i1lchg69q8o3r","11:47:8":"k9ef4pm73rcht12ql86ns5","11:48:9":"6nefgd3lib7kp4ch1s5oj2","11:49:9":"l8n09k3qtcm1o5bis7ja6h","11:50:9":"o5temcaj1sf0p4l8bidg7n","11:51:9":"t08lk3f6njs15odg2qm7e9","11:52:9":"ka0tl8s1jgef6n4qbi5or2","12:52:9":"p4ja5k9f7mch3q1s0t8lg62b","12:53:9":"2rch6as1ofent0m5k9biq3p4","12:54:9":"q3jk9io52rs1gdn6fe8lp4hc","12:55:9":"g1d5q8akchs79po46tibl0j2","12:56:9":"ib8ln64qo5ja9r7mgd2p1k3s","12:57:9":"fe8hcm7s0t5ol1p9jaib3kgd","12:58:10":"8lo5bi0n2ra73q1fsegd4pt6","12:59:10":"t0dgfe7rmjs19k2q5op4bihc","12:60:10":"ial8m7of2rp4s1e3gdn69kbj","12:61:10":"5ot0m7fil8s6eb3qhcdgja9k","12:62:10":"eno40tl8p3r29jkas1m7bi6f","12:63:10":"4pk91st0chm7ajq2o3if6ndg","12:64:10":"e4k9ib1so58lr23q7mdg6nhc","4:5:2":"7lacg62f","5:9:3":"2sihajlck9","6:14:4":"0k4pgjcldter","7:19:5":"dgp4q5bit07m9k","8:26:6":"p4ibak9lchdg1s2r","9:34:7":"9js10tgom75dchl83q","10:43:8":"jft0r2hcq3ia7mebdg6n","11:53:9":"3q7mch2raj4pl86n0t1sgk","12:65:10":"3ql8oa6n0t2refibk9dg1sj5","4:6:3":"8t4r9scm","5:6:3":"dg7samoneq","5:10:4":"l81sn69kef","6:10:4":"4750pm1j3c2r","6:15:5":"fe5ogdt0hc4p","7:15:5":"fs1le24rgd0t8p","7:16:5":"6no5r2jahk9mlc","7:20:5":"7sm1bip4hco5ja","8:27:6":"n65obkchs18lr23q","9:35:7":"dghc3qjat08pm7o51s","10:44:8":"4pk98lgi1sm7r25ochef","11:54:9":"bik21s0tchfedg4p7m3qja","12:66:11":"k9p4dgajcho58l3q2rt0ef6n","7:21:6":"4pk92rjahco5q3","8:21:6":"267sq8mc9i0rk3l1","8:22:6":"5dq84paj2femg7r3","8:28:7":"jafe3qchbil81sp4","9:28:7":"e4hcdkp9f71sjar2mi","9:29:7":"r2n6k9aj5ofhgd0tl8","9:36:8":"2rib3q8l1sn65ot0ja","10:36:8":"kg3qjafr5o6nhc7mbiel","10:37:8":"jb2me9g16ar35l8h7n4s","10:38:8":"7mr2j6ibp4nd9k1scgt0","10:45:9":"s1jabidg4p7m0tn65ohc","11:45:9":"h6m82qs4t19kogajcl7nbi","11:46:9":"p9f86a3qh0o4j2e51gcbn7","11:47:9":"gd4p7mbs3qhc5o0tefajr2","11:55:10":"n6p4r2efk9chgd5ojam78l","12:55:10":"ef1mo5ibt7chdg9k846n0lq3","12:56:10":"1lbepar83qn2i59oj4gch6md","12:57:10":"r83qgo5kibp47n6hf0ja9ml1"}; // mathematical geometry fallbacks, generated and verified locally; no external assets
function activeGraph(p,points=GRID_PTS,cleared=[]){
 const n=p.length/2,adj=new Uint16Array(n),pairs=[],done=new Set(cleared);
 for(let i=0;i<n;i++)if(!done.has(i))for(let j=i+1;j<n;j++)if(!done.has(j)&&cross(points[p[2*i]],points[p[2*i+1]],points[p[2*j]],points[p[2*j+1]])){adj[i]|=1<<j;adj[j]|=1<<i;pairs.push([i,j])}
 return {adj,pairs,k:pairs.length}
}
function minimumCover(adj){
 let best=0,n=adj.length;
 function pop(x){let c=0;while(x){x&=x-1;c++}return c}
 function rec(avail,k){if(!avail){best=Math.max(best,k);return}if(k+pop(avail)<=best)return;const v=31-Math.clz32(avail&-avail),rest=avail&~(1<<v);rec(rest&~adj[v],k+1);rec(rest,k)}
 rec((1<<n)-1,0);return n-best
}
function isolatedPairs(p,points,cleared){
 const g=activeGraph(p,points,cleared),done=new Set(cleared),out=[];
 for(let i=0;i<p.length/2;i++)if(!done.has(i)&&g.adj[i]===0)out.push(i);
 return out
}
function activeOccupancy(p,cleared){
 const done=new Set(cleared),out=[];for(let i=0;i<p.length;i++)if(!done.has(Math.floor(i/2)))out.push(p[i]);return out
}
function legalHintPath(current,target,points,cleared=[]){
 const done=new Set(cleared),p=current.slice(),out=[];
 for(let t=0;t<target.length;t++){
  if(done.has(Math.floor(t/2))||p[t]===target[t])continue;
  let blocker=p.findIndex((x,i)=>!done.has(Math.floor(i/2))&&x===target[t]);
  if(blocker>=0){
   const occupied=activeOccupancy(p,cleared),unusedTarget=target.filter((_,i)=>!done.has(Math.floor(i/2)));
   let free=points.findIndex((_,idx)=>!occupied.includes(idx)&&!unusedTarget.includes(idx));if(free<0)free=points.findIndex((_,idx)=>!occupied.includes(idx));
   if(free<0)throw Error('no free socket');out.push([blocker,free]);p[blocker]=free
  }
  out.push([t,target[t]]);p[t]=target[t]
 }
 return out
}
function solveWithClearing(current,target,points=GRID_PTS,initial=[]){
 const p=current.slice(),cleared=[...initial],moves=[];
 let fresh=isolatedPairs(p,points,cleared);cleared.push(...fresh);
 for(let attempts=0;cleared.length<p.length/2&&attempts<200;attempts++){
  const next=legalHintPath(p,target,points,cleared)[0];
  if(!next)throw Error('active geometry unexpectedly unsolved');
  const [i,to]=next;if(cleared.includes(i>>1)||activeOccupancy(p,cleared).includes(to))throw Error('illegal constructive move');
  p[i]=to;moves.push(next);cleared.push(...isolatedPairs(p,points,cleared))
 }
 if(cleared.length!==p.length/2)throw Error('campaign path not solved');
 return moves
}
function gridExpected(level,z){
 const band=Math.min(8,Math.floor((level-1)/111)),count=4+band,begin=band*111+1,end=band===8?MAX_LEVEL:begin+110;
 const maxCross=count*(count-1)/2,desired=Math.min(maxCross,Math.max(2,Math.floor(CROSS_BANDS[band]+(CROSS_BANDS[band+1]-CROSS_BANDS[band])*(level-begin)/(end-begin))+[-1,0,1,2][z-1]));
 const goal=(n,k)=>Math.min(n-1,Math.max(2,Math.floor((n-1)*Math.pow(k/(n*(n-1)/2),.7))));
 let minimum=goal(count,desired);
 for(let prior=0;prior<band;prior++){const n=4+prior,k=Math.min(n*(n-1)/2,Math.max(2,CROSS_BANDS[prior+1]+[-1,0,1,2][z-1]));minimum=Math.max(minimum,goal(n,k))}
 return {count,desired,minimum}
}
const GRID_OVERRIDES={"1:612":"al2jhcdg4pr06n7mt8","1:864":"7ld56m3q8tibne2rf0chp4","1:952":"gd1sq35ik9fpjm2r0tn6obe4","1:960":"gc3lq2imajf1dhn8ber9p4o5","4:670":"fdchekn64ps1lb9rgiq8","4:785":"ibt0r2k9n47mq36hc5pa8l","4:792":"3sbcao0lf68qj4i97tp5dg","4:894":"m04pdhcfq96g3lr1ie7ns2o5","4:895":"r2jacm3q5dbi1sn7p46he98k","4:896":"s79k3qdgm05on6fehct8lpbi","4:907":"2r4po5bihcn6ajk93qgf1s7m"};
function gridStart(level,z,count,desired,minimum){
 const override=GRID_OVERRIDES[z+':'+level];if(override)return Array.from(override,c=>parseInt(c,36));
 const random=rng((Math.imul(level,1103515245)^z*7549^0x6a09e667)>>>0),all=Array.from({length:30},(_,i)=>i),opposite=()=>shuffled(all.slice(0,15),random).slice(0,count).flatMap(i=>random()<.5?[i,29-i]:[29-i,i]),randomStart=()=>shuffled(all,random).slice(0,count*2);
 function mutate(p){let q=p.slice(),i=Math.floor(random()*q.length);if(random()<.7){let j=Math.floor(random()*q.length);[q[i],q[j]]=[q[j],q[i]]}else{const free=all.filter(i=>!q.includes(i));q[i]=free[Math.floor(random()*free.length)]}return q}
 let p,best=null,bscore=1e9;
 for(let i=0;i<2500;i++){
  if(i%35===0)p=(random()<.5?opposite:randomStart)();else p=mutate(p);
  const g=activeGraph(p),bad=g.adj.some(x=>!x);let d=Math.abs(g.k-desired)*3+(bad?4:0);
  if(g.k===desired){const cover=minimumCover(g.adj);d+=Math.abs(cover-minimum)*2;if(d===0)return p}
  if(d<bscore){best=p;bscore=d}
  if(d>2&&best&&random()<.55)p=best
 }
 // A tiny proof-checked geometry per difficulty tuple prevents any unbounded
 // search on rare hard seeds. Reflection + rope permutation varies its layout.
 const code=GRID_TEMPLATE[count+':'+desired+':'+minimum];if(!code)throw Error('missing campaign geometry');
 const mirrorX=random()<.5,mirrorY=random()<.5,pairs=[];
 for(let i=0;i<code.length;i+=2){
  const pair=[code[i],code[i+1]].map(x=>{const n=parseInt(x,36),c=n%6,r=Math.floor(n/6);return (mirrorY?4-r:r)*6+(mirrorX?5-c:c)});
  pairs.push(random()<.5?pair.reverse():pair)
 }
 return shuffled(pairs,random).flat()
}
function buildLevel(level,z=difficulty){
 if(!Number.isInteger(level)||level<1||level>MAX_LEVEL||!Number.isInteger(z)||z<1||z>4)throw Error('invalid level');
 const {count,desired,minimum}=gridExpected(level,z),start=gridStart(level,z,count,desired,minimum);
 const r=rng((Math.imul(level,1779033703)^z*2654435761^0xbb67ae85)>>>0);
 // Every target rope occupies two neighboring sockets, never intersecting.
 const pairIds=shuffled([...Array(15).keys()],r).slice(0,count);
 const target=pairIds.flatMap(i=>{const y=Math.floor(i/3),x=2*(i%3),a=y*6+x,p=[a,a+1];return r()<.5?p.reverse():p});
 const graph=activeGraph(start);if(graph.k!==desired||graph.adj.some(x=>!x)||minimumCover(graph.adj)!==minimum||activeGraph(target).k)throw Error('invalid grid campaign geometry');
 const solution=legalHintPath(start,target,GRID_PTS),clearSolution=solveWithClearing(start,target,GRID_PTS),margin=Math.max(2,7-Math.floor((level-1)/200)-(z-2));
 return {level,count,target,start,limit:Math.max(8,clearSolution.length+margin),solution,clearSolution,crossings:desired,minMoves:minimum,free:GRID_PTS.length-start.length,layout:'grid'}
}
function validCleared(c,n){return Array.isArray(c)&&c.every(i=>Number.isInteger(i)&&i>=0&&i<n/2)&&new Set(c).size===c.length}
function validPositions(p,n,points,cleared=[]){if(!Array.isArray(p)||p.length!==n||!validCleared(cleared,n)||!p.every(x=>Number.isInteger(x)&&x>=0&&x<points.length))return false;const active=activeOccupancy(p,cleared);return new Set(active).size===active.length}
function saved(){try{let s=JSON.parse(localStorage.getItem(KEY)||'null');return s&&typeof s==='object'?s:null}catch(_){return null}}
let old=saved(),oldLevel=old&&Number.isInteger(old.level)&&old.level>0?old.level:1;
let level=Math.min(MAX_LEVEL,oldLevel),puzzleDifficulty=old&&Number.isInteger(old.difficulty)&&old.difficulty>=1&&old.difficulty<=4?old.difficulty:difficulty;
let layout='grid',legacyKind=null,legacyLevel=null,puzzle=null;
function pointsFor(kind){return kind==='perimeter'?LEGACY_PTS:GRID_PTS}
if(old&&Array.isArray(old.pos)){
 if(old.schema===SCHEMA&&old.layout==='perimeter'){
  layout='perimeter';legacyKind=old.legacyKind==='legacy'?'legacy':'304';legacyLevel=Number.isInteger(old.legacyLevel)&&old.legacyLevel>0?old.legacyLevel:oldLevel
 }else if(old.schema===2){
  layout='perimeter';legacyKind=Number.isInteger(old.legacyLevel)&&old.legacyLevel>0?'legacy':'304';legacyLevel=legacyKind==='legacy'?old.legacyLevel:oldLevel
 }else if(old.schema!==SCHEMA){layout='perimeter';legacyKind='legacy';legacyLevel=oldLevel}
}
try{
 puzzle=layout==='perimeter'?(legacyKind==='legacy'?buildLegacyLevel(legacyLevel,puzzleDifficulty):build304Level(Math.min(MAX_LEVEL,legacyLevel),puzzleDifficulty)):buildLevel(level,puzzleDifficulty)
}catch(_){layout='grid';legacyKind=null;legacyLevel=null;puzzleDifficulty=difficulty;puzzle=buildLevel(level,puzzleDifficulty)}
let points=pointsFor(layout);
const oldCleared=old&&old.schema===SCHEMA&&validCleared(old.cleared,puzzle.start.length)?old.cleared:[];
if(layout==='perimeter'&&(!old||!validPositions(old.pos,puzzle.start.length,points,oldCleared))){
 layout='grid';legacyKind=null;legacyLevel=null;puzzleDifficulty=difficulty;puzzle=buildLevel(level,puzzleDifficulty);points=GRID_PTS
}
let pos=puzzle.start.slice(),moves=0,history=[],cleared=[],won=false,records=old&&old.records&&typeof old.records==='object'?old.records:{},selected=-1,highlight=null,drag=null,message='Bir ucu boş yuvaya taşı, süsleri ağaca indir.';
const previousHigh=Math.max(oldLevel,old&&Number.isInteger(old.highestLevel)?old.highestLevel:1,old&&Number.isInteger(old.legacyHighestLevel)?old.legacyHighestLevel:1);
let highestLevel=Math.min(MAX_LEVEL,previousHigh),legacyHighestLevel=previousHigh>MAX_LEVEL?previousHigh:null;
if(old&&validPositions(old.pos,puzzle.start.length,points,oldCleared)&&Number.isInteger(old.moves)&&old.moves>=0&&old.moves<=100000){
 pos=old.pos.slice();moves=old.moves;cleared=oldCleared.slice();
 history=Array.isArray(old.history)?old.history.flatMap(h=>{
  const c=h&&old.schema===SCHEMA&&validCleared(h.cleared,pos.length)?h.cleared:[];if(!h||!validPositions(h.pos,pos.length,points,c)||!Number.isInteger(h.moves)||h.moves<0||h.moves>=moves)return [];
  return [{pos:h.pos.slice(),moves:h.moves,cleared:[...c,...isolatedPairs(h.pos,points,c)].sort((a,b)=>a-b)}]
 }).slice(-200):[];
}
cleared.push(...isolatedPairs(pos,points,cleared));cleared.sort((a,b)=>a-b);won=cleared.length===pos.length/2;
function save(){
 try{highestLevel=Math.max(highestLevel,level);localStorage.setItem(KEY,JSON.stringify({schema:SCHEMA,layout,legacyKind,legacyLevel,level,highestLevel,legacyHighestLevel,difficulty:puzzleDifficulty,pos,moves,history,cleared,records}))}catch(_){}
}
function svg(tag,atts={}){const e=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(atts))e.setAttribute(k,String(v));return e}
const board=$('board'),defs=board.querySelector('defs'),tree=$('tree'),treeDefs=tree.querySelector('defs');
const reducedMotion=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
function radial(id,c){
 const g=svg('radialGradient',{id,cx:'.31',cy:'.25',r:'.86'});
 for(const [offset,color] of [['0%',c[2]],['21%',c[0]],['62%',c[0]],['100%',c[1]]])g.append(svg('stop',{offset,'stop-color':color}));
 return g
}
for(let i=0;i<COLORS.length;i++){defs.append(radial('pin'+i,COLORS[i]),radial('ball'+i,COLORS[i]));treeDefs.append(radial('treeball'+i,COLORS[i]))}
const TREE_SLOTS=[[159,89],[199,92],[141,128],[217,130],[168,120],[192,135],[115,180],[245,180],[152,178],[208,182],[181,169],[188,197],[94,229],[265,230],[128,228],[231,230],[159,231],[201,230],[114,240],[250,242],[143,244],[218,246],[169,245],[192,246]];
let motion=null,frameId=0,fxEpoch=0,fades=[],flying=new Set(),treeStamp='';
const now=()=>performance.now(),alive=i=>!cleared.includes(Math.floor(i/2));
function scheduleRender(){if(!frameId)frameId=requestAnimationFrame(()=>{frameId=0;render()})}
function point(i){
 if(drag&&drag.i===i&&drag.moved)return drag.point;
 if(motion&&motion.i===i){const t=Math.min(1,(now()-motion.at)/motion.ms),e=1-Math.pow(1-t,3);return [motion.from[0]+(motion.to[0]-motion.from[0])*e,motion.from[1]+(motion.to[1]-motion.from[1])*e]}
 return points[pos[i]]
}
function socketVisual(p,n,hover){
 const state=(highlight&&highlight.to===n?' hint':'')+(hover===n?' target':'');
 const g=svg('g',{class:'socket'+state,'data-socket':n,role:'button',tabindex:selected>=0?'0':'-1','aria-label':(n+1)+'. boş yuva',transform:'translate('+p[0]+','+p[1]+')'});
 g.append(svg('circle',{r:22,fill:'transparent'}),svg('circle',{r:18,class:'socket-rim'}),svg('circle',{r:16.7,class:'socket-cavity'}),svg('path',{d:'M-12 9Q0 20 12 9',class:'socket-highlight'}));return g
}
// At rest the rendered cord is exactly its logical straight segment. Only
// the moving end flexes on drag or during the short return-to-socket animation.
function curve(a,b,bend){
 const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy)||1,nx=-dy/len,ny=dx/len;
 const c=[a[0]+dx*.31+nx*bend,a[1]+dy*.31+ny*bend],d=[a[0]+dx*.69+nx*bend*.64,a[1]+dy*.69+ny*bend*.64];
 const path=bend?'M'+a.join(' ')+' C'+c.join(' ')+' '+d.join(' ')+' '+b.join(' '):'M'+a.join(' ')+' L'+b.join(' ');
 const samples=[];let total=0,previous=null;
 for(let k=0;k<=24;k++){const t=k/24,m=1-t,p=bend?[m*m*m*a[0]+3*m*m*t*c[0]+3*m*t*t*d[0]+t*t*t*b[0],m*m*m*a[1]+3*m*m*t*c[1]+3*m*t*t*d[1]+t*t*t*b[1]]:[a[0]+dx*t,a[1]+dy*t];if(previous)total+=Math.hypot(p[0]-previous[0],p[1]-previous[1]);samples.push({p,s:total});previous=p}
 function at(s){
  s=Math.max(0,Math.min(total,s));let j=1;while(j<samples.length-1&&samples[j].s<s)j++;
  const p=samples[j-1],q=samples[j],span=Math.max(.01,q.s-p.s),t=(s-p.s)/span,ux=(q.p[0]-p.p[0])/span,uy=(q.p[1]-p.p[1])/span;
  return [p.p[0]+(q.p[0]-p.p[0])*t,p.p[1]+(q.p[1]-p.p[1])*t,-uy,ux]
 }
 return {path,len:total,at}
}
function ropeBend(i,a,b){
 if(drag&&drag.moved&&Math.floor(drag.i/2)===i){const direction=drag.i%2?1:-1,shift=Math.hypot(drag.point[0]-drag.start[0],drag.point[1]-drag.start[1]);return direction*Math.min(21,Math.hypot(b[0]-a[0],b[1]-a[1])*.15,6+shift*.13)}
 if(motion&&Math.floor(motion.i/2)===i){const t=Math.max(0,1-(now()-motion.at)/motion.ms);return (motion.i%2?1:-1)*Math.min(14,Math.hypot(b[0]-a[0],b[1]-a[1])*.12)*t}
 return 0
}
function offsetPoint(c,s,offset){const q=c.at(s);return [(q[0]+q[2]*offset).toFixed(1),(q[1]+q[3]*offset).toFixed(1)].join(' ')}
function offsetPath(c,offset){let d='';for(let k=0;k<=24;k++)d+=(k?' L':'M')+offsetPoint(c,c.len*k/24,offset);return d}
function stripeD(c,w,i){
 let d='',n=0;const r=w*.49;
 for(let s=8;s<c.len-10;s+=17.8+Math.sin(++n*2.2+i)*1.5){const end=Math.min(s+8.4+Math.cos(n*2.9+i)*1.4,c.len-7);if(end<=s)continue;
  d+='M'+offsetPoint(c,s-3.2,-r)+' Q'+offsetPoint(c,s+2.6,-r*.12)+' '+offsetPoint(c,s+3.7,r)+' L'+offsetPoint(c,end+3.7,r)+' Q'+offsetPoint(c,end+2.6,-r*.12)+' '+offsetPoint(c,end-3.2,-r)+' Z';
 }
 return d
}
function ball(group,x,y,r,i,treeBall=false){
 const color=COLORS[i];group.append(svg('rect',{x:x-r*.25,y:y-r-3.5,width:r*.5,height:4.5,rx:1.3,fill:'#dfbb66',stroke:'#ab8748','stroke-width':.5}),svg('circle',{cx:x+1,cy:y+1.8,r:r+.5,fill:'#15527d',opacity:.25}),svg('circle',{cx:x,cy:y,r,fill:'url(#'+(treeBall?'treeball':'ball')+i+')',stroke:color[1],'stroke-width':.5}),svg('circle',{cx:x-r*.32,cy:y-r*.4,r:r*.15,fill:'#fff',opacity:.85}))
}
function ornamentAnchor(c,t){
 const a=c.at(c.len*t);return {x:a[0],y:a[1],dropY:a[1]+(t<.5?19:25)}
}
function drawRopeAt(i,a,b,bend=0,fading=false){
 const c=COLORS[i],cable=curve(a,b,bend);if(!(cable.len>.001))return [];
 const w=10.6-(bend?Math.min(.7,Math.abs(bend)/30):0),selectedRope=!fading&&selected>=0&&Math.floor(selected/2)===i;
 const shadow=svg('path',{d:cable.path,transform:'translate(1.3 2.2)',class:'rope-shadow',stroke:'#245b80','stroke-width':w+2.0,opacity:.28});
 const g=svg('g',{'pointer-events':'none',class:bend?'rope-active':''});
 if(selectedRope)g.append(svg('path',{d:cable.path,class:'rope-outline',stroke:'#fff8c6','stroke-width':w+4.5,opacity:.8}));
 g.append(svg('path',{d:cable.path,class:'rope-body',stroke:c[1],'stroke-width':w+1.45,opacity:.9}),
  svg('path',{d:cable.path,class:'rope-body',stroke:'#d5e6ed','stroke-width':w}),
  svg('path',{d:cable.path,class:'rope-body',stroke:'#fffdf5','stroke-width':w-2.1}),
  svg('path',{d:stripeD(cable,w,i).trim(),fill:c[0],stroke:'none','pointer-events':'none'}),
  svg('path',{d:offsetPath(cable,w*.32),class:'rope-sheen',stroke:'#16344d','stroke-width':1.8,opacity:.22}),
  svg('path',{d:offsetPath(cable,-w*.21),class:'rope-sheen',stroke:'#fff','stroke-width':3.1,opacity:.27}),
  svg('path',{d:offsetPath(cable,-w*.28),class:'rope-sheen',stroke:'#fff','stroke-width':1.05,opacity:.86}),
  svg('path',{d:offsetPath(cable,w*.05),class:'rope-sheen',stroke:'#fff','stroke-width':.55,opacity:.22}));
 // Both ornaments visibly hang from the cord, then become the two tree rewards.
 for(const t of [.39,.61]){const h=ornamentAnchor(cable,t);g.append(svg('line',{x1:h.x,y1:h.y+2,x2:h.x,y2:h.dropY-4,stroke:'#e6c978','stroke-width':1.15,opacity:.92}));ball(g,h.x,h.dropY,5.6,i)}
 return [shadow,g]
}
function drawRope(i){const a=point(i*2),b=point(i*2+1);return drawRopeAt(i,a,b,ropeBend(i,a,b))}
function drawPegAt(i,p,ghost=false){
 const color=Math.floor(i/2),c=COLORS[color],active=!ghost&&!!drag&&drag.i===i&&drag.moved;
 const attrs={class:'pin'+(!ghost&&selected===i?' selected':'')+(!ghost&&highlight&&highlight.i===i?' hint':'')+(active?' dragging':''),transform:'translate('+p[0]+','+p[1]+')'};
 if(!ghost)Object.assign(attrs,{'data-pin':i,role:'button',tabindex:'0','aria-label':c[3]+' '+(color+1)+'. ipin '+(i%2?'ikinci':'birinci')+' ucu','aria-pressed':selected===i});else attrs['pointer-events']='none';
 const g=svg('g',attrs);
 g.append(svg('circle',{r:22,fill:'transparent'}),svg('ellipse',{rx:17.2,ry:16.4,cx:1.2,cy:3.1,fill:'#285b81',opacity:.39}),svg('circle',{r:16.7,fill:c[1],stroke:'#234b71','stroke-width':.8,class:'pin-ring'}),svg('circle',{r:15.2,cy:-.7,fill:'url(#pin'+color+')',stroke:c[1],'stroke-width':.6}),svg('path',{d:'M-11.5 -4Q-8.5 -12.8 1.5 -12.4',fill:'none',stroke:c[2],'stroke-width':2.0,opacity:.8,'stroke-linecap':'round'}),svg('circle',{r:8.0,cy:.6,fill:c[1],stroke:'#163f62aa','stroke-width':.55}),svg('circle',{r:6.1,cy:.8,fill:'#386e97',stroke:'#174362','stroke-width':.7}),svg('path',{d:'M-4 -1Q0 -5 4 -1',stroke:'#203b57','stroke-width':1.5,opacity:.75,fill:'none','stroke-linecap':'round'}),svg('ellipse',{rx:4.8,ry:4.3,cx:0,cy:1,fill:'#fffdf4',stroke:'#d1e3f2','stroke-width':.6}),svg('path',{d:'M-6 4Q0 9 6 4',stroke:c[2],'stroke-width':1.15,opacity:.9,fill:'none','stroke-linecap':'round'}));
 return g
}
function screenPoint(svgEl,x,y){const ct=svgEl.getScreenCTM();if(!ct)return [0,0];const p=svgEl.createSVGPoint();p.x=x;p.y=y;const s=p.matrixTransform(ct);return [s.x,s.y]}
function drawTree(){
 const stamp=cleared.join(',')+'|'+[...flying].sort().join(',');if(stamp===treeStamp)return;treeStamp=stamp;
 const root=$('treeOrnaments');root.replaceChildren();
 for(const i of cleared)if(!flying.has(i)){const g=svg('g',{'data-ornaments':i});for(let j=0;j<2;j++){const [x,y]=TREE_SLOTS[i*2+j];g.append(svg('line',{x1:x,y1:y-16,x2:x,y2:y-7,stroke:'#e4bc58','stroke-width':1.3,opacity:.94}));ball(g,x,y,7.6,i,true)}root.append(g)}
}
function cancelRewards(){fxEpoch++;fades=[];flying.clear();$('rewardFX').replaceChildren();treeStamp=''}
function rewardPair(i){
 if(reducedMotion)return;
 const a=points[pos[i*2]].slice(),b=points[pos[i*2+1]].slice(),cable=curve(a,b,0),token=fxEpoch,c=COLORS[i];
 const from=[.39,.61].map(t=>{const h=ornamentAnchor(cable,t);return screenPoint(board,h.x,h.dropY)});
 const dest=[0,1].map(j=>screenPoint(tree,...TREE_SLOTS[i*2+j]));
 fades.push({i,a,b,at:now()});flying.add(i);
 const fx=$('rewardFX');let finished=0;
 for(let j=0;j<2;j++){
  const [sx,sy]=from[j],[tx,ty]=dest[j],orb=document.createElement('i');orb.className='flying-ball';orb.style.cssText='left:'+(sx-10.5)+'px;top:'+(sy-10.5)+'px;--color:'+c[0]+';--dark:'+c[1]+';--light:'+c[2];fx.append(orb);
  for(let k=0;k<6;k++){const spark=document.createElement('i'),angle=k*Math.PI/3,r=12+7*(k%2);spark.className='spark';spark.style.left=(sx-2)+'px';spark.style.top=(sy-2)+'px';fx.append(spark);if(typeof spark.animate==='function')spark.animate([{transform:'scale(.4)',opacity:1},{transform:'translate('+Math.cos(angle)*r+'px,'+Math.sin(angle)*r+'px) scale(.1)',opacity:0}],{duration:315,fill:'forwards'});setTimeout(()=>spark.remove(),360)}
  const finish=()=>{if(!orb.isConnected)return;orb.remove();if(token!==fxEpoch)return;finished++;if(finished===2){flying.delete(i);treeStamp='';render()}};
  if(typeof orb.animate==='function'){const n=orb.animate([{transform:'translate(0,0) scale(.8)',offset:0},{transform:'translate('+((tx-sx)*.45)+'px,'+((ty-sy)*.26-18)+'px) scale(1.1)',offset:.46},{transform:'translate('+(tx-sx)+'px,'+(ty-sy)+'px) scale(.7)',offset:1}],{duration:560+j*70,delay:110+j*40,easing:'cubic-bezier(.22,.68,.28,1)',fill:'forwards'});n.onfinish=finish;setTimeout(finish,850+j*80)}else setTimeout(finish,180)
 }
}
function render(){
 if(motion&&now()-motion.at>=motion.ms)motion=null;
 fades=fades.filter(f=>now()-f.at<270);
 const intersections=activeGraph(pos,points,cleared).pairs,remaining=pos.length/2-cleared.length;
 $('level').textContent=level+' / '+MAX_LEVEL;$('moves').textContent=moves+'/'+puzzle.limit;$('movesBox').classList.toggle('over',moves>puzzle.limit);
 $('ropeCount').textContent=remaining+' / '+pos.length/2;$('crossCount').textContent=intersections.length;$('ornamentCount').textContent=cleared.length*2+' / '+pos.length;
 const progress=Math.min(MAX_LEVEL,level-1+(won?1:0));$('campaignProgress').style.width=(progress/MAX_LEVEL*100)+'%';$('progress').setAttribute('aria-valuenow',progress);
 $('feedback').textContent=message;
 $('crossings').textContent=remaining?(moves>puzzle.limit?'Hedef aşıldı, devam edebilirsin.':'Boş yuva: '+(points.length-remaining*2)+' · Her çözülen ip iki süs verir.'):'Bütün süsler ağaçta!';
 $('undo').disabled=!history.length||won;$('hint').disabled=won;
 board.setAttribute('viewBox',layout==='perimeter'?'0 0 360 360':'0 0 360 300');
 const sockets=$('sockets'),ropes=$('ropes'),pins=$('pins');sockets.replaceChildren();ropes.replaceChildren();pins.replaceChildren();
 const occupied=activeOccupancy(pos,cleared),hover=drag&&drag.moved?nearestFree(drag.point):-1;
 points.forEach((p,n)=>{if(occupied.includes(n)&&!(drag&&drag.moved&&pos[drag.i]===n))return;sockets.append(socketVisual(p,n,hover))});
 let order=[...Array(pos.length/2).keys()].filter(i=>!cleared.includes(i)),top=drag&&drag.moved?Math.floor(drag.i/2):selected>=0?Math.floor(selected/2):-1;
 if(top>=0&&order.includes(top)){order=order.filter(i=>i!==top);order.push(top)}
 for(let i of order)ropes.append(...drawRope(i));
 let pinOrder=[...Array(pos.length).keys()].filter(alive);if(drag&&drag.moved&&pinOrder.includes(drag.i)){pinOrder=pinOrder.filter(i=>i!==drag.i);pinOrder.push(drag.i)}for(let i of pinOrder)pins.append(drawPegAt(i,point(i)));
 for(const f of fades){const opacity=Math.max(0,1-(now()-f.at)/270);for(const el of drawRopeAt(f.i,f.a,f.b,0,true)){el.setAttribute('opacity',opacity);ropes.append(el)}for(const [j,p] of [[0,f.a],[1,f.b]]){const el=drawPegAt(f.i*2+j,p,true);el.setAttribute('opacity',opacity);pins.append(el)}}
 drawTree();$('win').hidden=!won||!!motion||flying.size>0||fades.length>0;
 if(won){$('stars').textContent=moves<=puzzle.limit?'★★★':'★☆☆';$('winText').textContent=level===MAX_LEVEL?'1000 seviyeyi tamamladın! Son ağacı '+moves+' hamlede süsledin.':'Seviye '+level+' tamamlandı! '+pos.length+' süs ağaçta.';$('winTitle').textContent=level===MAX_LEVEL?'İp Ustası Oldun!':'Harika!';$('next').hidden=level===MAX_LEVEL;$('next').disabled=level===MAX_LEVEL}
 if(motion||fades.length)scheduleRender()
}
function finishIfSolved(){
 if(cleared.length!==pos.length/2)return;
 won=true;const key=puzzleDifficulty+':'+(legacyLevel||level),prior=records[key];if(!Number.isInteger(prior)||moves<prior)records[key]=moves;
 message='Tebrikler, tüm süsler ağaçta!'
}
function move(i,to,releasePoint){
 if(won||i<0||i>=pos.length||!alive(i)||!Number.isInteger(to)||to<0||to>=points.length||activeOccupancy(pos,cleared).includes(to))return false;
 const from=releasePoint||point(i),before=activeGraph(pos,points,cleared).k;
 history.push({pos:pos.slice(),moves,cleared:cleared.slice()});if(history.length>200)history.shift();
 pos[i]=to;moves++;selected=-1;highlight=null;
 if(!reducedMotion)motion={i,from:from.slice(),to:points[to].slice(),at:now(),ms:165};
 const fresh=isolatedPairs(pos,points,cleared);for(const id of fresh)rewardPair(id);cleared.push(...fresh);cleared.sort((a,b)=>a-b);
 const after=activeGraph(pos,points,cleared).k;
 message=fresh.length?fresh.length*2+' yeni süs ağaca gidiyor!':after<before?'Kesişim azaldı. Devam et!':after>before?'Başka bir boş yuvayı dene.':'Hamle yapıldı. İpleri ayırmaya devam et.';
 finishIfSolved();save();render();return true
}
function select(i){if(won||!alive(i))return;selected=selected===i?-1:i;highlight=null;message=selected<0?'Bir ucu boş yuvaya taşı, süsleri ağaca indir.':'Boş bir yuva seç veya ucu sürükle.';render()}
function hint(){if(won)return;const next=legalHintPath(pos,puzzle.target,points,cleared)[0];if(!next)return;highlight={i:next[0],to:next[1]};selected=next[0];message='Parlayan ucu, işaretli boş yuvaya taşı.';render()}
function undo(){if(won||!history.length)return;const prev=history.pop();cancelRewards();motion=null;pos=prev.pos.slice();moves=prev.moves;cleared=prev.cleared.slice();won=false;selected=-1;highlight=null;drag=null;message='Son hamle ve süsler geri alındı.';save();render()}
function start(n,keepCurrent=false){
 level=Math.min(MAX_LEVEL,Math.max(1,n));if(!keepCurrent){layout='grid';legacyKind=null;legacyLevel=null;puzzleDifficulty=difficulty;points=GRID_PTS;puzzle=buildLevel(level,puzzleDifficulty)}
 cancelRewards();pos=puzzle.start.slice();moves=0;history=[];cleared=isolatedPairs(pos,points,[]);won=false;selected=-1;highlight=null;drag=null;motion=null;message='Bir ucu boş yuvaya taşı, süsleri ağaca indir.';finishIfSolved();save();render()
}
function locationPoint(e){const p=board.createSVGPoint();p.x=e.clientX;p.y=e.clientY;const c=board.getScreenCTM();if(!c)return [0,0];const out=p.matrixTransform(c.inverse());return [out.x,out.y]}
function nearestFree(p){let closest=-1,best=24*24,occupied=activeOccupancy(pos,cleared);points.forEach((pt,i)=>{if(occupied.includes(i))return;let d=(pt[0]-p[0])**2+(pt[1]-p[1])**2;if(d<=best){closest=i;best=d}});return closest}
board.addEventListener('pointerdown',e=>{if(won||drag||e.button>0)return;let g=e.target.closest('[data-pin]');if(g){const i=Number(g.getAttribute('data-pin'));if(!alive(i))return;e.preventDefault();drag={i,id:e.pointerId,start:locationPoint(e),point:locationPoint(e),moved:false};try{board.setPointerCapture(e.pointerId)}catch(_){}return}let h=e.target.closest('[data-socket]');if(h&&selected>=0){e.preventDefault();move(selected,Number(h.getAttribute('data-socket')))}});
board.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;const p=locationPoint(e);if(Math.hypot(p[0]-drag.start[0],p[1]-drag.start[1])>4)drag.moved=true;if(drag.moved){drag.point=[Math.max(3,Math.min(357,p[0])),Math.max(3,Math.min(layout==='perimeter'?357:297,p[1]))];scheduleRender()}});
board.addEventListener('pointerup',e=>{if(!drag||e.pointerId!==drag.id)return;let d=drag;drag=null;try{board.releasePointerCapture(e.pointerId)}catch(_){}if(d.moved){const to=nearestFree(locationPoint(e));if(to<0||!move(d.i,to,d.point)){if(!reducedMotion)motion={i:d.i,from:d.point,to:points[pos[d.i]],at:now(),ms:155};selected=d.i;message='Boş bir yuvaya bırakmalısın.';render()}}else select(d.i)});
board.addEventListener('pointercancel',e=>{if(drag&&drag.id===e.pointerId){drag=null;render()}});
board.addEventListener('keydown',e=>{if(e.key!=='Enter'&&e.key!==' ')return;const pin=e.target.closest('[data-pin]'),socket=e.target.closest('[data-socket]');if(pin){e.preventDefault();const i=Number(pin.getAttribute('data-pin'));select(i);const f=board.querySelector('[data-pin="'+i+'"]');if(f)f.focus()}else if(socket&&selected>=0){e.preventDefault();move(selected,Number(socket.getAttribute('data-socket')))}});
$('hint').onclick=hint;$('undo').onclick=undo;$('reset').onclick=$('resetTop').onclick=()=>start(level,true);$('replay').onclick=()=>start(level,true);$('next').onclick=()=>{if(won&&level<MAX_LEVEL)start(level+1)};
$('back').onclick=$('winBack').onclick=()=>{if(parent!==window){parent.postMessage({type:'arena-iframe-back'},location.origin);return}if(window.history.length>1)window.history.back();else location.href='index.html'};
window.ArenaIpUstasi=Object.freeze({
 state:()=>({schema:SCHEMA,layout,legacyLevel,legacyKind,level,difficulty:puzzleDifficulty,highestLevel,legacyHighestLevel,pos:pos.slice(),moves,limit:puzzle.limit,crossingCount:activeGraph(pos,points,cleared).k,target:puzzle.target.slice(),hint:highlight?{...highlight}:null,won,historySize:history.length,cleared:cleared.slice(),remaining:pos.length/2-cleared.length,ornaments:2*cleared.length,records:{...records}}),
 buildLevel:(l,z)=>buildLevel(l,z),
 countCrossings:(p,kind='grid',done=[])=>activeGraph(p,pointsFor(kind),done).k,
 solutionPath:(p,t,kind='grid',done=[])=>legalHintPath(p,t,pointsFor(kind),done).map(s=>s.slice()),
 clearSolution:(p,t,kind='grid',done=[])=>solveWithClearing(p,t,pointsFor(kind),done).map(s=>s.slice()),
 autoClear:(p,kind='grid',done=[])=>isolatedPairs(p,pointsFor(kind),done),
 sockets:(kind=layout)=>pointsFor(kind).map(p=>p.slice())
});
finishIfSolved();save();render();
})();
