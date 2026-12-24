// Server-owned non-ranked Milyoner round. No stakes, score sync, local free-wallet access or transferable rewards.
import {SOLO_QUESTIONS} from "./arena-solo-milyoner-questions.mjs";
import {digest} from "./arena-billing-server.mjs";
import {CONTINUES} from "./arena-market-v2.mjs";
const GOAL=15,LIVES=3,TTL=24*3600000;
const result=(status,result)=>({status,result}), own=(o,k)=>Object.hasOwn(o,k),obj=o=>o&&typeof o==="object"&&!Array.isArray(o),int=n=>Number.isSafeInteger(n)&&n>=0;
const ident=x=>typeof x==="string"&&/^[A-Za-z0-9_-]{22,96}$/.test(x);
const runId=x=>typeof x==="string"&&/^[a-f0-9]{32}$/.test(x);
const uidOk=x=>typeof x==="string"&&/^[A-Za-z0-9_-]{6,128}$/.test(x);
const newId=()=>crypto.randomUUID().replace(/-/g,"");
const validMode=(d,m)=>d?.mode===m&&typeof d.walletCAS==="function"&&(m==="live"||m==="license");
const isTest=m=>m==="license";
function ledger(prior,mode){
 const version=isTest(mode)?2:3;
 let x=prior===null?{version,gold:0,diamonds:0,continues:0,goldDebt:0,diamondsDebt:0,receipts:{},spends:{},subscriptions:{},welcome:false}:{...prior,receipts:prior.receipts??{},spends:prior.spends??{},subscriptions:prior.subscriptions??{}};
 if(x.version!==version||!["gold","diamonds","continues","goldDebt","diamondsDebt"].every(k=>int(x[k]))||!["receipts","spends","subscriptions"].every(k=>obj(x[k]))||typeof x.welcome!=="boolean")throw Error("invalid_solo_wallet");
 if(x.soloRun!==undefined&&x.soloRun!==null){
  const priorRun=x.soloRun,r={...priorRun,actions:priorRun.actions??{},usedLosses:priorRun.usedLosses??{},lossId:priorRun.lossId??null,lastResult:priorRun.lastResult??null};
  if(!obj(r)||!runId(r.runId)||!ident(r.startAction)||!Array.isArray(r.order)||r.order.length!==SOLO_QUESTIONS.length||new Set(r.order).size!==r.order.length||r.order.some(i=>!int(i)||i>=SOLO_QUESTIONS.length)||!int(r.cursor)||r.cursor>r.order.length||!int(r.correct)||r.correct>GOAL||!int(r.lives)||r.lives>LIVES||!["active","lost","won","expired"].includes(r.phase)||!int(r.expiresAt)||!obj(r.actions)||Object.keys(r.actions).length>SOLO_QUESTIONS.length*2||!obj(r.usedLosses)||r.lossId!==null&&!runId(r.lossId))throw Error("invalid_solo_run");
  x={...x,soloRun:r};
 }
 return x;
}
function phase(r,now){return !r?null:r.expiresAt<=now||r.cursor>=r.order.length&&r.phase!=="won"?"expired":r.phase;}
function qid(r){return r.runId+"_"+r.cursor;}
function view(wallet,mode,now,extra={}){
 const r=wallet.soloRun,p=phase(r,now),q=p==="active"?SOLO_QUESTIONS[r.order[r.cursor]]:null;
 return {ok:true,testOnly:isTest(mode),run:r?{runId:r.runId,phase:p,lives:r.lives,correct:r.correct,goal:GOAL,question:q?{id:qid(r),text:q.text,options:q.options.slice()}:null,lossId:p==="lost"?r.lossId:null,lastResult:r.lastResult??null}:null,gold:wallet.gold,diamonds:wallet.diamonds,continues:wallet.continues,goldDebt:wallet.goldDebt,diamondsDebt:wallet.diamondsDebt,...extra};
}
function shuffled(){const ids=SOLO_QUESTIONS.map((_,i)=>i);let random=crypto.getRandomValues(new Uint32Array(ids.length));for(let i=ids.length-1;i>0;i--){const j=random[i]%(i+1);[ids[i],ids[j]]=[ids[j],ids[i]];}return ids;}
function failValue(error){return {next:null,value:{error}};}
function finish(mode,value){return value?.error?result(409,{testOnly:isTest(mode),...value}):result(200,value);}
function knownAction(r,id,signature){if(!own(r.actions,id))return null;return r.actions[id]===signature?"duplicate":"conflict";}
export function soloItems(){return Object.freeze({...CONTINUES,diamond_to_gold:Object.freeze({diamonds:5,gold:250})});}
export async function soloState({uid,mode},d,now=Date.now()){
 if(!validMode(d,mode)||!uidOk(uid)||!int(now))return result(403,{error:"solo_unavailable"});
 try{return finish(mode,await d.walletCAS(uid,"",prior=>({next:null,value:view(ledger(prior,mode),mode,now)})));}catch{return result(503,{error:"solo_unavailable"});}
}
export async function soloStart({uid,mode,actionId,previousRunId},d,now=Date.now()){
 if(!validMode(d,mode)||!uidOk(uid)||!ident(actionId)||!(previousRunId===null||runId(previousRunId))||!int(now))return result(400,{error:"invalid_solo_start"});
 const init={runId:newId(),startAction:actionId,order:shuffled(),cursor:0,lives:LIVES,correct:0,phase:"active",lossId:null,expiresAt:now+TTL,actions:{},usedLosses:{},lastResult:null};
 try{return finish(mode,await d.walletCAS(uid,"",prior=>{const w=ledger(prior,mode),old=w.soloRun,p=phase(old,now);
  if(old?.startAction===actionId)return {next:null,value:view(w,mode,now,{duplicate:true})};
  if(old&&(!previousRunId||old.runId!==previousRunId||p==="active"))return {next:null,value:view(w,mode,now,{resumed:true})};
  if(!old&&previousRunId!==null)return failValue("solo_run_changed");
  const next={...w,soloRun:init};return {next,value:view(next,mode,now)};
 }));}catch{return result(503,{error:"solo_start_pending"});}
}
export async function soloAnswer({uid,mode,actionId,runId:id,questionId,choice},d,now=Date.now()){
 if(!validMode(d,mode)||!uidOk(uid)||!ident(actionId)||!runId(id)||typeof questionId!=="string"||questionId.length>44||!Number.isInteger(choice)||choice<0||choice>3||!int(now))return result(400,{error:"invalid_solo_answer"});
 const lossId=newId(),sig="answer:"+questionId+":"+choice;
 try{return finish(mode,await d.walletCAS(uid,"",prior=>{
  let w=ledger(prior,mode),r=w.soloRun;if(!r||r.runId!==id)return failValue("solo_run_changed");
  const prev=knownAction(r,actionId,sig);if(prev)return prev==="duplicate"?{next:null,value:view(w,mode,now,{duplicate:true})}:failValue("solo_action_conflict");
  if(phase(r,now)!=="active"||qid(r)!==questionId)return failValue("solo_question_changed");
  const q=SOLO_QUESTIONS[r.order[r.cursor]],ok=choice===q.answer;
  let lives=r.lives-(ok?0:1),correct=r.correct+(ok?1:0),cursor=r.cursor+1;
  const nextPhase=correct>=GOAL?"won":cursor>=r.order.length?"expired":lives===0?"lost":"active";
  r={...r,lives,correct,cursor,phase:nextPhase,lossId:nextPhase==="lost"?lossId:null,lastResult:{correct:ok,answer:q.options[q.answer]},actions:{...r.actions,[actionId]:sig}};
  const next={...w,soloRun:r};return {next,value:view(next,mode,now)};
 }));}catch{return result(503,{error:"solo_answer_pending"});}
}
export async function soloContinue({uid,mode,actionId,runId:id,lossId},d,now=Date.now()){
 if(!validMode(d,mode)||!uidOk(uid)||!ident(actionId)||!runId(id)||!runId(lossId)||!int(now))return result(400,{error:"invalid_solo_continue"});
 const sig="continue:"+lossId;
 try{return finish(mode,await d.walletCAS(uid,"",prior=>{
  let w=ledger(prior,mode),r=w.soloRun;if(!r||r.runId!==id)return failValue("solo_run_changed");
  const prev=knownAction(r,actionId,sig);if(prev)return prev==="duplicate"?{next:null,value:view(w,mode,now,{duplicate:true})}:failValue("solo_action_conflict");
  // A fabricated or stale loss cannot debit a single right. A repeated real loss is idempotent.
  if(own(r.usedLosses,lossId))return {next:null,value:view(w,mode,now,{duplicate:true})};
  if(phase(r,now)!=="lost"||r.lives!==0||r.lossId!==lossId)return failValue("solo_continue_not_authorized");
  if(w.goldDebt||w.diamondsDebt||w.continues<1)return failValue("solo_continue_unavailable");
  r={...r,lives:LIVES,phase:"active",lossId:null,lastResult:null,actions:{...r.actions,[actionId]:sig},usedLosses:{...r.usedLosses,[lossId]:true}};
  const next={...w,continues:w.continues-1,soloRun:r};return {next,value:view(next,mode,now)};
 }));}catch{return result(503,{error:"solo_continue_pending"});}
}
export async function soloExchange({uid,mode,actionId,item},d,now=Date.now()){
 const items=soloItems();
 if(!validMode(d,mode)||!uidOk(uid)||!ident(actionId)||typeof item!=="string"||!own(items,item)||!int(now))return result(400,{error:"invalid_solo_exchange"});
 const p=items[item],hash=await digest("exchange:"+actionId);
 try{return finish(mode,await d.walletCAS(uid,hash,prior=>{
  const w=ledger(prior,mode),old=w.spends[hash];if(old)return old.item===item?{next:null,value:view(w,mode,now,{duplicate:true})}:failValue("solo_action_conflict");
  if(w.goldDebt||w.diamondsDebt)return failValue("wallet_debt");
  let next;if(item==="diamond_to_gold"){
   if(w.diamonds<p.diamonds||!int(w.gold+p.gold))return failValue("insufficient_diamonds");
   next={...w,diamonds:w.diamonds-p.diamonds,gold:w.gold+p.gold,spends:{...w.spends,[hash]:{item,diamonds:p.diamonds,gold:p.gold}}};
  }else{
   if(w.gold<p.cost||!int(w.continues+p.rights))return failValue("insufficient_gold");
   next={...w,gold:w.gold-p.cost,continues:w.continues+p.rights,spends:{...w.spends,[hash]:{item,cost:p.cost,rights:p.rights}}};
  }
  return {next,value:view(next,mode,now)};
 }));}catch{return result(503,{error:"solo_exchange_pending"});}
}
const exact=(obj,keys)=>obj&&typeof obj==="object"&&!Array.isArray(obj)&&Object.keys(obj).length===keys.length&&keys.every(k=>own(obj,k));
export async function routeSolo({uid,mode,method,path,body},d,now=Date.now()){
 if(method==="GET"&&path==="/state")return soloState({uid,mode},d,now);
 if(method!=="POST")return result(404,{error:"not_found"});
 const shape={"/start":["actionId","previousRunId"],"/answer":["actionId","runId","questionId","choice"],"/continue":["actionId","runId","lossId"],"/exchange":["actionId","item"]}[path];
 if(!shape)return result(404,{error:"not_found"});
 if(!exact(body,shape))return result(400,{error:"invalid_solo_action"});
 const args={...body,uid,mode};
 return path==="/start"?soloStart(args,d,now):path==="/answer"?soloAnswer(args,d,now):path==="/continue"?soloContinue(args,d,now):soloExchange(args,d,now);
}
