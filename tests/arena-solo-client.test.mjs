import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
const source=readFileSync(new URL("../arena-solo-market.js",import.meta.url),"utf8");
const tick=()=>new Promise(r=>setTimeout(r,1));
function fixture(mode="license"){
 let run=null,gold=1000,diamonds=10,continues=1,valid=true,lostResponse=false,seq=0;
 const calls=[],dialogs=[],seen=new Map(),updates=[];
 const question=()=>({id:"q-"+seq,text:"Soru <img src=x onerror=alert(1)>",options:["A","B","C","D"]});
 const snap=()=>({testOnly:mode==="license",ok:true,run:run?structuredClone(run):null,gold,diamonds,continues,goldDebt:0,diamondsDebt:0});
 const context={key:"fixture-"+mode,mode,valid:()=>valid,update:x=>updates.push(x),request:async(path,b)=>{
  assert.equal(valid,true);calls.push([path,b?structuredClone(b):null]);if(path==="/solo/state")return snap();
  assert.ok(b.actionId);if(seen.has(b.actionId))return structuredClone(seen.get(b.actionId));
  if(path==="/solo/start"){assert.equal(b.previousRunId,run?.runId??null);seq++;run={runId:"run-"+seq,phase:"active",lives:3,correct:0,goal:15,question:question(),lossId:null,lastResult:null};}
  else if(path==="/solo/answer"){assert.equal(b.runId,run.runId);assert.equal(b.questionId,run.question.id);assert.ok(b.choice>=0&&b.choice<4);assert.deepEqual(Object.keys(b).sort(),["actionId","choice","questionId","runId"]);run.lives--;run.lastResult={correct:false,answer:"B"};if(run.lives===0){run.phase="lost";run.lossId="loss-"+seq;run.question=null;}else{seq++;run.question=question();}}
  else if(path==="/solo/continue"){assert.equal(run.phase,"lost");assert.equal(b.runId,run.runId);assert.equal(b.lossId,run.lossId);assert.equal(continues,1);continues--;run.phase="active";run.lives=1;run.lossId=null;seq++;run.question=question();}
  else if(path==="/solo/exchange"){assert.equal(b.item,"continue_5");gold-=200;continues+=5;}
  else assert.fail(path);
  const result=snap();seen.set(b.actionId,structuredClone(result));if(path==="/solo/continue"&&lostResponse){lostResponse=false;throw Error("offline response");}return result;
 }};
 const window={ARENA_PLAY:true,Ekonomi:{sor:(title,body,ops)=>dialogs.push({title,body,ops}),altin:()=>99}};
 vm.runInNewContext(source,{window,crypto:{randomUUID:()=>String(++seq)+"-uuid"},setTimeout});return {window,context,calls,dialogs,updates,setLost:()=>lostResponse=true,invalidate:()=>valid=false,open:()=>window.ArenaSoloMarket.open(context,()=>{}),get:()=>snap()};
}
async function tap(x,pattern){const o=x.dialogs.at(-1).ops.find(z=>pattern.test(z.t));assert.ok(o,"button "+pattern+" not found");o.f();await tick();await tick();}
test("server Milyoner free start, authoritative lives and escaped question, exact answer and no game balance",async()=>{
 const x=fixture();x.open();await tick();assert.match(x.dialogs.at(-1).body,/bahis veya sıralama yok/);await tap(x,/Ücretsiz başla/);
 assert.match(x.dialogs.at(-1).body,/Can: 3\/3/);assert.match(x.dialogs.at(-1).body,/&lt;img/);await tap(x,/^A\./);assert.match(x.dialogs.at(-1).body,/Can: 2\/3/);assert.match(x.dialogs.at(-1).body,/Doğru: B/);assert.equal(x.get().gold,1000);assert.equal(x.window.Ekonomi.altin(),99);
});
test("exact lost-run continue explicit approval, lost response retries same action once, free wallet untouched",async()=>{
 const x=fixture();x.open();await tick();await tap(x,/Ücretsiz başla/);await tap(x,/^A\./);await tap(x,/^A\./);await tap(x,/^A\./);assert.match(x.dialogs.at(-1).body,/Canların bitti/);
 await tap(x,/1 devam hakkı kullan/);assert.equal(x.get().continues,1);x.setLost();await tap(x,/Onayla/);
 assert.equal(x.get().continues,0);assert.match(x.dialogs.at(-1).body,/kesin sonucu alınmadı/);const first=x.calls.filter(([p])=>p==="/solo/continue")[0][1];
 await tap(x,/Aynı isteği yeniden dene/);const second=x.calls.filter(([p])=>p==="/solo/continue")[1][1];assert.deepEqual(second,first);assert.equal(x.get().continues,0);assert.match(x.dialogs.at(-1).body,/Can: 1\/3/);assert.equal(x.window.Ekonomi.altin(),99);
});
test("server wallet exchange requires explicit confirmation and no ranking/stake transfer",async()=>{
 const x=fixture("live");x.open();await tick();await tap(x,/Güvenli devam hakları/);await tap(x,/5 devam hakkı · 200 altın/);assert.equal(x.get().gold,1000);await tap(x,/Onayla/);assert.equal(x.get().gold,800);assert.equal(x.get().continues,6);assert.equal(x.window.Ekonomi.altin(),99);
});
test("account switch invalidates prior modal and prevents any action",async()=>{
 const x=fixture();x.open();await tick();x.invalidate();const before=x.calls.length;await tap(x,/Ücretsiz başla/);assert.equal(x.calls.length,before);assert.equal(x.get().run,null);
});
