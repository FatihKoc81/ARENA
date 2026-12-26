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

public final class OfflinePlay1460Instrumentation extends Instrumentation {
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
 @Override public void onStart(){
  Bundle out=new Bundle();
  try{
   Context context=getTargetContext();
   require("com.fatihkoc.arena.mobile".equals(context.getPackageName()),"wrong target package");
   PackageInfo info=context.getPackageManager().getPackageInfo(context.getPackageName(),0);
   boolean exactVersion=info.getLongVersionCode()==1460L&&"1.0.301-closed-test".equals(info.versionName);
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
    "const marker=window.ARENA_CLOSED_BUILD;window.__fixtureMediationResult={native:marker.build===1460&&marker.version==='1.0.301-closed-test',armed:s.sampleEnabled===true&&s.testOnly===true&&s.rewardGranted===false,denied:v.state==='demo_consent_needed'&&v.rewardGranted===false&&v.shown===false,declined:declined===false,rewarded:rewarded===false,transition:transition===true,noOwner:!window.ARENA_OWNER_BUILD&&!window.arenaMediationTest&&!c.isPluginAvailable('ArenaMediationTest')};"+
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
   out.putString("stream","\nPASS exact 1460 offline WebView/native binding: "+result+"; no network or ad shown\n");
   finish(Activity.RESULT_OK,out);
  }catch(Throwable e){
   out.putString("stream","\nFAIL offline fixture: "+e.getClass().getSimpleName()+": "+String.valueOf(e.getMessage())+"\n");
   finish(Activity.RESULT_CANCELED,out);
  }
 }
}
