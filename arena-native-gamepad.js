/* Android InputDevice identity is authoritative when the native bridge has
   reported a physical controller. Web browser Gamepad API remains untouched.
   A fast press/release is held in the polling snapshot just long enough for
   game animation frames to observe both transitions. */
(function(W){
  'use strict';
  if(W.ArenaNativeGamepad)return;
  const devices=new Map(),nativeIndices=new Map();let nextIndex=1024,nativeSeen=false,last=null;
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,Number(v)||0)),clock=()=>performance.now();
  const zero=()=>Array(17).fill(0),zeroAxes=()=>[0,0,0,0],PULSE=90;
  function signal(name){try{W.dispatchEvent(new Event(name))}catch(_){}}
  function update(p){
    if(!p||!Number.isInteger(p.id)||p.id<0||typeof p.connected!=='boolean')return false;
    nativeSeen=true;last={id:p.id,name:String(p.name||""),connected:p.connected,buttons:Array.isArray(p.buttons)?p.buttons.slice(0,17):[],axes:Array.isArray(p.axes)?p.axes.slice(0,4):[]};let d=devices.get(p.id);
    if(!p.connected){if(d){devices.delete(p.id);signal('gamepaddisconnected')}return true;}
    if(!Array.isArray(p.buttons)||!Array.isArray(p.axes))return false;
    const born=!d;if(born){if(!nativeIndices.has(p.id))nativeIndices.set(p.id,nextIndex++);d={index:nativeIndices.get(p.id),id:String(p.name||'Android oyun kolu').slice(0,180),buttons:zero(),axes:zeroAxes(),until:zero(),stamp:clock()};devices.set(p.id,d);}
    const now=clock();
    for(let i=0;i<17;i++){const v=clamp(p.buttons[i],0,1);if(v>.5&&d.buttons[i]<=.5)d.until[i]=now+PULSE;d.buttons[i]=v;}
    d.axes=zeroAxes().map((_,i)=>clamp(p.axes[i],-1,1));d.stamp=now;
    if(born)signal('gamepadconnected');signal('arena:nativegamepad');return true;
  }
  function getGamepads(){
    if(nativeSeen){const now=clock();return Array.from(devices.values(),d=>({id:d.id,index:d.index,connected:true,mapping:'standard',timestamp:d.stamp,axes:d.axes.slice(),buttons:d.buttons.map((v,i)=>{let value=now<d.until[i]?Math.max(v,1):v;return {pressed:value>.5,touched:value>0,value}})})).sort((a,b)=>a.index-b.index);}
    try{return Array.from(W.navigator.getGamepads?.()||[]).filter(g=>g&&g.connected)}catch(_){return []}
  }
  function clear(){for(const d of devices.values()){d.buttons=zero();d.axes=zeroAxes();d.until=zero();}}
  W.addEventListener('blur',clear);W.document.addEventListener('visibilitychange',()=>{if(W.document.hidden)clear()});
  W.ArenaNativeGamepad=Object.freeze({update,getGamepads,clear,isNative:()=>nativeSeen,lastEvent:()=>last&&JSON.parse(JSON.stringify(last))});
})(window);
