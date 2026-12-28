/* Fresh disposable actual WebView; no production auth, no network.
   Real packaged game-entry/room/bot paths execute against an in-memory RTDB
   contract with atomic transactions and listeners. */
(function(W){
"use strict";W.__match10NativeRun=async function(){
 const out=W.__match10Native={done:false,error:null,passed:[]};let state={},listeners=[],online=true,uid="match10-native";
 const save=W.firebase,clone=x=>x==null?null:JSON.parse(JSON.stringify(x)),keys=p=>p.split("/").filter(Boolean),snap=v=>({val:()=>clone(v),exists:()=>v!=null}),sleep=ms=>new Promise(r=>setTimeout(r,ms));
 function get(p){if(p===".info/connected")return online;if(p===".info/serverTimeOffset")return 0;let n=state;for(let k of keys(p))n=n&&n[k];return clone(n);}
 function val(x){if(x&&typeof x==="object"){if(x[".sv"]==="timestamp")return Date.now();for(let k of Object.keys(x))x[k]=val(x[k]);}return x;}
 function set(p,v){let a=keys(p),n=state;for(let k of a.slice(0,-1)){if(!n[k]||typeof n[k]!=="object")n[k]={};n=n[k];}if(v==null)delete n[a[a.length-1]];else n[a[a.length-1]]=val(clone(v));notify();}
 function notify(){for(let l of listeners.slice()){let v=get(l.p),str=JSON.stringify(v);if(l.last===str)continue;l.last=str;setTimeout(()=>{if(listeners.includes(l)&&l.event==="value")l.cb(snap(v));},0);}}
 class Ref{constructor(p){this.p=p;}child(k){return new Ref(this.p+"/"+k);}orderByChild(){return this;}limitToLast(){return this;}startAt(){return this;}
  once(){return Promise.resolve(snap(get(this.p)));}on(event,cb){listeners.push({p:this.p,event,cb,last:"!"});notify();return cb;}off(event,cb){listeners=listeners.filter(l=>!(l.p===this.p&&(!event||l.event===event)&&(!cb||l.cb===cb)));}
  set(v){set(this.p,v);return Promise.resolve();}remove(){return this.set(null);}update(v){for(let k of Object.keys(v))set(this.p+"/"+k,v[k]);return Promise.resolve();}
  onDisconnect(){return{remove:async()=>{},cancel:async()=>{}};}
  transaction(f,cb){let v=f(get(this.p));if(v!==undefined)set(this.p,v);let r={committed:v!==undefined,snapshot:snap(get(this.p))};if(cb)setTimeout(()=>cb(null,r.committed,r.snapshot),0);return Promise.resolve(r);}
 }
 const fb={apps:[{}],auth:()=>({currentUser:{uid}}),database:()=>({ref:p=>new Ref(p)})};fb.database.ServerValue={TIMESTAMP:{".sv":"timestamp"}};
 const base="apps/"+(W.ARENA_APP||"arena")+"/salon";
 function req(v,m){if(!v)throw Error(m);}
 async function wait(f,m,ms=12000){let end=Date.now()+ms;do{let v=f();if(v)return v;await sleep(50);}while(Date.now()<end);throw Error(m);}
 function roomCode(game){let rows=get(base+"/oda")||{};return Object.keys(rows).find(k=>rows[k].oyun===game&&rows[k].kur===uid&&rows[k].uye&&rows[k].uye[uid]);}
 try{
  W.firebase=fb;req(W.ArenaOyunGiris&&W.ArenaOda&&W.ArenaOyunlar2,"actual game routes");
  let callbackDelay=null;const realHizli=W.ArenaOda.hizli;W.ArenaOda.hizli=function(game,bot,...args){const start=Date.now();return realHizli.call(this,game,function(...v){callbackDelay=Date.now()-start;return bot.apply(this,v)},...args)};
  W.ArenaOyunGiris.ac("mangala");let play=document.querySelector('#ogEkran [data-og="oyna"]');req(play,"actual play");play.click();let t=Date.now();
  let code=await wait(()=>roomCode("mangala"),"queue created",3000);req(document.querySelector("#ooHizli"),"visible countdown");
  await wait(()=>W.ArenaOyunlar2.aktif()==="mangala"&&!document.querySelector("#ooHizli"),"real bot after countdown",18000);
  let dt=callbackDelay;req(dt!==null&&dt>=9850&&dt<=11500,"callback timeout "+dt);await wait(()=>!get(base+"/oda/"+code),"queue retired");
  req(!W.ArenaOyunlar4.online.acik()&&document.body.innerText.includes("BOT"),"honest actual local bot");out.passed.push("Actual native game entry, ten-second Mangala bot and no ghost room");
  W.ArenaMiniOyunlar.kapat();await sleep(250);
  let bot=0,canceled=0;W.ArenaOda.hizli("xox",()=>bot++,()=>canceled++);let cx=await wait(()=>roomCode("xox"),"cancel room",3000);W.ArenaOda.geri();await wait(()=>canceled===1&&!get(base+"/oda/"+cx),"back cancellation");req(bot===0&&!document.querySelector("#ooHizli"),"back no bot");
  out.passed.push("Actual hardware-back handler cancels queued XOX without bot");
  W.ArenaOda.hizli("bilardo",()=>bot++,()=>canceled++);let ck=await wait(()=>roomCode("bilardo"),"Bilardo queue",3000);let r=get(base+"/oda/"+ck);
  set(base+"/oda/"+ck+"/uye/other",{ad:"İnsan Rakip",foto:"",t:Date.now(),oturum:"native-human"});set(base+"/oda/"+ck+"/koltuk/1","other");
  await wait(()=>W.ArenaOda.tani().v?.durum==="oyunda"&&W.ArenaOyunlar4.online.acik(),"human game",5000);
  req(bot===0&&W.ArenaOda.tani().kod===ck&&!document.querySelector("#ooHizli"),"human wins once");
  out.passed.push("Actual native Bilardo validated distinct human seat wins before deadline");
 }catch(e){out.error=String(e.stack||e);}
 finally{out.done=true;/* Retain mock until disposable process exits: active human room still has listeners. */}
};
})(window);
