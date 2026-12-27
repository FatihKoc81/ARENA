package com.fatihkoc.arena.fixture;
import android.app.Activity;
import android.app.Instrumentation;
import android.app.AlertDialog;
import android.os.Handler;
import android.os.Looper;
import java.lang.reflect.Method;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.function.BooleanSupplier;
import java.util.function.Consumer;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.os.Bundle;
import android.webkit.WebView;
import org.json.JSONObject;
import org.json.JSONTokener;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicReference;

public final class OfflinePlay1462Instrumentation extends Instrumentation {
 private boolean expectDisabled;
 @Override public void onCreate(Bundle args){super.onCreate(args);expectDisabled=args!=null&&"yes".equals(args.getString("expectDisabled"));start();}
 private static void require(boolean b,String m){if(!b)throw new AssertionError(m);}
 private Object eval(WebView web,String js)throws Exception{
  CountDownLatch latch=new CountDownLatch(1);AtomicReference<String> raw=new AtomicReference<>();
  runOnMainSync(()->web.evaluateJavascript(js,s->{raw.set(s);latch.countDown();}));
  require(latch.await(10,TimeUnit.SECONDS),"WebView response timeout");
  return new JSONTokener(raw.get()==null?"null":raw.get()).nextValue();
 }
 private boolean waitReady(WebView web)throws Exception{
  long deadline=System.nanoTime()+TimeUnit.SECONDS.toNanos(75);
  while(System.nanoTime()<deadline){
   Object v=eval(web,"Boolean(window.ARENA_CLOSED_BUILD && typeof window.arenaVisibleSampleTest==='function' && window.Capacitor)");
   if(Boolean.TRUE.equals(v))return true;
   Thread.sleep(750);
  }return false;
 }

