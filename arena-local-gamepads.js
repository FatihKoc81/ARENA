/* Real two-controller Gamepad Plus mapping. Browser Gamepad.index is the device identity;
   one reported HID never becomes two players. Unknown layouts require deliberate calibration.
   Profiles are local, scoped by slot+device name+axis/button counts, and never uploaded. */
(function(root){
'use strict';
const DEAD=.35, KEYS=['up','down','left','right','a','b','x','y','l1','r1','l2','r2','start','select','fire','jump','run','rotate','drop'];
const STEPS=[['up','YUKARI'],['down','AŞAĞI'],['left','SOL'],['right','SAĞ'],['a','A · Ana/ateş/zıpla'],['b','B · Ters döndür/koş'],['x','X · Tut'],['y','Y · Hızlı düşür'],['start','START · Duraklat'],['select','SELECT · Geri']];
const OPTIONAL=new Set(['start','select']),KEY='arena.gamepad.plus.calibration.v299',HOLD=65;
function empty(){const s={connected:false,ready:false,index:null,id:'',name:'',mapping:'',axesCount:0,buttonsCount:0,calibration:'',supported:false};KEYS.forEach(k=>s[k]=false);return s}
const number=v=>Math.max(-1,Math.min(1,Number(v)||0));
const standard=g=>g.mapping==='standard'||g.mapping==null; // real browser exposes standard or empty
const raw=g=>({axes:Array.from(g.axes||[],number).slice(0,32),buttons:Array.from(g.buttons||[],b=>!!(b&&(b.pressed||Number(b.value)>.5))).slice(0,64)});
function list(){const found=new Map(),ws=[];try{if(root.top&&root.top!==root&&root.top.location.origin===root.location.origin)ws.push(root.top)}catch(_){}try{if(root.parent&&root.parent!==root&&!ws.includes(root.parent)&&root.parent.location.origin===root.location.origin)ws.push(root.parent)}catch(_){}ws.push(root);
 for(const w of ws){try{if(w.ArenaNativeGamepad?.isNative())return w.ArenaNativeGamepad.getGamepads()}catch(_){}}
 for(const w of ws){try{const a=w.ArenaNativeGamepad?w.ArenaNativeGamepad.getGamepads():(w.navigator.getGamepads?w.navigator.getGamepads():[]);for(const g of a){if(!g||!g.connected||!Number.isInteger(g.index)||g.index<0||found.has(g.index))continue;found.set(g.index,g)}}catch(_){}}
 return [...found.values()].sort((a,b)=>a.index-b.index);
}
const signature=(g,i)=>JSON.stringify([String(g.id||'Gamepad').slice(0,200),g.axes?.length??0,g.buttons?.length??0,i]);
function readProfiles(){try{const p=JSON.parse(root.localStorage?.getItem(KEY)||'{}');return p&&typeof p==='object'&&!Array.isArray(p)?p:{}}catch(_){return {}}}
function writeProfiles(p){try{const keys=Object.keys(p);for(const k of keys.slice(0,-16))delete p[k];root.localStorage?.setItem(KEY,JSON.stringify(p))}catch(_){}}
function validDescriptor(d,b){return d&&((d.type==='button'&&Number.isInteger(d.i)&&d.i>=0&&d.i<b.buttons.length)||(d.type==='axis'&&Number.isInteger(d.i)&&d.i>=0&&d.i<b.axes.length&&Number.isFinite(d.base)&&Number.isFinite(d.value)&&d.base>=-1&&d.base<=1&&d.value>=-1&&d.value<=1&&Math.abs(d.value-d.base)>=.45&&['sign','target'].includes(d.mode)))}
function profileFor(g,i,profiles){const p=profiles[signature(g,i)],b=raw(g);return p&&Array.isArray(p.base)&&p.base.length===b.axes.length&&p.base.every(v=>Number.isFinite(v)&&v>=-1&&v<=1)&&p.map&&STEPS.every(([k])=>OPTIONAL.has(k)&&p.map[k]==null||validDescriptor(p.map[k],b))?p:null}
function fired(d,b){if(!d)return false;if(d.type==='button')return b.buttons[d.i]===true;const v=b.axes[d.i];return d.mode==='target'?Math.abs(v-d.value)<=.12&&Math.abs(v-d.base)>.4:(v-d.base)*Math.sign(d.value-d.base)>.35;}
function decode(g,profile){const s=empty();if(!g)return s;s.connected=true;s.index=g.index;s.id=String(g.id||'Gamepad');s.name=s.id.replace(/\s*\(.*?\)\s*/g,' ').trim().slice(0,48)||'Oyun kolu';s.mapping=standard(g)?'standard':'generic';s.axesCount=g.axes?.length??0;s.buttonsCount=g.buttons?.length??0;
 const b=raw(g);if(!standard(g)&&!profile)return s;
 s.supported=true;s.ready=true;
 if(profile&&!standard(g)){for(const [k] of STEPS)s[k]=fired(profile.map[k],b)}
 else{const p=i=>b.buttons[i]===true,h=b.axes[0]||0,v=b.axes[1]||0;s.left=h<-DEAD||p(14);s.right=h>DEAD||p(15);s.up=v<-DEAD||p(12);s.down=v>DEAD||p(13);s.a=p(0);s.b=p(1);s.x=p(2);s.y=p(3);s.l1=p(4);s.r1=p(5);s.l2=p(6);s.r2=p(7);s.select=p(8);s.start=p(9)}
 s.fire=s.a||s.b||s.x||s.y||s.l1||s.r1||s.l2||s.r2;s.jump=s.a;s.run=s.b||s.x||s.y||s.l1||s.r1||s.l2||s.r2;s.rotate=s.a||s.x;s.drop=s.y||s.r1;
 return s;
}
const neutral=s=>!KEYS.some(k=>s[k]),token=g=>g.index+'\u0000'+String(g.id||'Gamepad');
const sameRaw=(a,b)=>a&&b&&a.axes.length===b.axes.length&&a.buttons.length===b.buttons.length&&a.axes.every((v,i)=>Math.abs(v-b.axes[i])<.16)&&a.buttons.every((v,i)=>v===b.buttons[i]);
const noButtons=b=>!b.buttons.some(Boolean);
const neutralRaw=(b,base)=>noButtons(b)&&b.axes.every((v,i)=>Math.abs(v-base[i])<.22);
function deliberate(b,base){const btn=b.buttons.findIndex(Boolean);if(btn>=0)return {type:'button',i:btn};let best=-1,delta=.53;for(let i=0;i<b.axes.length;i++){const d=Math.abs(b.axes[i]-base[i]);if(d>delta){delta=d;best=i}}return best<0?null:{type:'axis',i:best,base:base[best],value:b.axes[best],mode:'sign'}}
const equalControl=(a,b)=>a&&b&&a.type===b.type&&a.i===b.i&&(a.type==='button'||(Math.sign(a.value-a.base)===Math.sign(b.value-b.base)&&Math.abs(a.value-b.value)<.26));
function calibration(now){return {step:0,phase:'neutral',sample:null,since:now,base:null,map:{},candidate:null,candidateAt:0,reason:''}}
function create(options){options=options||{};const provider=typeof options.read==='function'?options.read:list,clock=options.now||Date.now;
 let slots=[null,null],gates=[true,true],states=[empty(),empty()],present=[false,false],active=true,profiles=readProfiles(),learn=[null,null],candidates=new Map(),deviceRows=[];
 function assign(i,g){slots[i]={index:g.index,id:String(g.id||'Gamepad'),key:token(g)};gates[i]=true;present[i]=false;learn[i]=null;candidates.delete(token(g))}
 function unassigned(g){return !slots.some(s=>s&&s.key===token(g))}
 function tryClaim(g,i,now){const k=token(g),b=raw(g),p=profileFor(g,i,profiles),d=decode(g,p);let c=candidates.get(k);
   if(!c){c={sample:b,since:now,base:null,press:null,pressAt:0};candidates.set(k,c);return false}
   if(!c.base){if(!noButtons(b)||d.supported&&!neutral(d)){c.sample=b;c.since=now;return false}if(!sameRaw(c.sample,b)){c.sample=b;c.since=now;return false}if(now-c.since>=HOLD)c.base=b.axes.slice();return false}
   const press=deliberate(b,c.base);if(!press){c.press=null;return false}
   if(!equalControl(c.press,press)){c.press=press;c.pressAt=now;return false}
   return now-c.pressAt>=HOLD;
 }
 function calibrate(i,g,now){let c=learn[i];if(!c){c=learn[i]=calibration(now)}const b=raw(g);
   if(c.phase==='neutral'){if(!noButtons(b)||!sameRaw(c.sample,b)){c.sample=b;c.since=now;return null}if(now-c.since>=HOLD){c.base=b.axes.slice();c.phase='action';c.candidate=null}return null}
   if(c.phase==='release'){if(neutralRaw(b,c.base)){if(c.since===null)c.since=now;if(now-c.since>=HOLD){c.phase='action';c.since=now;c.candidate=null;c.reason=''}}else c.since=null;return null}
   if(c.step>=STEPS.length){const p={base:c.base,map:c.map};profiles[signature(g,i)]=p;writeProfiles(profiles);learn[i]=null;gates[i]=true;return p}
   const d=deliberate(b,c.base);if(!d){c.candidate=null;return null}if(!equalControl(c.candidate,d)){c.candidate=d;c.candidateAt=now;return null}if(now-c.candidateAt<HOLD)return null;
   const key=STEPS[c.step][0],used=Object.values(c.map).filter(Boolean);
   if(used.some(x=>equalControl(x,d))){c.reason='Bu tuş zaten kullanıldı. Farklı fiziksel tuşa bas.';c.phase='release';c.since=null;return null}
   if(d.type==='axis')for(const q of used){if(q.type==='axis'&&q.i===d.i&&Math.sign(q.value-q.base)===Math.sign(d.value-d.base)){q.mode='target';d.mode='target'}}
   // An input that changes both a mapped button and axis is represented only once.
   c.map[key]=d;c.step++;c.phase='release';c.since=null;c.reason='';return null
 }
 function poll(){let values=[];try{values=provider()||[]}catch(_){}let seen=new Set();const devices=Array.from(values).filter(g=>g&&g.connected&&Number.isInteger(g.index)&&g.index>=0&&!seen.has(g.index)&&(seen.add(g.index),true)).sort((a,b)=>a.index-b.index),now=clock(),hidden=!!root.document?.hidden;
   deviceRows=devices.map(g=>({index:g.index,name:decode(g).name,mapping:standard(g)?'standard':'generic',axes:g.axes?.length??0,buttons:g.buttons?.length??0}));
   const available=new Set(devices.map(token));for(const k of candidates.keys())if(!available.has(k))candidates.delete(k);
   // Initial slots automatically take distinct real devices, even if no standard mapping.
   for(let i=0;i<2;i++)if(!slots[i]){const g=devices.find(x=>unassigned(x)&&!slots.some(s=>s&&s.index===x.index));if(g)assign(i,g)}
   // Replacements with new index/id: stable neutral, then any deliberately held real button/axis.
   if(active&&!hidden)for(let i=0;i<2;i++){const s=slots[i];if(s&&!available.has(s.key)){const g=devices.find(d=>unassigned(d)&&!slots.some((t,j)=>j!==i&&t&&t.index===d.index&&available.has(t.key))&&tryClaim(d,i,now));if(g)assign(i,g)}}
   states=slots.map((s,i)=>{const g=s&&devices.find(x=>token(x)===s.key);if(!g){present[i]=false;gates[i]=true;learn[i]=null;const e=empty();if(s){e.index=s.index;e.id=s.id;e.name=s.id.slice(0,48)}return e}
     let p=profileFor(g,i,profiles);if(!standard(g)&&!p&&active&&!hidden)p=calibrate(i,g,now);
     const d=decode(g,p);if(!present[i])gates[i]=true;present[i]=true;if(!active||hidden||!d.supported)gates[i]=true;
     if(gates[i]&&active&&!hidden&&d.supported&&neutral(d)&&noButtons(raw(g)))gates[i]=false;
     if(gates[i])KEYS.forEach(k=>d[k]=false);d.ready=!gates[i]&&active&&d.supported;
     const c=learn[i];if(c){d.calibration=c.reason|| (c.phase==='neutral'?'Tüm tuşları ve analogları bırak.':c.phase==='release'?'Tuşu bırak.':c.step<STEPS.length?'Kalibrasyon '+(c.step+1)+'/'+STEPS.length+': '+STEPS[c.step][1]+' tuşuna/yönüne bas.':'Kalibrasyon tamamlanıyor…')}
     return d});return states.map(s=>({...s}));
 }
 function clear(){gates=[true,true];states=states.map(s=>{let e={...s,ready:false};KEYS.forEach(k=>e[k]=false);return e})}
 function reset(){slots=[null,null];gates=[true,true];present=[false,false];states=[empty(),empty()];learn=[null,null];candidates.clear()}
 function setActive(v){active=!!v;clear()}
 function recalibrate(){for(let i=0;i<2;i++){const s=states[i];if(s.connected&&s.mapping==='generic'){const g=Array.from(provider()||[]).find(x=>x&&x.index===s.index&&String(x.id||'Gamepad')===s.id);if(g){delete profiles[signature(g,i)];learn[i]=null;gates[i]=true}}}writeProfiles(profiles);clear()}
 function skip(){for(let i=0;i<2;i++){const c=learn[i];if(c&&c.phase==='action'&&c.step<STEPS.length&&OPTIONAL.has(STEPS[c.step][0])){c.map[STEPS[c.step][0]]=null;c.step++;c.phase='release';c.since=null;return true}}return false}
 function describe(){const rows=deviceRows;const lines=states.map((d,i)=>(i+1)+'P: '+(d.connected?d.name+' (#'+d.index+' '+(d.mapping==='standard'?'standart':'genel')+', '+d.axesCount+' eksen/'+d.buttonsCount+' tuş) · '+(d.calibration|| (d.ready?'Hazır':'Tuşları bırak')):'Kol bekleniyor'));
   if(rows.length<2)lines.push('TV/telefon '+rows.length+' gerçek kol görüyor. İkinci fiziksel kolu bağla, herhangi bir tuşa/yöne dokun. Tek HID iki oyuncuya bölünemez.');
   else if(states.some(d=>!d.connected))lines.push('Yeni kolu eşlemek için tuşları bırak, sonra herhangi bir düğme veya analogu kısa süre tut.');
   else lines.push('Algılanan gerçek kol: '+rows.length);
   return lines.join(' | ');
 }
 return {poll,clear,reset,setActive,states:()=>states.map(s=>({...s})),devices:()=>deviceRows.map(x=>({...x})),ready:()=>states.every(s=>s.connected&&s.ready),describe,recalibrate,skip,canSkip:()=>learn.some(c=>c&&c.phase==='action'&&c.step<STEPS.length&&OPTIONAL.has(STEPS[c.step][0])),hasGeneric:()=>states.some(d=>d.connected&&d.mapping==='generic')};
}
root.ArenaLocalPads=Object.freeze({create,list,decode,empty,DEAD});
})(window);
