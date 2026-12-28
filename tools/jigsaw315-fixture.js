(function(){
 const out=window.__jigsaw315={done:false,error:null,passed:[]};
 const q=s=>document.querySelector(s),state=()=>ArenaYapboz.durum(),sleep=n=>new Promise(r=>setTimeout(r,n));
 const req=(v,m)=>{if(!v)throw Error(m)};
 async function wait(f,m,ms=20000){for(let t=Date.now();Date.now()-t<ms;){if(f())return;await sleep(80)}throw Error(m)}
 const center=e=>{let r=e.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}};
 const board=()=>q('#ypz .tah-viewport'),screen=(x,y)=>{let r=q('#ypz .tah').getBoundingClientRect(),s=state().fit*state().zoom;return{x:r.left+x*s,y:r.top+y*s}};
 const hit=p=>document.elementFromPoint(p.x,p.y);
 let pointer=7;function fire(el,type,p,id,primary=true){el.dispatchEvent(new PointerEvent(type,{bubbles:true,cancelable:true,pointerType:'touch',pointerId:id,isPrimary:primary,button:0,buttons:type==='pointerup'||type==='pointercancel'?0:1,clientX:p.x,clientY:p.y}))}
 function drag(el,a,b,isBoard){let n=++pointer;fire(el,'pointerdown',a,n);fire(isBoard?board():el,'pointermove',b,n);fire(isBoard?board():el,'pointerup',b,n)}
 function pan(a,b){drag(board(),a,b,true)}
 function pinch(a,b,c,d){let i=++pointer,j=++pointer;fire(hit(a)||board(),'pointerdown',a,i);fire(hit(b)||board(),'pointerdown',b,j,false);fire(board(),'pointermove',c,i);fire(board(),'pointermove',d,j,false);fire(board(),'pointerup',c,i);fire(board(),'pointerup',d,j,false)}
 function near(p,x,y){return p&&Math.abs(p[0]-x)<1&&Math.abs(p[1]-y)<1}
 function select(id){return q('#ypz .loose [data-piece="'+id+'"]')}
 async function open(n){ArenaOyunGiris.ac('yapboz');q('#ogEkran [data-og=oyna]').click();await wait(()=>q('#ypz .zor [data-a=parca]'),'gallery');req(document.querySelectorAll('#ypz [data-a=sahne]').length===89,'89 gallery');q('#ypz [data-a=parca][data-i="'+n+'"]').click();q('#ypz [data-a=sahne]').click();await wait(()=>state()?.kalan===n,'open puzzle');}
 async function run(){await open(1000);let s=state(),p=s.pw,h=s.ph,el=q('#ypz .tray-grid [data-piece]'),id=+el.dataset.piece,candidate=Math.floor(s.R/2)*s.C+Math.floor(s.C/2),wrong=Math.abs(Math.floor(id/s.C)-Math.floor(candidate/s.C))<3?Math.floor(s.R/3)*s.C+Math.floor(s.C/2):candidate,x=(wrong%s.C+.5)*p,y=(Math.floor(wrong/s.C)+.5)*h;
 drag(el,center(el),screen(x,y),false);req(near(state().loose[id],x,y)&&state().done.length===0,'wrong staged');
 let a=screen(x,y),t=hit(a);req(t?.dataset.piece==id,'incorrect loose not hit-testable '+t?.className);drag(t,a,screen(x+p*.7,y),true);x+=p*.7;req(near(state().loose[id],x,y),'normal re-drag');
 // Pinch starting on a loose piece must not move or snap it.
 a=screen(x,y);let r=board().getBoundingClientRect(),b={x:Math.max(r.left+10,Math.min(r.right-10,a.x+(a.x<r.left+r.width/2?42:-42))),y:a.y};let c={x:a.x,y:a.y},d={x:b.x+(b.x>a.x?70:-70),y:b.y};
 pinch(a,b,c,d);req(state().zoom>1.5&&near(state().loose[id],x,y)&&!state().done.length,'pinch on loose cancelled drag');out.passed.push('1000 normal wrong piece re-drag and pinch on piece');
 // Use the user-facing zoom buttons; then bring staged piece into viewport.
 for(let i=0;i<3;i++)q('#ypz [data-a=zin]').click();req(state().zoom>=7.0,'high zoom');
 let dest=screen(x,y),mid=center(board());for(let i=0;i<4&&(dest.x<r.left+20||dest.x>r.right-20||dest.y<r.top+20||dest.y>r.bottom-20);i++){let from={x:mid.x,y:mid.y};let to={x:from.x+Math.max(-r.width*.42,Math.min(r.width*.42,mid.x-dest.x)),y:from.y+Math.max(-r.height*.42,Math.min(r.height*.42,mid.y-dest.y))};pan(from,to);dest=screen(x,y)}
 req(dest.x>=r.left&&dest.x<=r.right&&dest.y>=r.top&&dest.y<=r.bottom,'pan to staged piece');
 t=hit(dest);req(t?.dataset.piece==id,'zoom hit-test');let z=state().fit*state().zoom,dx=dest.x<mid.x?Math.min(20,r.right-dest.x-2):-Math.min(20,dest.x-r.left-2),ny=y;drag(t,dest,{x:dest.x+dx,y:dest.y},true);x+=dx/z;req(near(state().loose[id],x,ny)&&!state().done.length,'zoom re-drag');
 // Cancel halfway and assert existing saved logical coordinates remain.
 a=screen(x,y);t=hit(a);let k=++pointer;fire(t,'pointerdown',a,k);fire(board(),'pointermove',{x:a.x+10,y:a.y},k);fire(board(),'pointercancel',{x:a.x+10,y:a.y},k);req(near(state().loose[id],x,y)&&!state().done.length,'cancel preserves loose');
 q('#ypz [data-a=zreset]').click();req(state().zoom===1&&near(state().loose[id],x,y),'reset preserves loose');
 let other=Array.from(document.querySelectorAll('#ypz .tray-grid [data-piece]')).find(e=>{let j=+e.dataset.piece;return Math.abs((j%s.C+.5)*p-x)>p||Math.abs((Math.floor(j/s.C)+.5)*h-y)>h;});let id2=+other.dataset.piece;drag(other,center(other),screen(x,y),false);req(near(state().loose[id2],x,y)&&near(state().loose[id],x,y),'stack both staged');let top=hit(screen(x,y));req(+top.dataset.piece===id2,'latest loose piece on top');drag(top,screen(x,y),{x:5,y:innerHeight-5},true);req(!state().loose[id2]&&near(state().loose[id],x,y),'top loose returned, bottom remains');
 q('#ypz [data-a=geri]').click();q('#ypz [data-a=sahne]').click();await wait(()=>state()?.loose[id],'saved staged reload');req(near(state().loose[id],x,y),'saved position');
 a=screen(x,y);t=hit(a);drag(t,a,{x:5,y:innerHeight-5},true);req(!state().loose[id]&&!state().done.length,'return to tray');
 // A small puzzle demonstrates correct snapping and permanent lock.
 q('#ypz [data-a=geri]').click();q('#ypz [data-a=parca][data-i="25"]').click();q('#ypz [data-a=sahne]').click();await wait(()=>state()?.kalan===25,'25 puzzle');
 s=state();el=q('#ypz .tray-grid [data-piece]');id=+el.dataset.piece;let goal=screen((id%s.C+.5)*s.pw,(Math.floor(id/s.C)+.5)*s.ph);drag(el,center(el),goal,false);req(state().done.includes(id)&&state().kalan===24&&!select(id),'exact locked');req(!q('#ypz .tray-grid [data-piece="'+id+'"]'),'locked removed');out.passed.push('High zoom pan, re-drag, cancel, persistence, return to tray and exact lock');
 // Native Android route and responsive geometry on the same app entry.
 ArenaYapboz.kapat();ArenaHub.goHome();ArenaOyunGiris.ac('islem');q('#ogEkran [data-og=oyna]').click();await wait(()=>q('#isEkran:not(.hidden) #isSay button'),'Hedef Sayı actual entry');await sleep(900);
 const nums=Array.from(document.querySelectorAll('#isSay button')),ops=Array.from(document.querySelectorAll('#isIsl button'));req(nums.length===6&&ops.length===4,'Hedef buttons');
 for(const sel of ['#isSay button','#isIsl button']){let count=document.querySelectorAll(sel).length;for(let i=0;i<count;i++){let e=document.querySelectorAll(sel)[i],r=e.getBoundingClientRect();req(r.width>=44&&r.height>=44&&r.x>=0&&r.y>=0&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1,'Hedef touch bounds '+JSON.stringify({viewport:[innerWidth,innerHeight],button:[r.x,r.y,r.width,r.height,r.right,r.bottom],card:q('#isEkran').getBoundingClientRect().toJSON(),type:sel,index:i}));e.click();req(document.querySelectorAll(sel)[i].classList.contains('secili'),'Hedef click selection');}}
 out.passed.push('Hedef Sayı actual six number and four operator touch controls');
 }
 run().then(()=>out.done=true).catch(e=>{out.error=String(e.stack||e);out.done=true});
})();
