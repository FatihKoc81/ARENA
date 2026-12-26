/* Local two-player controls. A browser's Gamepad.index identifies a device within this document tree.
 * Do not merge OR inputs across pads, and do not count the same index twice when parent and child
 * expose the same HID. No gamepad is synthesized from shared keyboard events. */
(function(root){
'use strict';
const DEAD=.35, KEYS=['up','down','left','right','a','b','x','y','l1','r1','l2','r2','start','select','fire','jump','run','rotate','drop'];
function empty(){const s={connected:false,ready:false,index:null,id:'',name:''};KEYS.forEach(k=>s[k]=false);return s}
function list(){const found=new Map(),ws=[];try{if(root.top&&root.top!==root&&root.top.location.origin===root.location.origin)ws.push(root.top)}catch(_){}try{if(root.parent&&root.parent!==root&&!ws.includes(root.parent)&&root.parent.location.origin===root.location.origin)ws.push(root.parent)}catch(_){}ws.push(root);
 for(const w of ws){try{const a=w.navigator.getGamepads?w.navigator.getGamepads():[];for(const g of a){if(!g||!g.connected||!Number.isInteger(g.index)||g.index<0||found.has(g.index))continue;found.set(g.index,g)}}catch(_){}}
 return [...found.values()].sort((a,b)=>a.index-b.index);
}
function decode(g){const s=empty();if(!g)return s;s.connected=true;s.index=g.index;s.id=String(g.id||'Gamepad');s.name=s.id.replace(/\s*\(.*?\)\s*/g,' ').trim().slice(0,54)||'Oyun kolu';s.ready=true;
 const axes=g.axes||[],buttons=g.buttons||[],n=i=>Math.max(-1,Math.min(1,Number(axes[i])||0)),p=i=>!!(buttons[i]&&(buttons[i].pressed||buttons[i].value>.5)),h=n(0),v=n(1);
 s.left=h<-DEAD||p(14);s.right=h>DEAD||p(15);s.up=v<-DEAD||p(12);s.down=v>DEAD||p(13);
 s.a=p(0);s.b=p(1);s.x=p(2);s.y=p(3);s.l1=p(4);s.r1=p(5);s.l2=p(6);s.r2=p(7);s.select=p(8);s.start=p(9);
 s.fire=s.a||s.b||s.x||s.y||s.r1||s.l2||s.r2;s.jump=s.a;s.run=s.b||s.x||s.y||s.r1||s.r2;s.rotate=s.a||s.x;s.drop=s.y||s.r1;
 return s;
}
const neutral=s=>!KEYS.some(k=>s[k]),token=g=>g.index+'\u0000'+String(g.id||'Gamepad');
function create(options){options=options||{};const provider=typeof options.read==='function'?options.read:list;let slots=[null,null],gates=[true,true],states=[empty(),empty()],present=[false,false],active=true;
 function poll(){let raw=[];try{raw=provider()||[]}catch(_){}let seen=new Set();const devices=Array.from(raw).filter(g=>g&&g.connected&&Number.isInteger(g.index)&&!seen.has(g.index)&&(seen.add(g.index),true)).sort((a,b)=>a.index-b.index);
  for(let i=0;i<2;i++){const slot=slots[i];if(!slot){const g=devices.find(x=>!slots.some(s=>s&&s.index===x.index));if(g){slots[i]={index:g.index,id:String(g.id||'Gamepad'),key:token(g)};gates[i]=true;present[i]=false}}}
  // A different device/index may explicitly reclaim a disconnected slot with A/Start.
  for(let i=0;i<2;i++){const s=slots[i];if(s&&!devices.some(g=>token(g)===s.key)){const g=devices.find(g=>!slots.some(t=>t&&t.index===g.index&&t.key===token(g))&&(decode(g).a||decode(g).start));if(g&&!slots.some((t,j)=>j!==i&&t&&t.index===g.index&&devices.some(d=>token(d)===t.key))){slots[i]={index:g.index,id:String(g.id||'Gamepad'),key:token(g)};gates[i]=true;present[i]=false}}}
  states=slots.map((s,i)=>{const g=s&&devices.find(x=>token(x)===s.key);if(!g){present[i]=false;gates[i]=true;const e=empty();if(s){e.index=s.index;e.id=s.id;e.name=s.id.slice(0,54)}return e}
   const d=decode(g);if(!present[i])gates[i]=true;present[i]=true;if(!active||root.document&&root.document.hidden)gates[i]=true;if(gates[i]&&active&&!(root.document&&root.document.hidden)&&neutral(d))gates[i]=false;if(gates[i])KEYS.forEach(k=>d[k]=false);d.ready=!gates[i]&&active;return d});
  return states.map(s=>({...s}));
 }
 function clear(){gates=[true,true];states=states.map(s=>{let e={...s,ready:false};KEYS.forEach(k=>e[k]=false);return e})}
 function reset(){slots=[null,null];gates=[true,true];present=[false,false];states=[empty(),empty()]}
 function setActive(v){active=!!v;clear()}
 return {poll,clear,reset,setActive,states:()=>states.map(s=>({...s})),devices:()=>list().map(g=>({index:g.index,id:String(g.id||'Gamepad')})),ready:()=>states.every(s=>s.connected&&s.ready)};
}
root.ArenaLocalPads=Object.freeze({create,list,decode,empty,DEAD});
})(window);
