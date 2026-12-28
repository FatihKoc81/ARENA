/* Home quick play: count only fresh public waiting rooms with real occupied seats.
   Uses existing authenticated salon/ilan and per-room read permissions. No new writes,
   backend, profile exposure, or fallback to last played game/bots. */
(function(W){
"use strict";
if(W.ArenaQuickMatch)return;
var MAP={xox:"xox",connectFour:"connectFour",checkers:"checkers",satranc:"satranc",mangala:"mangala",kartParti:"kartParti",bilardo:"bilardo",tavla:"canliSalon",okey:"okey",okey101:"yuzbir",batak:"batak"};
var FOUR={okey:1,okey101:1,batak:1},MAX_AGE=40000, busy=false,serial=0;
var own=function(o,k){return o!=null&&Object.prototype.hasOwnProperty.call(o,k);};
function validAd(a,code,now,active){
 if(!/^[A-Z0-9]{5}$/.test(code)||!a||!own(MAP,a.oyun)||!active.has(MAP[a.oyun])||a.durum!=="bekliyor"||a.bot||a.iptal||a.cancelled)return false;
 if(!FOUR[a.oyun]&&a.hizli!==true)return false; // two-seat public rooms only if in actual quick matching
 var n=a.kisi,age=now-a.t,cap=FOUR[a.oyun]?4:2;
 return Number.isInteger(n)&&n>0&&n<cap&&typeof a.t==="number"&&Number.isFinite(a.t)&&age>=-3000&&age<=MAX_AGE;
}
function candidates(list,now,active){return Object.keys(list||{}).filter(function(code){return validAd(list[code],code,now,active);});}
function roomWait(a,r,code,uid,now,active){
 if(!validAd(a,code,now,active)||!r||r.oyun!==a.oyun||r.durum!=="bekliyor"||r.acik!==true||r.iptal||r.cancelled||r.bot||r.oyunVeri||r.g||r.tavla||r[r.oyun]||!r.uye||!r.koltuk||own(r.uye,uid))return null;
 if(!FOUR[a.oyun]&&r.hizli!==true)return null;
 var cap=FOUR[a.oyun]?4:2, seen=new Set(), seats=r.koltuk, members=r.uye;
 for(var i=0;i<cap;i++){var u=seats[i],m=typeof u==="string"&&own(members,u)?members[u]:null;
  if(m&&typeof m.oturum==="string"&&m.oturum.length&&typeof m.t==="number"&&Number.isFinite(m.t)&&m.t>0&&m.t<=now+3000&&!m.bot&&!m.iptal&&!m.cancelled&&u!==uid)seen.add(u);
 }
 var n=seen.size;if(!n||n>=cap||a.kisi!==Object.keys(members).length||!seen.has(r.kur))return null;
 // Table modes publish their real bot-fill deadline. Before it is published,
 // use the same conservative wait durations as the installed table engine.
 if(FOUR[a.oyun]){
  var ttl=n===2?10000:n===3?30000:15000;
  if(r.bz&&r.bz.n===n&&typeof r.bz.t==="number"){if(!Number.isFinite(r.bz.t)||r.bz.t<=now)return null;}
  else if(now-a.t>ttl)return null;
 }else if(now-a.t>10000||(r.hzSon&&r.hzSon<=now)||(a.hzSon&&a.hzSon<=now))return null;
 return {code:code,id:MAP[a.oyun],game:a.oyun,t:a.t,users:Array.from(seen)};
}
function rank(list,rooms,uid,now,active){
 var rows=candidates(list,now,active).map(function(code){return roomWait(list[code],rooms[code],code,uid,now,active);}).filter(Boolean);
 // Never double-count the same user, even when overlapping sessions have left
 // several listings. Most recent server listing owns the waiting player.
 rows.sort(function(a,b){return b.t-a.t||a.code.localeCompare(b.code);});
 var occupied=new Set(), games={};
 rows.forEach(function(r){
  r.users=r.users.filter(function(u){if(occupied.has(u))return false;occupied.add(u);return true;});
  if(!r.users.length)return;
  var g=games[r.id]||(games[r.id]={id:r.id,count:0,t:0,rooms:[]});g.count+=r.users.length;g.t=Math.max(g.t,r.t);g.rooms.push(r);
 });
 var ranked=Object.values(games).sort(function(a,b){return b.count-a.count||b.t-a.t||a.id.localeCompare(b.id);});
 if(!ranked.length)return null;
 var best=ranked[0];best.rooms.sort(function(a,b){return b.users.length-a.users.length||b.t-a.t||a.code.localeCompare(b.code);});
 return {id:best.id,game:best.rooms[0].game,code:best.rooms[0].code,count:best.count};
}
function message(text){if(W.Ekonomi&&typeof W.Ekonomi.sor==="function")W.Ekonomi.sor("Hemen Oyna",text,[{t:"Tamam",c:"gri",f:function(){}}]);else W.alert(text);}
function delay(ms){return new Promise(function(ok){setTimeout(ok,ms);});}
async function auth(){
 var start=Date.now(),anon=false;
 while(Date.now()-start<6500){
  var f=W.firebase;
  if(f&&f.apps&&f.apps.length&&f.database){
   var a=f.auth();if(a.currentUser&&a.currentUser.uid)return {db:f.database(),uid:a.currentUser.uid,auth:a};
   if(!anon&&Date.now()-start>=1500){anon=true;try{a.signInAnonymously().catch(function(){});}catch(_){}}
  }
  await delay(175);
 }
 throw Error("auth");
}
function bounded(p,ms){var t;return Promise.race([p,new Promise(function(_,fail){t=setTimeout(function(){fail(Error("timeout"));},ms);})]).finally(function(){clearTimeout(t);});}
function read(ref){return typeof ref.get==="function"?ref.get():ref.once("value");}
function connected(db){
 return new Promise(function(ok,fail){
  var r=db.ref(".info/connected"), timer, done=false;
  function finish(err){if(done)return;done=true;clearTimeout(timer);r.off("value",cb);if(err)fail(err);else ok();}
  function cb(s){if(s.val()===true)finish();}
  timer=setTimeout(function(){finish(Error("offline"));},4500);r.on("value",cb,function(e){finish(e||Error("offline"));});
 });
}
async function scan(){
 var a=await auth(),db=a.db;await connected(db);
 var offset=(await bounded(db.ref(".info/serverTimeOffset").once("value"),3000)).val();
 if(typeof offset!=="number"||!Number.isFinite(offset))throw Error("clock");
 var now=Date.now()+offset,active=new Set(W.ArenaHub.oyunlar()),salon=db.ref("apps/"+(W.ARENA_APP||"arena")+"/salon");
 var list=(await bounded(read(salon.child("ilan").orderByChild("t").startAt(now-MAX_AGE)),4500)).val()||{};
 var codes=candidates(list,now,active),rooms={};
 // Bounded parallelism: verify each plausible listing, not unrelated rooms or profiles.
 for(var i=0;i<codes.length;i+=12)await Promise.all(codes.slice(i,i+12).map(async function(code){rooms[code]=(await bounded(read(salon.child("oda/"+code)),4500)).val();}));
 if(!(await bounded(db.ref(".info/connected").once("value"),2000)).val()||!a.auth.currentUser||a.auth.currentUser.uid!==a.uid)throw Error("offline");
 for(var attempt=0;attempt<3;attempt++){
  var best=rank(list,rooms,a.uid,Date.now()+offset,active);
  if(!best)return null;
  var verified=await Promise.all([bounded(read(salon.child("ilan/"+best.code)),3000),bounded(read(salon.child("oda/"+best.code)),3000)]);
  list[best.code]=verified[0].val();rooms[best.code]=verified[1].val();
  var current=rank(list,rooms,a.uid,Date.now()+offset,active);
  if(!current)return null;
  if(current.code!==best.code)continue;
  if(!(await bounded(db.ref(".info/connected").once("value"),2000)).val()||!a.auth.currentUser||a.auth.currentUser.uid!==a.uid)throw Error("offline");
  return current;
 }
 throw Error("queue changed");
}
async function play(button){
 if(busy)return false;busy=true;var token=++serial,deadline=Date.now()+10000;
 if(button){button.disabled=true;button.setAttribute("aria-busy","true");}
 try{
  var best=await bounded(scan(),10000);
  if(token!==serial||(button&&(!button.isConnected||!W.document.documentElement.classList.contains("az-home"))))return false;
  if(!best){message("Şu anda eşleşme bekleyen oyuncu yok.");return false;}
  // The exact existing room path revalidates the room again on join. It
  // preserves each game's seat/spectator and invitation behavior, never calls a bot.
  if(!W.ArenaOda||typeof W.ArenaOda.katil!=="function")throw Error("route");
  W.ArenaOda.katil(best.code,FOUR[best.game]?undefined:{oyun:best.game,deadline:deadline});return true;
 }catch(_){if(token===serial)message("Eşleşme verilerine şu anda ulaşılamıyor. Bağlantını kontrol edip tekrar dene.");return false;}
 finally{if(token===serial){if(button){button.disabled=false;button.removeAttribute("aria-busy");} // prevent rapid duplicate route
  setTimeout(function(){if(token===serial)busy=false;},1000);}}
}
W.ArenaQuickMatch={play:play,rank:rank,candidates:candidates};
})(typeof window!=="undefined"?window:globalThis);
