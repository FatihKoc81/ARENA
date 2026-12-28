(function(W){
"use strict";
W.__quickmatchFixture=function(){
 const now=Date.now(), active=new Set(["canliSalon","yuzbir","okey","batak","mangala","bilardo","checkers","miniSudoku"]), list={},rooms={};
 function room(k,g,us,options={}){
  let t=now-(options.age||1000),u={},s={};us.forEach((id,i)=>{u[id]={ad:"User "+id,oturum:"session"+i,t:t,bot:id==="robot"};s[i]=id});
  list[k]={oyun:g,kisi:us.length,t,durum:"bekliyor",hizli:true,...options.ad};
  rooms[k]={oyun:g,t,kur:us[0],uye:u,koltuk:s,acik:true,durum:"bekliyor",hizli:true,...options.room};
 }
 room("A0001","mangala",["m1"]);room("A0002","mangala",["m2"],{age:2000});room("A0003","mangala",["m2"],{age:4000});
 room("A0004","okey101",["o1","o2","o3"],{ad:{hizli:undefined},room:{hizli:undefined,bz:{n:3,t:now+30000}}});
 room("A0005","batak",["self"]);room("A0006","tavla",["robot"]);room("A0007","bilardo",["expired"],{age:50000});
 room("A0008","miniSudoku",["solo"]);room("A0009","poker",["retired"]);room("A0010","bilardo",["cancel"],{room:{durum:"iptal"}});
 room("A0011","bilardo",["stale"],{room:{uye:{}}});room("A0012","checkers",["full","full2"]);room("A0013","tavla",["manual"],{ad:{hizli:false}});
 room("A0014","okey",["botdeadline"],{room:{bz:{n:1,t:now-100}}});room("A0015","okey",["spectator"],{room:{koltuk:{}}});
 let best=ArenaQuickMatch.rank(list,rooms,"self",now,active);
 if(!best||best.id!=="yuzbir"||best.code!=="A0004"||best.count!==3)throw Error("rank mismatch "+JSON.stringify(best));
 delete list.A0004;
 best=ArenaQuickMatch.rank(list,rooms,"self",now,active);
 if(!best||best.id!=="mangala"||best.count!==2||best.code!=="A0001")throw Error("dedup mismatch "+JSON.stringify(best));
 delete list.A0001;delete list.A0002;delete list.A0003;
 if(ArenaQuickMatch.rank(list,rooms,"self",now,active)!==null)throw Error("invalid queues counted");
 room("A0020","tavla",["t1"],{age:2000});room("A0021","mangala",["m3"],{age:1000});
 best=ArenaQuickMatch.rank(list,rooms,"self",now,active);
 if(!best||best.id!=="mangala")throw Error("freshness tiebreak mismatch");
 return {list,rooms,now,active:Array.from(active),selected:best};
};
})(typeof window!=="undefined"?window:globalThis);
/* Disposable offline WebView integration: mock only existing data source and
   destinations; dispatch actual home nav button, never connect to real backend. */
if(typeof window!=="undefined")window.__quickmatchRun=async function(){
 const m=window.__matchMock={...__quickmatchFixture(),online:true,joined:[],messages:[],reads:[],auth:{currentUser:{uid:'self'}}};
 const out=window.__quickmatchResult={done:false,passed:[],error:null};
 const save={firebase:window.firebase,katil:window.ArenaOda.katil,sor:window.Ekonomi.sor,last:localStorage.getItem('azSonOyun')};
 const snap=v=>({val:()=>v});
 const sleep=ms=>new Promise(ok=>setTimeout(ok,ms));
 async function wait(f,what){for(let t=Date.now();Date.now()-t<12000;){if(f())return;await sleep(80);}throw Error(what);}
 function req(x,msg){if(!x)throw Error(msg);}
 function ref(key){
  const value=()=>{m.reads.push(key);if(m.fail&&key.includes('/salon/'))throw Error('denied');
   if(key==='.info/connected')return m.online;if(key==='.info/serverTimeOffset')return 0;
   if(key.endsWith('/salon/ilan'))return m.list;
   if(key.includes('/salon/ilan/'))return m.list[key.split('/').pop()]||null;
   if(key.includes('/salon/oda/'))return m.rooms[key.split('/').pop()]||null;throw Error(key);
  };
  return {child:k=>ref(key+'/'+k),orderByChild:()=>ref(key),startAt:()=>ref(key),get:async()=>snap(value()),once:async()=>snap(value()),on:(type,cb,err)=>{Promise.resolve().then(value).then(v=>cb(snap(v)),err)},off:()=>{}};
 }
 try{
  window.firebase={apps:[{}],auth:()=>m.auth,database:()=>({ref})};window.ArenaOda.katil=code=>m.joined.push(code);
  window.Ekonomi.sor=(title,text)=>m.messages.push(text);localStorage.setItem('azSonOyun','miniSudoku');
  await wait(()=>document.documentElement.classList.contains('az-home')&&document.querySelector('[data-az-nav=play]'),'home not visible');
  const click=()=>document.querySelector('[data-az-nav=play]').click();
  click();await wait(()=>m.joined.length===1,'no ranked route');req(m.joined[0]==='A0021','wrong room');click();await sleep(1200);req(m.joined.length===1,'duplicate route');
  m.list={};m.rooms={};click();await wait(()=>m.messages.some(x=>x.includes('oyuncu yok')),'empty hint');await sleep(1200);
  m.fail=true;click();await wait(()=>m.messages.some(x=>x.includes('ulaşılamıyor')),'unavailable hint');req(m.joined.length===1,'unexpected fallback');
  out.passed.push('Actual Hemen Oyna nav ranked room, no Sudoku fallback, debounce, empty/error');
 }catch(e){out.error=String(e.stack||e);}
 finally{window.firebase=save.firebase;window.ArenaOda.katil=save.katil;window.Ekonomi.sor=save.sor;if(save.last===null)localStorage.removeItem('azSonOyun');else localStorage.setItem('azSonOyun',save.last);out.done=true;}
};
