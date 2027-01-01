(function(){
 'use strict';
 Object.defineProperty(window,'ARENA_CLOSED_BUILD',{value:Object.freeze({build:1463,version:'1.0.304-closed-test'}),writable:false,configurable:false});
 // Only this Android build, same first-party loopback origin and exact own root worker/cache.
 const own=location.hostname==='localhost' && ['https:','http:'].includes(location.protocol);
 if(!own)return;
 async function cleanup(){
   try{
     if(navigator.serviceWorker?.getRegistrations){
       const regs=await navigator.serviceWorker.getRegistrations();
       await Promise.all(regs.filter(r=>{
         try{
           const scope=new URL(r.scope), candidates=[r.active,r.waiting,r.installing].filter(Boolean);
           return scope.origin===location.origin&&scope.pathname==='/'&&candidates.length>0&&candidates.every(w=>{const u=new URL(w.scriptURL);return u.origin===location.origin&&u.pathname==='/sw.js';});
         }catch{return false}
       }).map(r=>r.unregister().catch(()=>false)));
     }
   }catch{}
   try{if(window.caches)await caches.delete('arena-20261126-telefon1');}catch{}
 }
 void cleanup();
})();