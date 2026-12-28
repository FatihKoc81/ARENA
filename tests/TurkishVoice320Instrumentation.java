package com.fatihkoc.arena.fixture;
import android.app.Activity;
import android.app.Instrumentation;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.PackageInfo;
import android.os.Bundle;
import android.speech.tts.TextToSpeech;
import android.speech.tts.Voice;
import android.webkit.WebView;
import org.json.JSONTokener;
import java.lang.reflect.Method;
import java.lang.reflect.Field;
import java.util.Collections;
import java.util.Locale;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicReference;
public final class TurkishVoice320Instrumentation extends Instrumentation {
 @Override public void onCreate(Bundle args){super.onCreate(args);start();}
 static void req(boolean condition,String message){if(!condition)throw new AssertionError(message);}
 Object eval(WebView web,String js)throws Exception{
   CountDownLatch l=new CountDownLatch(1);AtomicReference<String> r=new AtomicReference<>();
   runOnMainSync(()->web.evaluateJavascript(js,v->{r.set(v);l.countDown();}));
   req(l.await(15,TimeUnit.SECONDS),"WebView eval timeout");return new JSONTokener(r.get()==null?"null":r.get()).nextValue();
 }
 void until(WebView w,String e,long ms)throws Exception{long deadline=System.currentTimeMillis()+ms;while(System.currentTimeMillis()<deadline){if(Boolean.TRUE.equals(eval(w,"Boolean("+e+")")))return;Thread.sleep(200);}throw new AssertionError("Timeout: "+e);}
 void checkpoint(String s){Bundle b=new Bundle();b.putString("stream","\nCHECKPOINT "+s+"\n");sendStatus(1,b);}
 @Override public void onStart(){Bundle out=new Bundle();try{
  Context c=getTargetContext();PackageInfo info=c.getPackageManager().getPackageInfo(c.getPackageName(),0);
  req("com.fatihkoc.arena.mobile.test".equals(c.getPackageName())&&info.getLongVersionCode()==1481L&&"1.0.320".equals(info.versionName),"wrong exact Test320");
  Class<?> nativeClass=c.getClassLoader().loadClass("com.fatihkoc.arena.mobile.ArenaSesPlugin");
  Method usable=nativeClass.getMethod("turkceUygun",Voice.class);
  Voice good=new Voice("fixture-turkish",new Locale("tr","TR"),400,200,false,Collections.emptySet());
  Voice en=new Voice("fixture-english",Locale.US,400,200,false,Collections.emptySet());
  Voice missing=new Voice("fixture-uninstalled",new Locale("tr","TR"),400,200,false,Collections.singleton(TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED));
  req(Boolean.TRUE.equals(usable.invoke(null,good)),"Native Turkish Voice was rejected");
  req(Boolean.FALSE.equals(usable.invoke(null,en)),"Native English Voice was accepted");
  req(Boolean.FALSE.equals(usable.invoke(null,missing)),"Native missing voice was accepted");
  req(Boolean.FALSE.equals(usable.invoke(null,(Object)null)),"Native null voice was accepted");
  Method market=nativeClass.getMethod("magazaIntent",boolean.class);
  Intent mi=(Intent)market.invoke(null,true),hi=(Intent)market.invoke(null,false);
  req(Intent.ACTION_VIEW.equals(mi.getAction())&&"market://details?id=com.google.android.tts".equals(mi.getDataString())&&"com.android.vending".equals(mi.getPackage()),"Incorrect official market intent");
  req(Intent.ACTION_VIEW.equals(hi.getAction())&&"https://play.google.com/store/apps/details?id=com.google.android.tts".equals(hi.getDataString())&&hi.getPackage()==null,"Incorrect official HTTPS fallback");
  Intent service=new Intent("android.intent.action.TTS_SERVICE").setPackage("com.google.android.tts");
  boolean googleVisible=!c.getPackageManager().queryIntentServices(service,0).isEmpty();
  req(Boolean.valueOf(googleVisible).equals(nativeClass.getMethod("googleMotorVar",Context.class).invoke(null,c)),"Google installed engine visibility mismatch");
  Intent intent=new Intent(Intent.ACTION_MAIN);intent.setClassName(c.getPackageName(),"com.fatihkoc.arena.mobile.MainActivity");intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
  Activity a=startActivitySync(intent);Object bridge=a.getClass().getMethod("getBridge").invoke(a);WebView w=(WebView)bridge.getClass().getMethod("getWebView").invoke(bridge);
  until(w,"window.ArenaTTS&&window.ArenaSesli&&window.Capacitor&&window.Capacitor.Plugins.ArenaSes",90000);
  Object handle=bridge.getClass().getMethod("getPlugin",String.class).invoke(bridge,"ArenaSes");
  Object instance=handle.getClass().getMethod("getInstance").invoke(handle);
  Field engine=nativeClass.getDeclaredField("secilenMotor");engine.setAccessible(true);
  req(googleVisible?"com.google.android.tts".equals(engine.get(instance)):engine.get(instance)==null,"Actual native initialized engine preference mismatch");
  checkpoint("Google TTS service-visible="+googleVisible+"; actual app-specific requested engine="+engine.get(instance)+"; system default unchanged");
  eval(w,"(()=>{window.__ttsGuard='pending';Capacitor.Plugins.ArenaSes.konus({metin:'Türkçe sınama.',ses:'not-a-real-voice-316',hiz:.85}).then(()=>window.__ttsGuard='BAD',e=>window.__ttsGuard=String(e?.message||e));return true})()");
  until(w,"window.__ttsGuard!=='pending'",25000);
  Object reject=eval(w,"window.__ttsGuard");req(reject instanceof String&&!reject.equals("BAD"),"Native missing named voice fell back");
  req(((String)reject).contains("TR_VOICE_UNAVAILABLE")||((String)reject).contains("Ses motoru"),"Unexpected native failure");
  IntentFilter mf=new IntentFilter(Intent.ACTION_VIEW);mf.addDataScheme("market");
  IntentFilter hf=new IntentFilter(Intent.ACTION_VIEW);hf.addDataScheme("https");
  ActivityMonitor mm=addMonitor(mf,new ActivityResult(Activity.RESULT_CANCELED,null),true);
  ActivityMonitor hm=addMonitor(hf,new ActivityResult(Activity.RESULT_CANCELED,null),true);
  // Actual packaged WebView unavailable-state fixture: only the voice outcomes
  // are simulated; the actual native paketiAc() still receives the real UI click.
  eval(w,"(()=>{window.__fallbackCalls=0;window.__ttsDone='pending';window.__openCount=0;window.__refreshCount=0;window.__installed=false;const orig=Capacitor.Plugins.ArenaSes;const p={konus:async()=>{if(!__installed)throw Error('TR_VOICE_UNAVAILABLE');return {tamam:true}},sesler:async()=>({sesler:__installed?[{ad:'tr-fixture',kurulu:true}]:[]}),dur:async()=>{},yenile:async()=>{__refreshCount++;return {sesler:__installed?[{ad:'tr-fixture',kurulu:true}]:[]}},paketiAc:async()=>{__openCount++;return orig.paketiAc()}};Object.defineProperty(Capacitor.Plugins,'ArenaSes',{configurable:true,value:p});if(window.speechSynthesis)window.speechSynthesis.speak=()=>{__fallbackCalls++};ArenaTTS.speak('Türkçe soru.').then(x=>window.__ttsDone=x?'BAD':'blocked');return true})()");
  until(w,"window.__ttsDone!=='pending'",20000);
  req(Boolean.TRUE.equals(eval(w,"window.__ttsDone==='blocked'&&window.__fallbackCalls===0&&!!document.querySelector('#arena-turkce-ses-yardim')&&document.querySelector('#arena-turkce-ses-yardim').textContent.includes('Türkçe (Türkiye)')&&__openCount===0")),"Actual warning/no-default path missing");
  req(Boolean.TRUE.equals(eval(w,"(()=>{const b=[...document.querySelectorAll('#arena-turkce-ses-yardim button')].find(x=>x.textContent.includes('Türkçe ses paketini yükle'));const r=b.getBoundingClientRect();return r.height>=44&&r.width>=180&&r.top>=0&&r.bottom<=innerHeight})()")),"Install button inaccessible");
  eval(w,"[...document.querySelectorAll('#arena-turkce-ses-yardim button')].find(x=>x.textContent.includes('Türkçe ses paketini yükle')).click();true");
  until(w,"__openCount===1",12000);
  for(int i=0;i<30&&mm.getHits()+hm.getHits()==0;i++)Thread.sleep(200);
  req(mm.getHits()+hm.getHits()>0,"Native external store intent did not reach instrumentation monitor");
  checkpoint("Actual warning install button invoked native ACTION_VIEW; intercepted market="+mm.getHits()+", HTTPS fallback="+hm.getHits()+" (no store install/network)");
  removeMonitor(mm);removeMonitor(hm);
  eval(w,"window.__installed=true;window.dispatchEvent(new Event('focus'));true");
  until(w,"__refreshCount>=1",15000);
  eval(w,"[...document.querySelectorAll('#arena-turkce-ses-yardim button')].find(x=>x.textContent==='Tekrar dene').click();true");
  until(w,"__refreshCount>=2&&!document.querySelector('#arena-turkce-ses-yardim')",20000);
  req(Boolean.TRUE.equals(eval(w,"__fallbackCalls===0")),"English fallback after resume");
  checkpoint("Actual return or resume refresh and retry dismiss warning only after Turkish success; no generic fallback");
  out.putString("stream","\nPASS Test320 native Turkish guard, Google engine preference, official store intent, warning/return/retry. No actual store installation or owner device voice simulated.\n");finish(Activity.RESULT_OK,out);
 }catch(Throwable e){out.putString("stream","\nFAIL Test320 Turkish Voice fixture: "+e.getClass().getSimpleName()+": "+e.getMessage()+"\n");finish(Activity.RESULT_CANCELED,out);}}
}
