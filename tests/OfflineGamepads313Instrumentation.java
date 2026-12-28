package com.fatihkoc.arena.fixture;
import android.app.Activity;
import android.app.Instrumentation;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.os.Bundle;
import android.speech.tts.Voice;
import java.util.Locale;
import java.util.Collections;
import java.lang.reflect.Method;
import android.view.InputDevice;
import android.webkit.WebView;
import org.json.JSONObject;
import org.json.JSONArray;
import org.json.JSONTokener;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicReference;

/* Disposable fixture only, runs the actual candidate WebView offline. Virtual pads are explicitly
 * injected JavaScript fixtures; no claim that USB dongle hardware is attached to the emulator. */
public final class OfflineGamepads313Instrumentation extends Instrumentation {
 @Override public void onCreate(Bundle args){super.onCreate(args);start();}
 private static void req(boolean ok,String text){if(!ok)throw new AssertionError(text);}
 private Object eval(WebView web,String js)throws Exception{
  CountDownLatch l=new CountDownLatch(1);AtomicReference<String> r=new AtomicReference<>();
  runOnMainSync(()->web.evaluateJavascript(js,v->{r.set(v);l.countDown();}));
  req(l.await(30,TimeUnit.SECONDS),"WebView eval timed out: "+js.substring(0,Math.min(js.length(),150)));
  return new JSONTokener(r.get()==null?"null":r.get()).nextValue();
 }
 private void until(WebView w,String js,long ms,String failure)throws Exception{
  long end=System.nanoTime()+TimeUnit.MILLISECONDS.toNanos(ms);
  while(System.nanoTime()<end){if(Boolean.TRUE.equals(eval(w,"Boolean("+js+")")))return;Thread.sleep(200);}
  throw new AssertionError(failure);
 }
 private void checkpoint(String s){Bundle b=new Bundle();b.putString("stream","\nCHECKPOINT "+s+"\n");sendStatus(1,b);}
 private JSONObject json(WebView w,String js)throws Exception{
  Object v=eval(w,"JSON.stringify("+js+")");req(v instanceof String,"missing JSON state: "+js);return new JSONObject((String)v);
 }
 @Override public void onStart(){Bundle out=new Bundle();try{
  Context c=getTargetContext();PackageInfo info=c.getPackageManager().getPackageInfo(c.getPackageName(),0);
  req("com.fatihkoc.arena.mobile.test".equals(c.getPackageName())&&info.getLongVersionCode()==1474L&&"1.0.313".equals(info.versionName),"wrong Test package or version");
  Class<?> nativeSes=c.getClassLoader().loadClass("com.fatihkoc.arena.mobile.ArenaSesPlugin");
  Method turkce=nativeSes.getMethod("turkceUygun",Voice.class);
  req(Boolean.TRUE.equals(turkce.invoke(null,new Voice("fixture-tr",new Locale("tr","TR"),300,300,false,Collections.<String>emptySet()))),"Native strict Turkish voice rejected a Turkish locale");
  req(Boolean.FALSE.equals(turkce.invoke(null,new Voice("fixture-en",Locale.US,300,300,false,Collections.<String>emptySet()))),"Native strict Turkish voice accepted English");
  req(Boolean.FALSE.equals(turkce.invoke(null,new Voice("fixture-uninstalled",new Locale("tr","TR"),300,300,false,Collections.singleton("notInstalled")))),"Native strict Turkish voice accepted not installed voice");
  req(Boolean.FALSE.equals(turkce.invoke(null,new Object[]{null})),"Native strict Turkish voice accepted null");
  checkpoint("Actual Android native strict Turkish voice guard: Turkish accepted, English/notInstalled/null rejected");
  int physical=0;for(int id:InputDevice.getDeviceIds()){InputDevice d=InputDevice.getDevice(id);if(d!=null&&(d.supportsSource(InputDevice.SOURCE_GAMEPAD)||d.supportsSource(InputDevice.SOURCE_JOYSTICK)))physical++;}
  Intent intent=new Intent(Intent.ACTION_MAIN);intent.setClassName(c.getPackageName(),"com.fatihkoc.arena.mobile.MainActivity");intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
  Activity a=startActivitySync(intent);Object bridge=a.getClass().getMethod("getBridge").invoke(a);WebView w=(WebView)bridge.getClass().getMethod("getWebView").invoke(bridge);
  until(w,"document.readyState==='complete'&&window.ArenaHub&&window.ArenaTankBattleCity&&window.ArenaLocalPads&&window.ArenaOda&&typeof ArenaOda.kurKod==='function'&&window.ArenaGercekMasa&&typeof ArenaGercekMasa.onlineKur==='function'&&window.ArenaOyunGiris&&typeof ArenaOyunGiris.ac==='function'",90000,"Actual native WebView did not load complete controller and multiplayer routes");
  Object batakRoute=eval(w,"(()=>{let original=ArenaGercekMasa.onlineKur,result=null,got=null;try{ArenaGercekMasa.onlineKur=(acik,oy,cb)=>{result={acik,oy,callback:typeof cb==='function'};cb('LOCAL');};ArenaOda.kurKod('batak',v=>{got=v});return result?.oy==='batak'&&result.callback&&got==='LOCAL'?true:JSON.stringify({result,got})}catch(e){return JSON.stringify({fixtureError:String(e?.message||e)})}finally{ArenaGercekMasa.onlineKur=original}})()");
  req(Boolean.TRUE.equals(batakRoute),"Actual Android Batak callback route did not use real table engine: "+batakRoute);
  checkpoint("Actual Android WebView canonical Batak callback route (offline interception)");
  eval(w,"(()=>{window.__fixtureBilardoRoute=null;window.__fixtureOldHizli=ArenaOda.hizli;ArenaOda.hizli=(id,bot,iptal)=>{window.__fixtureBilardoRoute={id,bot:typeof bot==='function',iptal:typeof iptal==='function'}};ArenaOyunGiris.ac('bilardo');document.querySelector('[data-og=oyna]').click();return true})()");
  until(w,"window.__fixtureBilardoRoute?.id==='bilardo'&&window.__fixtureBilardoRoute.bot&&window.__fixtureBilardoRoute.iptal",8000,"Actual Android Bilardo Hemen Oyna did not use shared matchmaking route");
  eval(w,"ArenaOda.hizli=window.__fixtureOldHizli;true");
  checkpoint("Actual Android WebView Bilardo Hemen Oyna invokes shared quick match (offline interception only)");
  // Disposable WebView fixture: verify actual app catalog, removed routes, preserved history.
  // The real home UI may duplicate a game in its featured strip as well as its
  // paged grid. Assert the canonical grid and unique set instead of raw node count.
  eval(w,"ArenaOyunGiris.kapat();ArenaHub.goHome();true");
  until(w,"window.ArenaTasarim&&document.querySelector('.az-izgara')&&document.querySelectorAll('.az-izgara [data-az-oyun]').length===30&&new Set(Array.from(document.querySelectorAll('[data-az-oyun]')).map(e=>e.dataset.azOyun)).size===30&&ArenaHub.oyunlar().every(id=>document.querySelector('.az-izgara [data-az-oyun='+id+']'))",35000,"Actual Test307 catalog did not render exactly 30 unique games in the canonical game grid");
  checkpoint("Native catalog raw nodes="+eval(w,"document.querySelectorAll('[data-az-oyun]').length")+", grid="+eval(w,"document.querySelectorAll('.az-izgara [data-az-oyun]').length"));
  req(Boolean.TRUE.equals(eval(w,"(()=>{localStorage.setItem('arenaBlokRekor','1830');localStorage.setItem('arenaHalka2Seviye','74');const ids=['blokbulmaca','halkalar'];let ok=ArenaHub.oyunlar().length===30&&ids.every(id=>!ArenaHub.defs[id]&&!ArenaHub.oyunlar().includes(id)&&!document.querySelector('[data-az-oyun='+id+']')&&!ArenaOyunGiris.var(id)&&ArenaOyunGiris.ac(id)===false&&ArenaHub.launchGame(id)===false&&!ArenaMiniOyunlar.varMi(id)&&ArenaMiniOyunlar.ac(id)===false&&ArenaOda.kurKod(id)===false&&ArenaOda.hizli(id)===false&&ArenaOda.davetGeldi({oyun:id,kod:'ABCDE'})===false&&!ArenaOda.oyunlar().some(x=>x.id===id)&&ArenaTankBattleCity.ac(id)===false);return ok&&localStorage.getItem('arenaBlokRekor')==='1830'&&localStorage.getItem('arenaHalka2Seviye')==='74'})()")),"Native removed game routes/history regression");
  checkpoint("Actual Android WebView 30 active games, removed WoodFit/Halkalar routes and invitations blocked, history untouched");
  // The Renk Yolu tile is on the second pager page; its image is lazy-loaded.
  // Use the real pagination control so native WebView requests the icon it shows.
  req(Boolean.TRUE.equals(eval(w,"(()=>{const c=document.querySelector('.az-izgara [data-az-oyun=renkYolu]');if(!c)return false;const idx=Array.from(c.parentNode.parentNode.children).indexOf(c.parentNode);if(idx>0){const b=document.querySelector('[data-az-iz='+String.fromCharCode(34)+idx+String.fromCharCode(34)+']');if(!b)return false;b.click()}return true})()")),"Native actual pager could not show Renk Yolu game card");
  until(w,"(()=>{const i=document.querySelector('.az-izgara [data-az-oyun=renkYolu] img');if(!i)return false;const r=i.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth+2&&r.width>0&&i.getAttribute('src')==='assets/game-art/oyun-renkYolu.svg?v=306'&&i.complete&&i.naturalWidth>0})()",18000,"Actual Renk Yolu branded visible home icon did not load");
  checkpoint("Actual Android Renk Yolu original new logo on home game card");
  int[] levels={1,100,500,1000}, cells={20,20,42,80}, ropes={4,4,8,12};
  for(int q=0;q<levels.length;q++){
    int lv=levels[q],nc=cells[q];
    eval(w,"localStorage.setItem('arena_ry_sev','"+lv+"');localStorage.removeItem('arena_ry_campaign_paths_v1');ArenaOyunGiris.ac('renkYolu');document.querySelector('#ogEkran [data-og=oyna]').click();true");
    until(w,"window.ArenaOyunlar4.durum().ry?.sev==="+lv+"&&document.querySelectorAll('#ryTah .ry-h').length==="+nc+"&&document.querySelector('.ry-level')?.textContent.includes('/ 1000')",16000,"Actual Android Renk Yolu stage "+lv+" did not launch correct campaign dimensions");
    req(Boolean.TRUE.equals(eval(w,"!ArenaZorluk.var('renkYolu')&&document.querySelector('#ryTah').getBoundingClientRect().width>0")),"Renk Yolu campaign selector/display");
    checkpoint("Actual Android Renk Yolu Hemen Oyna level "+lv+" grid "+nc+" cells, 1000-stage progression");
    if(q==0){
      req(Boolean.TRUE.equals(eval(w,"document.querySelectorAll('#ryTah svg circle').length===ArenaOyunlar4.durum().ry.b.uclar.length*2&&document.querySelector('#ryTah svg polygon')===null&&document.querySelector('#ryMoves')?.textContent==='0'&&document.querySelector('#ryFill')?.textContent==='%0'")),"Native Renk Yolu equal circle endpoints or flow counters missing");
      req(Boolean.TRUE.equals(eval(w,"(()=>{const t=document.querySelector('#ryTah'),s=ArenaOyunlar4.durum().ry,y=s.b.cozum[0].slice().reverse().slice(0,3);function fire(type,h){const c=Array.from(t.querySelectorAll('.ry-h')).find(e=>Number(e.dataset.h)===h),r=c.getBoundingClientRect();t.dispatchEvent(new PointerEvent(type,{bubbles:true,cancelable:true,pointerId:19,button:0,pointerType:'touch',isPrimary:true,clientX:r.left+r.width/2,clientY:r.top+r.height/2}));}fire('pointerdown',y[0]);y.slice(1).forEach(h=>fire('pointermove',h));fire('pointerup',y[y.length-1]);const q=ArenaOyunlar4.durum().ry;return q.hamle===1&&JSON.stringify(q.yol[0])===JSON.stringify(y)&&document.querySelector('#ryMoves').textContent==='1'})()")),"Native real reverse-direction Renk Yolu flow pointer drag failed");
      eval(w,"document.querySelector('[data-a=ryUndo]').click();true");
      req(Boolean.TRUE.equals(eval(w,"ArenaOyunlar4.durum().ry.hamle===0&&document.querySelector('#ryFill').textContent==='%0'")),"Native Renk Yolu undo or fill counter did not restore");
      checkpoint("Actual Android Renk Yolu equal endpoints, reverse drag, move and fill counters, undo");
    }
    eval(w,"ArenaMiniOyunlar.kapat();ArenaHub.goHome();true");
  }
  for(int q=0;q<levels.length;q++){
    int lv=levels[q],rp=ropes[q];
    eval(w,"localStorage.setItem('arenaIpUstasi_v1',JSON.stringify({schema:3,layout:'grid',level:"+lv+",difficulty:2,records:{}}));ArenaOyunGiris.ac('ipUstasi');document.querySelector('#ogEkran [data-og=oyna]').click();true");
    String ip="document.querySelector('#arenaIframeLayer iframe')?.contentWindow";
    until(w,ip+"?.ArenaIpUstasi?.state().level==="+lv+"&&"+ip+".ArenaIpUstasi.state().pos.length==="+(2*rp)+"&&"+ip+".document.querySelector('#level').textContent.includes('/ 1000')",18000,"Actual Android İp Ustası stage "+lv+" did not launch correct campaign rope count");
    req(Boolean.TRUE.equals(eval(w,"!ArenaZorluk.var('ipUstasi')&&"+ip+".document.querySelector('#board').getBoundingClientRect().width>0")),"İp Ustası campaign selector/board display");
    checkpoint("Actual Android İp Ustası iframe Hemen Oyna level "+lv+" with "+rp+" ropes and visible board");
    if(q==0){
      req(Boolean.TRUE.equals(eval(w,ip+".ArenaIpUstasi.state().remaining==="+rp+"&&"+ip+".ArenaIpUstasi.state().cleared.length===0")),"New rope puzzle should start fully tangled");
      for(int m=0;m<32;m++){
        if(Boolean.TRUE.equals(eval(w,ip+".ArenaIpUstasi.state().cleared.length>0")))break;
        req(Boolean.TRUE.equals(eval(w,"(()=>{const f="+ip+",d=f.document;d.querySelector('#hint').click();const h=f.ArenaIpUstasi.state().hint;if(!h)return false;const socket=Array.from(d.querySelectorAll('[data-socket]')).find(e=>Number(e.getAttribute('data-socket'))===h.to);if(!socket)return false;const before=f.ArenaIpUstasi.state().moves;socket.dispatchEvent(new f.PointerEvent('pointerdown',{bubbles:true,cancelable:true,button:0,pointerId:1,isPrimary:true,pointerType:'touch'}));return f.ArenaIpUstasi.state().moves===before+1})()")),"Native hint pointer event did not execute legal move");
        Thread.sleep(250);
      }
      until(w,ip+".ArenaIpUstasi.state().cleared.length>0&&"+ip+".ArenaIpUstasi.state().remaining<"+rp+"",10000,"Actual native rope clearance did not occur after legal hint moves");
      req(Boolean.TRUE.equals(eval(w,"(()=>{const f="+ip+",s=f.ArenaIpUstasi.state();return s.cleared.every(i=>!Array.from(f.document.querySelectorAll('[data-pin]')).some(e=>Math.floor(Number(e.getAttribute('data-pin'))/2)===i))})()")),"Cleared rope still has playable endpoints");
      req(Boolean.TRUE.equals(eval(w,ip+".document.querySelector('#tree')===null&&"+ip+".document.querySelector('.winter-landscape')===null&&"+ip+".document.querySelector('#treeOrnaments')===null")),"Native Ip Ustasi decorative winter scene was retained");
      checkpoint("Actual Android İp Ustası legal hint moves clear ropes, free sockets without decorative scene");
    }
    eval(w,"ArenaTankBattleCity.kapat();ArenaHub.goHome();true");
    until(w,"!document.querySelector('#arenaIframeLayer iframe')",8000,"Native İp Ustası did not close");
  }

  for(int mode=1;mode<=4;mode++){
    eval(w,"ArenaZorluk.ayarla('okbulmaca',"+mode+");ArenaOyunGiris.ac('okbulmaca');document.querySelector('#ogEkran [data-og=oyna]').click();true");
    until(w,"ArenaBulmacaEk.okProgress("+mode+").level===1&&document.querySelectorAll('.okg').length===ArenaBulmacaEk._okKampanya("+mode+",1).oklar.length",16000,"Native Ok Labirenti mode "+mode+" mismatch");
    req(Boolean.TRUE.equals(eval(w,"(()=>{const b=ArenaBulmacaEk._okKampanya("+mode+",1),s=document.querySelector('.okalan svg');return b.C*b.R>="+(mode==1?72:156)+"&&s.getBoundingClientRect().width>0})()")),"Native arrow board geometry");
    if(mode==1){
      req(Boolean.TRUE.equals(eval(w,"(()=>{const b=ArenaBulmacaEk._okKampanya(1,1),i=b.solution[0],al=document.querySelector('.okalan'),e=Array.from(document.querySelectorAll('.okg')).find(g=>+g.dataset.i===i).querySelector('.cz'),r=e.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;function fire(t,ty,xx,yy){t.dispatchEvent(new PointerEvent(ty,{bubbles:true,cancelable:true,pointerType:'touch',pointerId:34,isPrimary:true,button:0,clientX:xx,clientY:yy}))}const before=document.querySelector('.ok-kalan').textContent,hearts=document.querySelector('.kalpler').innerHTML;fire(e,'pointerdown',x,y);if(document.querySelectorAll('.ok-preview').length!==1||document.querySelector('.ok-kalan').textContent!==before)return false;fire(al,'pointermove',x+29,y);fire(al,'pointerup',x+29,y);if(document.querySelector('.ok-preview')||document.querySelector('.ok-kalan').textContent!==before||document.querySelector('.kalpler').innerHTML!==hearts)return false;fire(e,'pointerdown',x,y);fire(al,'pointerup',x,y);return document.querySelectorAll('.okg.git').length===1&&document.querySelector('.ok-kalan').textContent===(b.oklar.length-1)+' ok kaldı'&&!document.querySelector('.okzoom')})()")),"Native arrow hold preview, cancel or release failed");
      checkpoint("Actual Android Ok Labirenti hold preview, lateral cancel, release and hidden zoom buttons");
    }
    checkpoint("Actual Android Ok Labirenti Hemen Oyna mode "+mode+" independent level 1 and visible board");
    eval(w,"ArenaMiniOyunlar.kapat();ArenaHub.goHome();true");
  }
  eval(w,"(()=>{localStorage.setItem('arenaSortLevel_colorSort','2');localStorage.setItem('arenaSfx','off');window.__sortStyle='kure';const old=window.ArenaMiniOyunlar.ac;window.ArenaMiniOyunlar.ac=function(k){if(k!=='colorSort')return old(k);const random=Math.random;let seed=4;Math.random=()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return(seed>>>0)/4294967296};try{return old(k)}finally{Math.random=random;window.ArenaMiniOyunlar.ac=old}};ArenaOyunGiris.ac('colorSort');document.querySelector('#ogEkran [data-og=oyna]').click();return true})()");
  until(w,"document.querySelector('.mg-sort-tube')&&ArenaMiniOyunlar.durum()?.id==='colorSort'",16000,"Native Renk Sırası launch");
  Object sortProof=eval(w,"(()=>{let ts,b;function board(){ts=Array.from(document.querySelectorAll('.mg-sort-tube'));return ts.map(t=>Array.from(t.querySelectorAll('.mg-ball,.mg-liquid:not(.empty)')).map(x=>x.className.split(' ').find(k=>['r','g','b','y','p','o','c','m','w','l'].includes(k))))}b=board();let i=2,j=3,c=b[i]?.at(-1),k=0;while(b[i]&&b[j]&&k<b[i].length&&b[i][b[i].length-1-k]===c&&k+b[j].length<4)k++;if(k!==2||b[j].length&&b[j].at(-1)!==c)return JSON.stringify({stage:'deterministic board mismatch',b,k});window.__sortBefore=JSON.stringify(b);function point(el){let r=el.getBoundingClientRect();for(const fy of [.65,.5,.8,.35,.25]){let x=r.left+r.width/2,y=r.top+r.height*fy,t=document.elementFromPoint(x,y);if(t&&t.closest('.mg-sort-tube')===el)return{x,y,t}}return null}let a=point(ts[i]),z=point(ts[j]);if(!a||!z)return JSON.stringify({stage:'no visible on-screen hit',i,j,b});function fire(t,ty,x,y){t.dispatchEvent(new PointerEvent(ty,{bubbles:true,cancelable:true,pointerId:29,button:0,pointerType:'touch',isPrimary:true,clientX:x,clientY:y}))}fire(a.t,'pointerdown',a.x,a.y);for(let v=1;v<=5;v++)fire(a.t,'pointermove',a.x+(z.x-a.x)*v/5,a.y+(z.y-a.y)*v/5);const ghosts=document.querySelectorAll('.sort-drag-ghost').length;if(ghosts<k)return JSON.stringify({stage:'drag preview',ghosts,k,b});fire(z.t,'pointerup',z.x,z.y);const after=board(),moves=ArenaMiniOyunlar.durum().moves;return moves===1&&after[j].length===b[j].length+k?true:JSON.stringify({stage:'release',moves,ghosts,i,j,k,b,after,hit:document.elementFromPoint(z.x,z.y)?.closest('.mg-sort-tube')?.dataset.i})})()");
  req(Boolean.TRUE.equals(sortProof),"Actual Renk Sırası group pointer transfer failed: "+sortProof);
  Thread.sleep(950);
  eval(w,"document.querySelector('[data-mg=sort-undo]').click();true");
  req(Boolean.TRUE.equals(eval(w,"ArenaMiniOyunlar.durum().moves===0&&JSON.stringify(Array.from(document.querySelectorAll('.mg-sort-tube')).map(t=>Array.from(t.querySelectorAll('.mg-ball,.mg-liquid:not(.empty)')).map(x=>x.className.split(' ').find(k=>['r','g','b','y','p','o','c','m','w','l'].includes(k)))))===window.__sortBefore")),"Native Renk Sırası undo failed");
  checkpoint("Actual Android Renk Sırası group drag and undo");
  eval(w,"ArenaMiniOyunlar.kapat();ArenaHub.goHome();true");
  eval(w,"ArenaZorluk.ayarla('miniSudoku',1);localStorage.setItem('arenaSudokuOtoTamamla_v1','1');ArenaOyunGiris.ac('miniSudoku');document.querySelector('#ogEkran [data-og=oyna]').click();true");
  until(w,"ArenaSudoku.durum()&&document.querySelectorAll('.sdp-grid .sdp-c').length===81",16000,"Native Sudoku launch");
  eval(w,"(()=>{window.__sudokuCheckSeen=false;const scan=()=>{const e=document.querySelector('.sdp-check');if(e&&e.textContent==='✓'&&e.getAttribute('aria-label')==='Sudoku tamamlandı')window.__sudokuCheckSeen=true};window.__sudokuCheckObserver=new MutationObserver(scan);window.__sudokuCheckObserver.observe(document.body,{childList:true,subtree:true});scan();return true})()");
  req(Boolean.TRUE.equals(eval(w,"(()=>{const s=ArenaSudoku.durum(),blank=s.tahta.flatMap((v,i)=>v?[]:[i]);function fill(i,v){Array.from(document.querySelectorAll('.sdp-c')).find(e=>+e.dataset.i===i).click();Array.from(document.querySelectorAll('[data-sd=rakam]')).find(e=>+e.dataset.n===v).click()}for(const i of blank.slice(0,-10))fill(i,s.cozum[i]);if(ArenaSudoku.durum().tahta.filter(v=>!v).length!==10||document.querySelector('.sdp-auto'))return false;const i=blank.at(-10);fill(i,s.cozum[i]);return ArenaSudoku.durum().tahta.filter(v=>!v).length===9&&!!document.querySelector('.sdp-auto')})()")),"Native Sudoku automatic completion threshold failed");
  until(w,"ArenaSudoku.durum().bitti&&!ArenaSudoku.durum().kaybetti&&JSON.stringify(ArenaSudoku.durum().tahta)===JSON.stringify(ArenaSudoku.durum().cozum)&&window.__sudokuCheckSeen===true",20000,"Native Sudoku verified solved board and completion check");
  eval(w,"window.__sudokuCheckObserver.disconnect();true");
  checkpoint("Actual Android Sudoku last nine proven cells and genuine completion");
  eval(w,"ArenaMiniOyunlar.kapat();ArenaHub.goHome();true");
  eval(w,"(()=>{window.__ttsStrictResult='pending';const p=window.Capacitor?.Plugins?.ArenaSes;if(!p){window.__ttsStrictResult='MISSING_PLUGIN';return true;}p.sesler().then(()=>p.konus({metin:'Türkçe test',ses:'fixture-nonexistent-voice',hiz:.85})).then(()=>{window.__ttsStrictResult='UNEXPECTED_SPEECH'}).catch(e=>{window.__ttsStrictResult=String(e?.message||e)});return true})()");
  until(w,"window.__ttsStrictResult!=='pending'",35000,"Actual native TTS strict rejection did not respond");
  Object strict=eval(w,"window.__ttsStrictResult");
  req(strict instanceof String&&(((String)strict).contains("TR_VOICE_UNAVAILABLE")||((String)strict).contains("Ses motoru açılamadı")||((String)strict).contains("Ses motoru hazır değil")),"Actual native TTS accepted unknown voice or failed unexpected: "+strict);
  checkpoint("Actual native TTS unknown voice fail-closed: "+strict);

  req(Boolean.TRUE.equals(eval(w,"typeof navigator.getGamepads==='function'")),"Actual Android WebView does not expose Gamepad API");checkpoint("Actual Android WebView Gamepad API available; physical devices="+physical);
  req(Boolean.TRUE.equals(eval(w,"(function(){window.__fixturePads=[];window.__setFixturePads=(a,b)=>{window.__fixturePads=[a,b].map((v,i)=>v===null?null:{id:'Fixture identical HID',index:v.index??i,mapping:v.mapping??'standard',connected:true,axes:v.axis||[0,0,0,0],buttons:Array.from({length:17},(_,j)=>({pressed:(v.b||[]).includes(j),value:(v.b||[]).includes(j)?1:0}))})};Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>window.__fixturePads});__setFixturePads({},{});window.__padManager=ArenaLocalPads.create();__padManager.poll();return __padManager.states().every(s=>s.ready)})()")),"two unique fixture devices failed");
  req(Boolean.TRUE.equals(eval(w,"(function(){__setFixturePads({axis:[-1,0,0,0],b:[0]},{axis:[1,0,0,0],b:[2]});let a=__padManager.poll();return a[0].index===0&&a[1].index===1&&a[0].left&&!a[0].right&&a[1].right&&!a[1].left&&a[0].a&&!a[1].a&&a[1].x&&!a[0].x})()")),"Android WebView pad independence failed");checkpoint("Two separate virtual HID indexes and independent D-pad/axis/button states");
  req(Boolean.TRUE.equals(eval(w,"(function(){__setFixturePads({},null);let a=__padManager.poll();return a[0].connected&&!a[1].connected&&!a[1].fire})()")),"disconnect did not clear pad");
  req(Boolean.TRUE.equals(eval(w,"(()=>{window.__g=(a,b)=>__setFixturePads(...[a,b].map(v=>v===null?null:{mapping:'',axis:[0,0,0,0,-1],...v}));window.__fixtureClock=0;window.__gManager=ArenaLocalPads.create({now:()=>__fixtureClock});const poll=(a,b)=>{__g(a,b);__fixtureClock+=100;return __gManager.poll()};for(let i=0;i<4;i++)poll({},{});if(__gManager.ready()||!__gManager.describe().includes('Kalibrasyon'))return false;const x=[{axis:[0,0,-1,0,-1]},{axis:[0,0,1,0,-1]},{axis:[0,0,0,-1,-1]},{axis:[0,0,0,1,-1]},{b:[6]},{b:[3]},{b:[9]},{b:[1]},{b:[12]},{b:[7]}];for(const d of x){poll(d,d);poll(d,d);for(let i=0;i<3;i++)poll({},{});}for(let i=0;i<3;i++)poll({},{});if(!__gManager.ready())return false;const a=poll({axis:[0,0,0,-1,-1],b:[6]},{axis:[0,0,0,1,-1],b:[9]});if(!a[0].left||!a[0].a||!a[1].right||!a[1].x||a[0].x||a[1].a)return false;poll({},null);poll({},{index:5});poll({},{index:5});poll({},{index:5,b:[3]});const reclaimed=poll({},{index:5,b:[3]});if(reclaimed[1].index!==5||reclaimed[1].ready||reclaimed[1].b)return false;poll({},{index:5});return __gManager.ready()})()")),"WebView actual generic calibration/any-button reconnection failed");
  checkpoint("Actual Android WebView nonstandard axis/button calibration and B-button new-index neutral-gated reconnect");
  eval(w,"__g({},{});ArenaGamepadSettings.open();document.querySelector('[data-ags=gamepad]').click();document.querySelector('[data-ags=tetrisPro]').click();true");
  until(w,"document.querySelector('.ts-action')&&!document.querySelector('.ts-action').disabled",20000,"Tetrix Gamepad Plus start not ready");
  eval(w,"document.querySelector('.ts-action').click();true");
  until(w,"ArenaTetrixSnakeDuo.state()?.phase==='playing'&&ArenaTetrixSnakeDuo.state().data.every(d=>d.cols===12&&d.visibleRows===20&&d.board.length===22&&d.board.every(r=>r.length===12))",12000,"Two actual 12x20 boards not launched");
  // fresh() intentionally clears both neutral gates. Do not hold an axis
  // until actual engine pad states acknowledge neutral after starting/rotation.
  until(w,"!document.hidden&&ArenaTetrixSnakeDuo.state()?.phase==='playing'&&ArenaTetrixSnakeDuo.state().pads.every(p=>p.connected&&p.ready&&!p.left&&!p.right)",15000,"Actual dual game did not observe both neutral controls after start");
  JSONArray before=json(w,"ArenaTetrixSnakeDuo.state()").getJSONArray("data");double p1=before.getJSONObject(0).getDouble("x"),p2=before.getJSONObject(1).getDouble("x");
  eval(w,"__g({axis:[0,0,0,-1,-1]},{axis:[0,0,0,1,-1]});true");
  until(w,"ArenaTetrixSnakeDuo.state().data[0].x<"+p1+"&&ArenaTetrixSnakeDuo.state().data[1].x>"+p2,12000,"Independent 12x20 board movement failed");
  eval(w,"__g({},{});true");Thread.sleep(400);eval(w,"__g({b:[1]},{});true");
  until(w,"ArenaTetrixSnakeDuo.state().data[0].score>0&&ArenaTetrixSnakeDuo.state().data[1].score===0",10000,"Independent score drop failed");
  checkpoint("Actual Android WebView dual 12x20 boards move/drop independently");
  eval(w,"__g({},null);true");until(w,"ArenaTetrixSnakeDuo.state().phase==='paused'",20000,"Tetrix disconnect did not pause");
  eval(w,"__g(null,null);ArenaTetrixSnakeDuo.close();ArenaGamepadSettings.close();true");
  Thread.sleep(700);until(w,"!document.hidden&&window.ArenaHub",20000,"Native home did not settle after dual orientation");
  eval(w,"ArenaHub.launchGame('tetrisPro');true");
  until(w,"document.querySelector('#arenaIframeLayer iframe')?.contentWindow?.__blok?.durum().sayfa==='oyun'",35000,"Actual solo Tetrix did not launch");
  String solo="document.querySelector('#arenaIframeLayer iframe').contentWindow.__blok";
  until(w,solo+".durum().alan.length===22&&"+solo+".durum().alan.every(r=>r.length===12)",12000,"Solo 12x20 board mismatch");
  eval(w,"(()=>{const g="+solo+";const a=Array.from({length:22},()=>Array(12).fill(0));a[21].fill('T',0,8);g.set({alan:a,parca:{t:'I',r:0,x:8,y:10}});g.eylem('sert',true);return true})()");
  until(w,solo+".durum().satir===1&&"+solo+".durum().parca",16000,"Native solo 12-wide row clear failed");
  checkpoint("Actual Android WebView 12-wide solo row clear");
  eval(w,"ArenaTankBattleCity.kapat();ArenaHub.goHome();true");
  until(w,"!document.hidden&&!document.querySelector('#arenaIframeLayer iframe')",20000,"Native solo close and home did not settle");
  eval(w,"ArenaOyunGiris.ac('yapboz');document.querySelector('#ogEkran [data-og=oyna]').click();true");
  until(w,"window.ArenaYapboz&&ArenaYapboz.acik()&&document.querySelectorAll('#ypz .zor [data-a=parca]').length===6",16000,"Native Yapboz gallery launch");
  req(Boolean.TRUE.equals(eval(w,"JSON.stringify(Array.from(document.querySelectorAll('#ypz .zor [data-a=parca]')).map(e=>+e.dataset.i))===JSON.stringify([25,50,100,250,500,1000])&&document.querySelectorAll('#ypz [data-a=sahne]').length===89")),"Native Yapboz gallery exact piece options or new original gallery missing");
  req(Boolean.TRUE.equals(eval(w,"(()=>{const e=document.querySelector('#ypz .kategoriler'),a=[...e.children].map(x=>x.offsetTop);return a.every(x=>x===a[0])&&getComputedStyle(e).flexWrap==='nowrap'&&getComputedStyle(e).overflowX==='auto'&&ArenaYapboz.SAHNE.length===157&&document.querySelector('#ypz [data-a=sahne]').dataset.i==='68'})()")),"Native photo gallery categories must scroll in one row and legacy IDs remain");
  eval(w,"document.querySelector('#ypz [data-i=Arşiv]').click();true");until(w,"document.querySelectorAll('#ypz [data-a=sahne]').length===68",8000,"Native legacy gallery unavailable");
  eval(w,"document.querySelector('#ypz [data-i=Tümü]').click();document.querySelector('#ypz [data-a=sahne][data-i=70]').click();true");
  until(w,"ArenaYapboz.durum()?.kalan===25",16000,"Native new offline photograph did not decode");
  eval(w,"document.querySelector('#ypz [data-a=photo]').click();true");
  until(w,"document.querySelector('#ypz .foto-credit')?.textContent.includes('commons.wikimedia.org')",8000,"Native photo credit missing");
  eval(w,"document.querySelector('#ypz [data-a=photoclose]').click();document.querySelector('#ypz [data-a=geri]').click();true");
  checkpoint("Actual Android 89 photographs, legacy archive, one-row categories, offline CC photo with credits");
  for(int n:new int[]{25,50,100,250,500,1000}){
    eval(w,"Array.from(document.querySelectorAll('#ypz [data-a=parca]')).find(e=>+e.dataset.i==="+n+").click();document.querySelector('#ypz [data-a=sahne]').click();true");
    until(w,"ArenaYapboz.durum()?.C*ArenaYapboz.durum()?.R==="+n+"&&ArenaYapboz.durum()?.kalan==="+n+"&&document.querySelectorAll('#ypz .tray-grid [data-piece]').length<=8",16000,"Native Yapboz actual "+n+" pieces");
    if(n==25){
      req(Boolean.TRUE.equals(eval(w,"(()=>{const s=ArenaYapboz.durum(),e=document.querySelector('#ypz .tray-grid [data-piece]'),id=+e.dataset.piece,r=e.getBoundingClientRect(),b=document.querySelector('#ypz .tah').getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2,xx=b.left+(id%s.C+.5)*b.width/s.C,yy=b.top+(Math.floor(id/s.C)+.5)*b.height/s.R;function fire(ty,a,z){e.dispatchEvent(new PointerEvent(ty,{bubbles:true,cancelable:true,pointerId:53,button:0,pointerType:'touch',isPrimary:true,clientX:a,clientY:z}))}fire('pointerdown',x,y);fire('pointermove',xx,yy);fire('pointerup',xx,yy);const q=ArenaYapboz.durum();return q.kalan===24&&q.done.includes(id)})()")),"Native Yapboz actual piece drag placement failed");
      eval(w,"document.querySelector('#ypz [data-a=geri]').click();document.querySelector('#ypz [data-a=sahne]').click();true");
      until(w,"ArenaYapboz.durum()?.kalan===24&&ArenaYapboz.durum().done.length===1",16000,"Native Yapboz saved placement did not resume");
      checkpoint("Actual Android Yapboz drag locks correct piece and resumes saved progress");
    }
    if(n==1000){
      req(Boolean.TRUE.equals(eval(w,"(()=>{const q=ArenaYapboz.durum(),c=document.querySelector('#ypz .tah .hayal');return q.texW>=1280&&q.texH>=2048&&q.texW<=1600&&q.texH<=2560&&c.width===q.texW&&c.height===q.texH&&ArenaYapboz.SAHNE[68].src.startsWith('data:image/webp;base64,')})()")),"Native Yapboz 1000 high-detail offline raster texture missing");
      checkpoint("Actual Android Yapboz 1000 high-resolution texture and source gallery preserved");
    }
    checkpoint("Actual Android Yapboz exact "+n+" pieces with bounded tray DOM");
    eval(w,"document.querySelector('#ypz [data-a=geri]').click();true");
    until(w,"document.querySelector('#ypz .zor [data-a=parca]')!==null",10000,"Native Yapboz return gallery");
  }
  eval(w,"ArenaMiniOyunlar.kapat();ArenaHub.goHome();true");
  until(w,"!ArenaYapboz.acik()&&!document.hidden&&window.ArenaHub",20000,"Native home unavailable after high-detail Yapboz close");
  checkpoint("Actual Android home responsive after high-detail Yapboz close");
  out.putString("stream","\nPASS actual Android WebView Gamepad API and two distinct virtual HID inputs, actual generic calibration, 12x20 Tetrix solo row clear and 2-pad independent movement/score/disconnect, changed-index any-button reconnect. Android hardware gamepads enumerated="+physical+" (virtual JS fixture, not physical dongle verification).\n");
  finish(Activity.RESULT_OK,out);
 }catch(Throwable e){out.putString("stream","\nFAIL Android local gamepad fixture: "+e.getClass().getSimpleName()+": "+e.getMessage()+"\n");finish(Activity.RESULT_CANCELED,out);}}
}
