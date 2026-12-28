(function(){
 const out=window.__ok317={ready:false,done:false,error:null,passed:[]};
 const q=s=>document.querySelector(s),all=s=>Array.from(document.querySelectorAll(s)),sleep=n=>new Promise(r=>setTimeout(r,n));
 const req=(v,m)=>{if(!v)throw Error(m)};
 async function wait(f,m,ms=15000){for(let t=Date.now();Date.now()-t<ms;){if(f())return;await sleep(70)}throw Error(m)}
 const count=()=>parseInt(q('#bek .ok-kalan').textContent,10),lives=()=>q('#bek .kalpler').textContent.length-q('#bek .kalpler i').textContent.length;
 const b=()=>ArenaBulmacaEk._okKampanya(1,25),old=()=>ArenaBulmacaEk._okKampanyaLegacy(1,25),al=()=>q('#bek .okalan'),svg=()=>q('#bek .okalan svg'),group=i=>q('#bek .okg[data-i="'+i+'"]');
 const point=i=>{let e=group(i).querySelector('.cz'),v=e.points.getItem(e.points.numberOfItems-2),s=svg(),p=s.createSVGPoint();p.x=v.x;p.y=v.y;let z=p.matrixTransform(s.getScreenCTM());return{x:z.x,y:z.y}};
 const fire=(el,type,p,id=33,primary=true)=>el.dispatchEvent(new PointerEvent(type,{bubbles:true,cancelable:true,pointerType:'touch',pointerId:id,isPrimary:primary,button:0,buttons:type==='pointerup'||type==='pointercancel'?0:1,clientX:p.x,clientY:p.y}));
 let pointer=31;async function tap(i){let p=point(i),actual=document.elementFromPoint(p.x,p.y);req(actual?.closest('.okg')?.dataset.i==i,'arrow hit '+JSON.stringify([i,p,actual?.tagName,actual?.closest('.okg')?.dataset.i]));let id=++pointer;fire(actual,'pointerdown',p,id);fire(al(),'pointerup',p,id);}
 async function open(m,l){localStorage.setItem('arenaZorluk_okbulmaca',String(m));localStorage.setItem('arenaOkLabSeviye_v2_'+m,String(l));req(ArenaOyunGiris.ac('okbulmaca'),'entry');let z=q('#ogEkran [data-zr="'+m+'"]');if(z)z.click();q('#ogEkran [data-og=oyna]').click();await wait(()=>q('#bek.ok .ok-seviye')?.textContent.includes('Seviye '+l+' /'),'stage '+l);}
 async function prepare(){let o=old(),removed=o.solution[0];localStorage.setItem('arenaOkLabPartial_v2_1',JSON.stringify({sev:25,can:4,removed:[removed]}));await open(1,25);req(count()===o.oklar.length-1&&!group(removed)&&lives()===4,'legacy partial not preserved');out.passed.push('legacy partial exact board removal/lives retained');
 q('#bek [data-a=yeni]').click();let g=b();await wait(()=>count()===g.oklar.length,'reset new board');req(lives()===5,'reset lives');
 let saved=JSON.parse(localStorage.getItem('arenaOkLabPartial_v2_1'));req(saved.layout==='317'&&saved.removed.length===0,'new layout saved');
 req(g.C===12&&g.R===15&&g.bendPaths>=5&&g.density/(g.C*g.R)>.85,'dense multi-turn stage25');
 let s=svg(),r=s.getBoundingClientRect(),line=q('#bek .cz'),poly=q('#bek polygon'),dot=q('#bek circle'),p=s.createSVGPoint();p.x=0;p.y=0;let top=p.matrixTransform(s.getScreenCTM());
 req(+line.getAttribute('stroke-width')<=.13&&+dot.getAttribute('r')<=.045&&+poly.getAttribute('stroke-width')<=.03,'thin design');
 req(r.width>=innerWidth-22&&top.y-r.top<30&&top.y<innerHeight*.26&&r.bottom<=innerHeight+1,'board aligned '+JSON.stringify([r.x,r.y,r.width,r.height,top.y,innerWidth,innerHeight]));
 let paths=all('#bek .okg .cz');req(paths.length===g.oklar.length&&all('#bek .czround').length===g.oklar.length&&all('#bek .czround').filter(x=>x.getAttribute('d').includes('Q')).length>=5,'visible rounded path count');
 out.passed.push('real level25 dense thinner rounded paths, smaller arrowheads/dots and top-aligned board');out.ready=true;}
 async function run(){let g=b(),occ=new Int32Array(g.C*g.R).fill(-1);g.oklar.forEach((p,i)=>p.forEach(q=>occ[q]=i));
 let blocked=g.oklar.findIndex((p,i)=>{let a=p[p.length-2],z=p[p.length-1],dx=z%g.C-a%g.C,dy=Math.floor(z/g.C)-Math.floor(a/g.C);for(let x=z%g.C+dx,y=Math.floor(z/g.C)+dy;x>=0&&x<g.C&&y>=0&&y<g.R;x+=dx,y+=dy)if(occ[y*g.C+x]>=0&&occ[y*g.C+x]!==i)return true;return false});
 req(blocked>=0,'missing blocked arrow');let p=point(blocked),e=document.elementFromPoint(p.x,p.y),n=++pointer;fire(e,'pointerdown',p,n);req(q('#bek .ok-preview')&&lives()===5,'preview not shown');fire(al(),'pointercancel',p,n);req(!q('#bek .ok-preview')&&lives()===5,'cancel mutated lives');
 await tap(blocked);req(lives()===4&&count()===g.oklar.length,'blocked rule');await sleep(500);
 let first=g.solution[0];await tap(first);req(count()===g.oklar.length-1&&lives()===4,'legal removal');
 q('#bek [data-a=izgara]').click();req(!q('#bek .okalan circle')&&count()===g.oklar.length-1,'grid off');q('#bek [data-a=izgara]').click();req(q('#bek .okalan circle'),'grid on');
 q('#bek [data-a=geri]').click();await open(1,25);req(count()===g.oklar.length-1&&lives()===4&&!group(first),'new save resume');
 for(const i of g.solution.slice(1)){await tap(i);await sleep(16)}
 await wait(()=>q('#bek .son [data-a=sonraki]'),'win');req(ArenaBulmacaEk.okProgress(1).level===26,'progress saved');q('#bek .son [data-a=sonraki]').click();await wait(()=>q('#bek .ok-seviye').textContent.includes('Seviye 26'),'next stage');
 out.passed.push('real preview/cancel, blocked life, legal removal, grid toggle, save/resume, certified solve and next');
 q('#bek [data-a=geri]').click();localStorage.removeItem('arenaOkLabPartial_v2_1');await open(1,1);let e1=ArenaBulmacaEk._okKampanya(1,1);req(count()===e1.oklar.length,'early stage');
 for(const i of e1.solution){await tap(i);await sleep(16)}await wait(()=>q('#bek .son [data-a=sonraki]'),'early win');req(ArenaBulmacaEk.okProgress(1).level===2,'early progress');out.passed.push('real early level solved through certified arrows');
 }
 window.__ok317Run=()=>run().then(()=>out.done=true).catch(e=>{out.error=String(e.stack||e);out.done=true});
 prepare().catch(e=>{out.error=String(e.stack||e);out.done=true;});
})();
