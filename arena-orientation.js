/* ARENA orientation: a visible landscape game owns landscape, not a stale home
   class, a previously opened game id or a delayed orientation promise. */
(function(W,D){
 "use strict";
 if(W.ArenaOrientation)return;
 const surfaces=['#agm:not([hidden])','#arena-table-modal:not([hidden])','#o1k.ac','#arenaSalon.ac','#salonLobi.ac',
   '#ao2.blx','#ao2.mgx','#ao2 .sl2','#arenaTankLayer','#arenaIframeLayer[data-arena-iframe="superPati"]',
   '.arena-ts-duo.tetrix'];
 let desired=null,lastRequested=null,inFlight=null,generation=0,lastAt=0,scheduled=false,tetrixFrame=null,burst=[],fullscreenExit=null;
 function visible(el){
   if(!el||!el.isConnected||el.hidden||el.hasAttribute('hidden'))return false;
   let node=el;while(node&&node.nodeType===1){
     if(node.hidden||node.hasAttribute('hidden'))return false;
     const c=W.getComputedStyle(node);if(c.display==='none'||c.visibility==='hidden'||c.visibility==='collapse')return false;
     node=node.parentElement;
   }
   const r=el.getBoundingClientRect();return r.width>10&&r.height>10;
 }
 function currentSurface(){
   for(const s of surfaces){const e=D.querySelector(s);if(visible(e))return s;}
   const f=D.querySelector('#arenaIframeLayer[data-arena-iframe="tetrisPro"] iframe');
   if(f&&visible(f.parentElement)){
     // Parent owns rotation for the embedded game; do not allow an unrelated
     // message or a removed iframe to retain its old landscape request.
     if(tetrixFrame===f.contentWindow)return 'tetrix-duo';
     try{if(f.contentDocument&&f.contentDocument.querySelector('.arena-ts-duo.tetrix'))return 'tetrix-duo';}catch(_){}
   }
   return null;
 }
 function plugin(){try{const C=W.Capacitor;if(!C)return null;let p=C.Plugins&&C.Plugins.ScreenOrientation;if(!p&&typeof C.registerPlugin==='function')p=C.registerPlugin('ScreenOrientation');return p||null;}catch(_){return null;}}
 function actual(){return W.innerWidth>W.innerHeight?'landscape':'portrait';}
 function request(orientation){
   const p=plugin();
   if(p&&typeof p.lock==='function')return Promise.resolve().then(()=>p.lock({orientation}));
   try{if(W.screen&&W.screen.orientation&&W.screen.orientation.lock)return Promise.resolve(W.screen.orientation.lock(orientation));}catch(_){}
   return Promise.resolve();
 }
 function releaseHomeFullscreen(surface){
   if(surface||fullscreenExit||!D.fullscreenElement||!D.exitFullscreen)return;
   const hit=D.elementFromPoint(W.innerWidth/2,W.innerHeight/2),home=D.getElementById('azHome'),ana=D.getElementById('ana');
   if(D.fullscreenElement!==D.documentElement&&(!D.documentElement.classList.contains('az-home')||!home||!visible(home)||!(hit===D.body||hit===D.documentElement||home.contains(hit)||(ana&&ana.contains(hit)))))return;
   // A game may have requested HTML fullscreen asynchronously just before
   // close. If that callback completes after home, exit the old fullscreen
   // session before locking portrait; otherwise Android can retain it.
   try{fullscreenExit=Promise.resolve(D.exitFullscreen()).catch(()=>{}).finally(()=>{fullscreenExit=null;schedule(true);});}catch(_){fullscreenExit=null;}
 }
 function reconcile(force=false){
   const surface=currentSurface(),want=surface?'landscape':'portrait',changed=desired!==want;releaseHomeFullscreen(surface);
   if(changed){desired=want;generation++;}
   const p=plugin();if(!(p&&typeof p.lock==='function')&&!(D.fullscreenElement&&W.screen&&W.screen.orientation&&W.screen.orientation.lock))return;
   const now=Date.now(),mismatch=actual()!==want;
   // A successful bridge reply is not proof the display rotated. Recheck
   // actual viewport and reapply if a late old game request reverses it.
   if(inFlight){if(changed||force)inFlight.again=true;return;}
   if(!changed&&!force&&lastRequested===want&&(!mismatch||now-lastAt<300))return;
   if(!changed&&force&&lastRequested===want&&now-lastAt<80&&!mismatch)return;
   const token=generation,job={again:false};inFlight=job;lastRequested=want;lastAt=now;
   let timer;
   Promise.race([request(want),new Promise(resolve=>{timer=setTimeout(resolve,700);})])
    .catch(()=>{lastRequested=null;}).finally(()=>{
      clearTimeout(timer);if(inFlight!==job)return;inFlight=null;
      if(job.again||generation!==token||desired!==(currentSurface()?'landscape':'portrait'))schedule(true);
      else if(actual()!==want)setTimeout(()=>schedule(false),160);
    });
 }
 function schedule(force=false){if(scheduled){if(force)scheduled=2;return;}scheduled=force?2:1;const run=()=>{const f=scheduled===2;scheduled=false;reconcile(f);};if(typeof W.queueMicrotask==='function')W.queueMicrotask(run);else Promise.resolve().then(run);}
 function boundary(){schedule(true);burst.forEach(clearTimeout);burst=[90,280,650,1250].map(ms=>setTimeout(()=>schedule(true),ms));}
 function observe(){
   try{new MutationObserver(records=>{
     // Filter large gameplay mutation streams: style/class/child changes on
     // actual game layers and body mounts/unmounts are enough to reconcile.
     const roots='#agm,#arena-table-modal,#o1k,#arenaSalon,#salonLobi,#ao2,#arenaTankLayer,#arenaIframeLayer,.arena-ts-duo';
     if(records.some(r=>r.target===D.body||r.target===D.documentElement||r.target.id==='ana'||(r.target.matches&&r.target.matches(roots))||
        (r.type==='childList'&&r.target.closest&&r.target.closest(roots))))schedule(false);
   }).observe(D.body,{attributes:true,attributeFilter:['class','style','hidden'],childList:true,subtree:true});}catch(_){}
   boundary();
 }
 if(D.body)observe();else D.addEventListener('DOMContentLoaded',observe,{once:true});
 ['arena:game-start','arena:game-close','arena:home','popstate','pageshow','focus','orientationchange','resize','fullscreenchange'].forEach(name=>W.addEventListener(name,name==='resize'?()=>schedule(false):boundary));
 let closingHome=false;
 function homeBoundary(){
   // Explicit ARENA home navigation already closes overlay/iframe games via
   // their existing anasayfa listeners. Close table modules that only listen
   // to their own Back buttons through the same public exit functions.
   if(!closingHome){closingHome=true;
     try{if(visible(D.querySelector('#agm:not([hidden])'))&&W.ArenaGercekMasa)W.ArenaGercekMasa.kapat();}catch(_){}
     try{if(visible(D.querySelector('#o1k.ac'))&&W.ArenaOkey101)W.ArenaOkey101.kapat();}catch(_){}
     try{for(let i=0;i<3&&visible(D.querySelector('#arenaSalon.ac'))&&W.ArenaCanliSalon;i++)W.ArenaCanliSalon.kapat();}catch(_){}
     try{if(visible(D.querySelector('#arena-table-modal:not([hidden])'))&&W.ArenaMasaOyunlari)W.ArenaMasaOyunlari.close(false);}catch(_){}
     closingHome=false;
   }boundary();
 }
 D.addEventListener('anasayfa',homeBoundary);D.addEventListener('backbutton',boundary);D.addEventListener('fullscreenchange',boundary);
 D.addEventListener('visibilitychange',()=>{if(!D.hidden)boundary();});
 W.addEventListener('message',e=>{
   const f=D.querySelector('#arenaIframeLayer[data-arena-iframe="tetrisPro"] iframe');
   if(!f||e.source!==f.contentWindow||e.origin!==W.location.origin||!e.data||e.data.type!=='arena-local-landscape')return;
   tetrixFrame=e.data.active===true?e.source:null;boundary();
 });
 try{const C=W.Capacitor,app=C&&(C.Plugins&&C.Plugins.App||(C.registerPlugin&&C.registerPlugin('App')));
   if(app&&app.addListener){const x=app.addListener('backButton',()=>setTimeout(boundary,0));if(x&&x.catch)x.catch(()=>{});
     const y=app.addListener('appStateChange',s=>{if(s&&s.isActive)boundary();});if(y&&y.catch)y.catch(()=>{});}
 }catch(_){}
 // Cheap lifecycle safety net catches third-party game callbacks that finish
 // after their layer disappeared, even if they did not dispatch close events.
 setInterval(()=>{if(!D.hidden)schedule(false);},300);
 W.ArenaOrientation={reconcile,desired:()=>currentSurface()?'landscape':'portrait',surface:currentSurface,actual,requested:()=>lastRequested};
})(window,document);