 private void waitTrue(WebView w,String expression,long ms,String reason)throws Exception{
  long end=System.nanoTime()+TimeUnit.MILLISECONDS.toNanos(ms);
  while(System.nanoTime()<end){try{if(Boolean.TRUE.equals(eval(w,"Boolean("+expression+")")))return;}catch(Exception ignored){}Thread.sleep(250);}
  throw new AssertionError(reason);
 }
 private void act(WebView w,String js,String reason)throws Exception{require(Boolean.TRUE.equals(eval(w,"(()=>{"+js+";return true})()")),reason);}
 private void selectGame(WebView w,String name)throws Exception{
  waitTrue(w,"window.ArenaGamepadSettings?.active()&&document.querySelector('[data-ags="+name+"]')",12000,"Gamepad settings game missing "+name);
  act(w,"document.querySelector('[data-ags="+name+"]').click()","Gamepad game selection "+name);
 }
 private void controllerModes(WebView w,JSONObject result)throws Exception{
  act(w,"document.querySelector(\'[data-az-oyun=tetrisPro]\').click()","actual Tetrix entry");
  waitTrue(w,"document.querySelector(\'#ogEkran [data-og=oyna]\')",12000,"Tetrix solo entry missing");
  act(w,"document.querySelector(\'#ogEkran [data-og=oyna]\').click()","actual Tetrix solo start");
  waitTrue(w,"document.querySelector(\'#arenaIframeLayer iframe\')?.contentWindow?.__blok?.durum().sayfa===\'oyun\'",23000,"actual Tetrix solo iframe not playing");
  String grid="(()=>{const f=document.querySelector('#arenaIframeLayer iframe'),d=f.contentWindow.__blok.durum(),r=id=>f.contentDocument.getElementById(id).getBoundingClientRect();return {rows:d.alan.length,cols:d.alan[0].length,CW:d.CW,H:d.H,board:r('tahta').width,box:r('tahtaKutu').width,viewport:[f.contentWindow.innerWidth,f.contentWindow.innerHeight]}})()";
  try{waitTrue(w,"(()=>{const q="+grid+";return q.rows===22&&q.cols===12&&q.viewport[1]>q.viewport[0]&&q.board>40&&q.board>=q.box-1&&Math.abs(q.CW/q.H-1)<.15})()",18000,"Tetrix native full-width portrait layout did not settle");}catch(AssertionError e){throw new AssertionError(e.getMessage()+": "+eval(w,"JSON.stringify("+grid+")"));}
  act(w,"(()=>{const g=document.querySelector('#arenaIframeLayer iframe').contentWindow.__blok,a=Array.from({length:22},()=>Array(12).fill(0));a[21].fill('T',0,8);g.set({alan:a,parca:{t:'I',r:0,x:8,y:10}});g.eylem('sert',true)})()","Tetrix actual solo 12-wide row fixture");
  waitTrue(w,"document.querySelector('#arenaIframeLayer iframe').contentWindow.__blok.durum().satir===1",16000,"Tetrix actual native 12-wide row clear failed");
  act(w,"ArenaTankBattleCity.kapat()","Tetrix solo back");
  waitTrue(w,"!document.querySelector(\'#arenaIframeLayer\')",15000,"Tetrix solo back did not close");
  result.put("soloTetrix12x20FullWidth",true);
  require(Boolean.TRUE.equals(eval(w,"typeof navigator.getGamepads==='function'")),"actual Android WebView Gamepad API unavailable");
  // Disposable virtual input fixture; never claim physical USB hardware. No profile/account or network setup.
  act(w,"window.__playPads=[];window.__setPlayPads=(a,b)=>{window.__playPads=[a,b].map((v,i)=>v===null?null:{id:'Fixture identical HID',index:i,connected:true,mapping:'standard',axes:v.axes||[0,0,0,0],buttons:Array.from({length:17},(_,k)=>({pressed:(v.btn||[]).includes(k),value:(v.btn||[]).includes(k)?1:0}))})};Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>window.__playPads});document.querySelector('[data-az=settings]').click()","actual central settings click failed");
  waitTrue(w,"document.querySelector('#arenaGamepadSettings [data-ags=gamepad]')",12000,"actual settings unavailable");
  act(w,"document.querySelector('#arenaGamepadSettings [data-ags=gamepad]').click()","central Gamepad selection failed");
  require(Boolean.TRUE.equals(eval(w,"JSON.stringify([...document.querySelectorAll('#arenaGamepadSettings .ags-row strong')].map(x=>x.textContent))===JSON.stringify(['Tank Savaşı','Süper Pati','Tetrix','Yılan Oyunu'])")),"Gamepad settings catalog not exact four games");
  selectGame(w,"tetrisPro");
  act(w,"__setPlayPads({},null)","single HID fixture");
  waitTrue(w,"window.ArenaTetrixSnakeDuo?.state()?.pads?.[0].connected&&!ArenaTetrixSnakeDuo.state().pads[1].connected&&document.querySelector('.ts-action').disabled",16000,"single actual device must not be two players");
  act(w,"__setPlayPads({},{})","two HID fixture");
  waitTrue(w,"ArenaTetrixSnakeDuo.state().pads.every(p=>p.ready)",16000,"two separate neutral WebView inputs not ready");
  act(w,"document.querySelector('.ts-action').click()","Tetrix start");
  waitTrue(w,"ArenaTetrixSnakeDuo.state().phase==='playing'",15000,"Tetrix not playing");
  require(Boolean.TRUE.equals(eval(w,"ArenaTetrixSnakeDuo.state().data.every(d=>d.cols===12&&d.visibleRows===20&&d.board.length===22&&d.board.every(r=>r.length===12))&&document.querySelectorAll('.ts-tet-board').length===2")),"Tetrix native dual boards not both 12x20");
  result.put("dualTetrix12x20",true);
  // fresh() deliberately clears each input gate; observe neutral rearm before a fresh stick press.
  waitTrue(w,"!document.hidden&&ArenaTetrixSnakeDuo.state().phase==='playing'&&ArenaTetrixSnakeDuo.state().pads.every(p=>p.ready)",16000,"Tetrix post-start neutral gate did not rearm");
  Thread.sleep(350);
  waitTrue(w,"!document.hidden&&ArenaTetrixSnakeDuo.state().pads.every(p=>p.ready)",12000,"Tetrix orientation/neutral rearm not stable");
  act(w,"window.__tetBefore=ArenaTetrixSnakeDuo.state().data.map(x=>x.x);__setPlayPads({axes:[-1,0,0,0]},{axes:[1,0,0,0]})","Tetrix opposite axes");
  try{waitTrue(w,"ArenaTetrixSnakeDuo.state().data[0].x<__tetBefore[0]&&ArenaTetrixSnakeDuo.state().data[1].x>__tetBefore[1]",12000,"Tetrix movement not independent");}catch(AssertionError e){throw new AssertionError(e.getMessage()+": "+eval(w,"JSON.stringify({before:__tetBefore,now:ArenaTetrixSnakeDuo.state().data.map(x=>x.x),pads:ArenaTetrixSnakeDuo.state().pads,phase:ArenaTetrixSnakeDuo.state().phase})"));}
  act(w,"__setPlayPads({},null)","Tetrix disconnect");
  waitTrue(w,"ArenaTetrixSnakeDuo.state().phase==='paused'",10000,"Tetrix did not pause for disconnect");
  act(w,"__setPlayPads({},{});document.querySelector('.ts-bar [aria-label=Geri]').click()","Tetrix back");
  selectGame(w,"snake");
  waitTrue(w,"ArenaTetrixSnakeDuo.state().pads.every(p=>p.ready)",15000,"Snake neutral controllers not ready");
  act(w,"document.querySelector('.ts-action').click()","Snake start");
  waitTrue(w,"ArenaTetrixSnakeDuo.state().phase==='playing'",12000,"Snake not playing");
  waitTrue(w,"!document.hidden&&ArenaTetrixSnakeDuo.state().phase==='playing'&&ArenaTetrixSnakeDuo.state().pads.every(p=>p.ready)",16000,"Snake post-start neutral gate did not rearm");
  Thread.sleep(350);
  waitTrue(w,"!document.hidden&&ArenaTetrixSnakeDuo.state().pads.every(p=>p.ready)",12000,"Snake orientation/neutral rearm not stable");
  act(w,"__setPlayPads({axes:[0,-1,0,0]},{axes:[0,1,0,0]})","Snake opposite directions");
  waitTrue(w,"ArenaTetrixSnakeDuo.state().data.players[0].dir==='up'&&ArenaTetrixSnakeDuo.state().data.players[1].dir==='down'",12000,"Snake directions not independent");
  act(w,"__setPlayPads({},{});document.querySelector('.ts-bar [aria-label=Geri]').click()","Snake back");
  selectGame(w,"tankBattleCity");
  waitTrue(w,"document.querySelector('#arenaTankLayer iframe')?.src.includes('tank-savasi-closed-1457.html')&&document.querySelector('#arenaTankLayer iframe')?.contentDocument?.querySelector('#yanBasla')&&!document.querySelector('#arenaTankLayer iframe').contentDocument.querySelector('#yanBasla').disabled",30000,"closed Tank alias did not open directly into local Gamepad lobby");
  act(w,"document.querySelector('#arenaTankLayer iframe').contentDocument.querySelector('#yanBasla').click()","Tank start");
  waitTrue(w,"document.querySelector('#arenaTankLayer iframe')?.contentWindow?.__tankTest?.d().players.length===2",16000,"Tank actual two players missing");
  waitTrue(w,"document.querySelector('#arenaTankLayer iframe')?.contentWindow?.__tankTest?.d().local.every(d=>d.ready)",16000,"Tank neutral inputs not ready");
  // The real game intro runs on WebView simulation frames; wait for actual clock, not arbitrary delay.
  waitTrue(w,"document.querySelector('#arenaTankLayer iframe')?.contentDocument?.getElementById('hSure')?.textContent!=='00:00'&&!document.querySelector('#arenaTankLayer iframe').contentWindow.__tankTest.d().paused",32000,"Tank actual intro did not complete");
  act(w,"window.__tankBefore=document.querySelector('#arenaTankLayer iframe').contentWindow.__tankTest.d().players.map(x=>x.x);__setPlayPads({axes:[-1,0,0,0]},{axes:[1,0,0,0]})","Tank opposite axes");
  waitTrue(w,"(()=>{const d=document.querySelector('#arenaTankLayer iframe').contentWindow.__tankTest.d();return d.players[0].x<__tankBefore[0]&&d.players[1].x>__tankBefore[1]})()",16000,"Tank movement not independent");
  act(w,"__setPlayPads({},{});ArenaTankBattleCity.kapat()","Tank back");
  selectGame(w,"superPati");
  waitTrue(w,"document.querySelector('#arenaIframeLayer iframe')?.src.includes('super-pati-closed-1457.html')&&document.querySelector('#arenaIframeLayer iframe')?.contentDocument?.querySelector('.duo-start')&&!document.querySelector('#arenaIframeLayer iframe').contentDocument.querySelector('.duo-start').disabled",30000,"closed Pati alias did not open local Gamepad lobby");
  act(w,"document.querySelector('#arenaIframeLayer iframe').contentDocument.querySelector('.duo-start').click()","Pati start");
  waitTrue(w,"document.querySelector('#arenaIframeLayer iframe')?.contentWindow?.ArenaPatiDuo?.state()?.phase==='playing'&&document.querySelector('#arenaIframeLayer iframe')?.contentDocument?.querySelectorAll('.duo-frame').length===2",30000,"Pati real split engines missing");
  waitTrue(w,"[...document.querySelector('#arenaIframeLayer iframe').contentDocument.querySelectorAll('.duo-frame')].every(f=>f.contentWindow.SuperPati?.durum().durum==='oyun')",30000,"Pati actual gameplay intro missing");
  act(w,"window.__patiBefore=document.querySelector('#arenaIframeLayer iframe').contentWindow.ArenaPatiDuo.state().data.map(x=>x.x);__setPlayPads({axes:[1,0,0,0]},{})","Pati P1-only input");
  waitTrue(w,"(()=>{const a=document.querySelector('#arenaIframeLayer iframe').contentWindow.ArenaPatiDuo.state().data;return a[0].x>__patiBefore[0]+4&&Math.abs(a[1].x-__patiBefore[1])<4})()",16000,"Pati actual independent movement not observed");
  act(w,"__setPlayPads({},{});ArenaTankBattleCity.kapat()","Pati back");
  waitTrue(w,"!document.querySelector('#arenaIframeLayer,#arenaTankLayer')&&window.ArenaGamepadSettings?.active()",18000,"Pati did not close back to settings");
  act(w,"ArenaGamepadSettings.close();delete navigator.getGamepads;delete window.__playPads;delete window.__setPlayPads","fixture cleanup");
  result.put("actualNativeGamepadApi",true);result.put("fourClosedSettingsGameRoutes",true);result.put("distinctVirtualHids",true);result.put("independentFourGameMovement",true);
 }
 @Override public void onStart(){
  Bundle out=new Bundle();
  try{
   Context context=getTargetContext();
   require("com.fatihkoc.arena.mobile".equals(context.getPackageName()),"wrong target package");
   PackageInfo info=context.getPackageManager().getPackageInfo(context.getPackageName(),0);
   boolean exactVersion=info.getLongVersionCode()==1462L&&"1.0.303-closed-test".equals(info.versionName);
   require(expectDisabled?!exactVersion:exactVersion,"unexpected fixture target version");
   Intent intent=new Intent(Intent.ACTION_MAIN);
   intent.setClassName(context.getPackageName(),context.getPackageName()+".MainActivity");
   intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
   Activity activity=startActivitySync(intent);
   Object bridge=activity.getClass().getMethod("getBridge").invoke(activity);
   WebView web=(WebView)bridge.getClass().getMethod("getWebView").invoke(bridge);
   require(waitReady(web),"Actual closed WebView did not expose its demo entry");
   if(expectDisabled){
    String wrong="(function(){window.__wrongVersionResult=null;(async()=>{try{const c=window.Capacitor,p=c.Plugins?.ArenaClosedDemoAds||c.registerPlugin?.('ArenaClosedDemoAds');const s=await p.status(),v=await p.showSample({explicitSampleConsent:false});window.__wrongVersionResult={disabled:s.state==='demo_disabled'&&s.sampleEnabled===false&&v.state==='demo_disabled',reward:v.rewardGranted===false,shown:v.shown===false};}catch(e){window.__wrongVersionResult={error:true};}})();return true;})()";
    require(Boolean.TRUE.equals(eval(web,wrong)),"wrong-version check launch failed");
    JSONObject got=null;long until=System.nanoTime()+TimeUnit.SECONDS.toNanos(15);
    while(System.nanoTime()<until){Object v=eval(web,"window.__wrongVersionResult===null?null:JSON.stringify(window.__wrongVersionResult)");if(v instanceof String){got=new JSONObject((String)v);break;}Thread.sleep(300);}
    require(got!=null&&got.optBoolean("disabled")&&got.optBoolean("reward")&&got.optBoolean("shown"),"wrong version gate did not fail closed: "+got);
    out.putString("stream","\nPASS wrong-version demo remains disabled: "+info.getLongVersionCode()+"/"+info.versionName+"; no network or ad shown\n");
    finish(Activity.RESULT_OK,out);return;
   }
   String launch="(function(){window.__fixtureMediationResult=null;(async()=>{try{"+
    "const c=window.Capacitor,p=c.Plugins?.ArenaClosedDemoAds||c.registerPlugin?.('ArenaClosedDemoAds');"+
    "const s=await p.status(),v=await p.showSample({explicitSampleConsent:false});"+
    "let rewarded=null,transition=null,declined;const old=window.confirm,oldAlert=window.alert;try{window.alert=()=>{};window.confirm=()=>false;declined=await window.arenaVisibleSampleTest();window.cemberReklam('odul',x=>rewarded=x);window.cemberReklam('gecis',x=>transition=x);}finally{window.confirm=old;window.alert=oldAlert;}"+
    "const marker=window.ARENA_CLOSED_BUILD;window.__fixtureMediationResult={native:marker.build===1462&&marker.version==='1.0.303-closed-test',armed:s.sampleEnabled===true&&s.testOnly===true&&s.rewardGranted===false,denied:v.state==='demo_consent_needed'&&v.rewardGranted===false&&v.shown===false,declined:declined===false,rewarded:rewarded===false,transition:transition===true,noOwner:!window.ARENA_OWNER_BUILD&&!window.arenaMediationTest&&!c.isPluginAvailable('ArenaMediationTest')};"+
    "}catch(e){window.__fixtureMediationResult={error:true};}})();return true;})()";
   require(Boolean.TRUE.equals(eval(web,launch)),"fixture probe did not launch");
   JSONObject result=null;long deadline=System.nanoTime()+TimeUnit.SECONDS.toNanos(35);
   while(System.nanoTime()<deadline){
     Object v=eval(web,"window.__fixtureMediationResult===null?null:JSON.stringify(window.__fixtureMediationResult)");
     if(v instanceof String){result=new JSONObject((String)v);break;}
     Thread.sleep(500);
   }
   require(result!=null,"native diagnostic response timeout");
   for(String k:new String[]{"native","armed","denied","declined","rewarded","transition","noOwner"})require(result.optBoolean(k,false),"assertion failed: "+k);
   // User-approved entry redesign and removed routes in the real Play WebView, not a Test app.
   long entryDeadline=System.nanoTime()+TimeUnit.SECONDS.toNanos(30);
   boolean entryReady=false;
   do {
    entryReady=Boolean.TRUE.equals(eval(web,"Boolean(window.ArenaHub&&window.ArenaOyunGiris&&window.ArenaEntryArt&&document.querySelectorAll('[data-az-oyun]').length>5)"));
    if(entryReady)break;Thread.sleep(500);
   }while(System.nanoTime()<entryDeadline);
   require(entryReady,"new game entry modules not loaded");
   Object entryResult=eval(web,"(function(){const ids=['miniSudoku','satranc','bilardo','mangala','kartParti','snake','tetrisPro','okbulmaca','colorSort','matchTriple','checkers','hizliKarar','passaparola','rotasyon','islem','kuleZipla','renkYolu','blokbulmaca','blokKaydir','yapboz','matBulmaca','halkalar','solitaire','memory','ipUstasi']; if(!window.ARENA_PLAY||ArenaHub.defs.kuleZipla?.name!=='Helix Drop'||ArenaHub.defs.aslanBalon||ArenaHub.defs.gununYarismasi||ArenaHub.defs.colorHunt||ArenaHub.defs.genelKultur||ArenaHub.defs.colorMemory||ArenaHub.defs.game2048||ArenaHub.defs.wordScramble||ArenaHub.defs.ticTacToe||ArenaHub.defs.mathSprint||ArenaHub.oyunlar().length!==32||document.querySelectorAll('.az-iz-sayfa:first-child .az-oyunk')[7]?.dataset.azOyun!=='blokKaydir'||document.querySelectorAll('.az-iz-sayfa:first-child .az-oyunk')[19]?.dataset.azOyun!=='yuzbir'||ArenaTankBattleCity.varMi('aslanBalon'))return {bad:'removed route or wrong channel'};for(const id of ids){const element=[...document.querySelectorAll('[data-az-oyun]')].find(e=>e.dataset.azOyun===id);if(!element)return {bad:id+' card missing'};element.click();const root=document.querySelector('#ogEkran');if(!ArenaOyunGiris.acik()||!root.querySelector('.og-scene')||!root.innerText.includes('Hemen Oyna')||(id==='kuleZipla'&&root.querySelector('.og-title h2')?.textContent!=='Helix Drop'))return {bad:id+' entry missing'};ArenaOyunGiris.kapat()}return {ok:25}})()");
   require(entryResult instanceof JSONObject&&((JSONObject)entryResult).optInt("ok",0)==25,"actual Play entry audit failed: "+entryResult);
   result.put("sharedEntryRoutes",25);result.put("nineRemovedRoutes",true);result.put("catalogueGames",32);result.put("approvedFirstPageOrder",true);
   controllerModes(web,result);
   // Exercise the actual packaged gate against the real native MainActivity. No SDK request.
   Class<?> gate=context.getClassLoader().loadClass("com.fatihkoc.arena.mobile.ArenaForegroundGate");
   Method ready=gate.getMethod("foreground",Activity.class);
   Method wait=gate.getMethod("await",Activity.class,BooleanSupplier.class,BooleanSupplier.class,long.class,Consumer.class);
   AtomicReference<Boolean> now=new AtomicReference<>(false);
   long focusDeadline=System.nanoTime()+TimeUnit.SECONDS.toNanos(8);
   do{runOnMainSync(()->{try{now.set((Boolean)ready.invoke(null,activity));}catch(Exception e){throw new RuntimeException(e);}});if(Boolean.TRUE.equals(now.get()))break;Thread.sleep(100);}while(System.nanoTime()<focusDeadline);
   require(Boolean.TRUE.equals(now.get()),"initial native Activity not foreground");
   AtomicReference<AlertDialog> dialog=new AtomicReference<>();
   runOnMainSync(()->{AlertDialog d=new AlertDialog.Builder(activity).setMessage("Offline focus race fixture").setPositiveButton("OK",null).create();d.show();dialog.set(d);});
   long blurDeadline=System.nanoTime()+TimeUnit.SECONDS.toNanos(4);
   do{runOnMainSync(()->{try{now.set((Boolean)ready.invoke(null,activity));}catch(Exception e){throw new RuntimeException(e);}});if(Boolean.FALSE.equals(now.get()))break;Thread.sleep(100);}while(System.nanoTime()<blurDeadline);
   require(Boolean.FALSE.equals(now.get()),"real native dialog did not take focus");
   CountDownLatch restored=new CountDownLatch(1);AtomicReference<Boolean> restoredValue=new AtomicReference<>();AtomicBoolean dismissed=new AtomicBoolean(false);
   long start=System.nanoTime();
   wait.invoke(null,activity,(BooleanSupplier)()->true,(BooleanSupplier)()->true,3000L,(Consumer<Boolean>)ok->{restoredValue.set(ok&&dismissed.get());restored.countDown();});
   new Handler(Looper.getMainLooper()).postDelayed(()->{dismissed.set(true);dialog.get().dismiss();},350);
   require(restored.await(4,TimeUnit.SECONDS),"native dialog focus stabilization timeout");
   require(Boolean.TRUE.equals(restoredValue.get())&&System.nanoTime()-start>=TimeUnit.MILLISECONDS.toNanos(350),"did not defer until actual foreground regained");
   // An abandoned active call is not revived after window focus returns.
   AtomicBoolean active=new AtomicBoolean(true);AtomicBoolean staleCallback=new AtomicBoolean(false);
   runOnMainSync(()->{AlertDialog d=new AlertDialog.Builder(activity).setMessage("Offline cancellation fixture").create();d.show();dialog.set(d);});
   Thread.sleep(250);
   wait.invoke(null,activity,(BooleanSupplier)()->true,(BooleanSupplier)active::get,1200L,(Consumer<Boolean>)ok->staleCallback.set(true));
   new Handler(Looper.getMainLooper()).postDelayed(()->{active.set(false);dialog.get().dismiss();},100);
   Thread.sleep(1500);
   require(!staleCallback.get(),"cancelled focus gate continued");
   // Move real task to background; no ad/load callback may proceed there.
   runOnMainSync(()->activity.moveTaskToBack(true));Thread.sleep(600);
   runOnMainSync(()->{try{now.set((Boolean)ready.invoke(null,activity));}catch(Exception e){throw new RuntimeException(e);}});
   require(Boolean.FALSE.equals(now.get()),"actual background lifecycle remained foreground");
   CountDownLatch background=new CountDownLatch(1);AtomicReference<Boolean> bkg=new AtomicReference<>();
   wait.invoke(null,activity,(BooleanSupplier)()->true,(BooleanSupplier)()->true,1000L,(Consumer<Boolean>)ok->{bkg.set(ok);background.countDown();});
   require(background.await(3,TimeUnit.SECONDS)&&Boolean.FALSE.equals(bkg.get()),"background gate did not expire closed");
   result.put("realDialogRecovered",true);result.put("cancelledNoCallback",true);result.put("realBackgroundDenied",true);
   out.putString("stream","\nPASS exact 1462 offline WebView/native binding: "+result+"; no network or ad shown\n");
   finish(Activity.RESULT_OK,out);
  }catch(Throwable e){
   out.putString("stream","\nFAIL offline fixture: "+e.getClass().getSimpleName()+": "+String.valueOf(e.getMessage())+"\n");
   finish(Activity.RESULT_CANCELED,out);
  }
 }
}
