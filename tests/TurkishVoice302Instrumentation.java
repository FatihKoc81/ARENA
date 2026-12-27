package com.fatihkoc.arena.fixture;
import android.app.Activity;
import android.app.Instrumentation;
import android.content.Context;
import android.content.Intent;
import android.os.Bundle;
import android.speech.tts.TextToSpeech;
import android.speech.tts.Voice;
import android.webkit.WebView;
import org.json.JSONTokener;
import java.lang.reflect.Method;
import java.util.Collections;
import java.util.Locale;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicReference;
public final class TurkishVoice302Instrumentation extends Instrumentation {
 @Override public void onCreate(Bundle args){super.onCreate(args);start();}
 static void req(boolean condition,String message){if(!condition)throw new AssertionError(message);}
 Object eval(WebView web,String js)throws Exception{
   CountDownLatch l=new CountDownLatch(1);AtomicReference<String> r=new AtomicReference<>();
   runOnMainSync(()->web.evaluateJavascript(js,v->{r.set(v);l.countDown();}));
   req(l.await(12,TimeUnit.SECONDS),"WebView eval timeout");return new JSONTokener(r.get()==null?"null":r.get()).nextValue();
 }
 void until(WebView w,String e,long ms)throws Exception{long deadline=System.currentTimeMillis()+ms;while(System.currentTimeMillis()<deadline){if(Boolean.TRUE.equals(eval(w,"Boolean("+e+")")))return;Thread.sleep(200);}throw new AssertionError("Timeout: "+e);}
 @Override public void onStart(){Bundle out=new Bundle();try{
  Context c=getTargetContext();
  Class<?> nativeClass=c.getClassLoader().loadClass("com.fatihkoc.arena.mobile.ArenaSesPlugin");
  Method usable=nativeClass.getMethod("turkceUygun",Voice.class);
  Voice good=new Voice("fixture-turkish",new Locale("tr","TR"),400,200,false,Collections.emptySet());
  Voice en=new Voice("fixture-english",Locale.US,400,200,false,Collections.emptySet());
  Voice missing=new Voice("fixture-uninstalled",new Locale("tr","TR"),400,200,false,Collections.singleton(TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED));
  req(Boolean.TRUE.equals(usable.invoke(null,good)),"Native Turkish Voice was rejected");
  req(Boolean.FALSE.equals(usable.invoke(null,en)),"Native English Voice was accepted");
  req(Boolean.FALSE.equals(usable.invoke(null,missing)),"Native missing voice was accepted");
  req(Boolean.FALSE.equals(usable.invoke(null,(Object)null)),"Native null voice was accepted");
  Intent intent=new Intent(Intent.ACTION_MAIN);intent.setClassName(c.getPackageName(),"com.fatihkoc.arena.mobile.MainActivity");intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
  Activity a=startActivitySync(intent);Object bridge=a.getClass().getMethod("getBridge").invoke(a);WebView w=(WebView)bridge.getClass().getMethod("getWebView").invoke(bridge);
  until(w,"window.ArenaTTS&&window.ArenaSesli&&window.Capacitor&&window.Capacitor.Plugins.ArenaSes",90000);
  // First call real native plugin with an impossible explicit voice. Turkish guard must reject, not silently fall back.
  eval(w,"(()=>{window.__ttsGuard='pending';Capacitor.Plugins.ArenaSes.konus({metin:'Türkçe sınama.',ses:'not-a-real-voice-302',hiz:.85}).then(()=>window.__ttsGuard='BAD',e=>window.__ttsGuard=String(e?.message||e));return true})()");
  until(w,"window.__ttsGuard!=='pending'",25000);
  Object reject=eval(w,"window.__ttsGuard");req(reject instanceof String&&!reject.equals("BAD"),"Native missing named voice fell back");
  // If engine is available, strict error must be exact. On old emulator engine may be unavailable entirely.
  req(((String)reject).contains("TR_VOICE_UNAVAILABLE")||((String)reject).contains("Ses motoru"),"Unexpected native failure");
  // Actual packaged WebView recording, mocked only native transport: no web/default engine call after native failure.
  eval(w,"(()=>{window.__fallbackCalls=0;window.__ttsDone='pending';const p=Capacitor.Plugins.ArenaSes;Object.defineProperty(p,'konus',{configurable:true,value:async()=>{throw Error('TR_VOICE_UNAVAILABLE')}});Object.defineProperty(p,'sesler',{configurable:true,value:async()=>({sesler:[]})});if(window.speechSynthesis)window.speechSynthesis.speak=()=>{__fallbackCalls++};ArenaTTS.speak('Türkçe soru.').then(x=>window.__ttsDone=x?'BAD':'blocked');return true})()");
  until(w,"window.__ttsDone!=='pending'",20000);
  req(Boolean.TRUE.equals(eval(w,"window.__ttsDone==='blocked'&&window.__fallbackCalls===0&&!!document.querySelector('#arena-turkce-ses-yardim')")),"Actual WebView did not suppress English fallback or guide user");
  out.putString("stream","\nPASS native Turkish Voice guard (Turkish available, English and missing rejected), actual native invalid named voice rejection, actual packaged WebView unavailable path suppresses generic TTS and shows Turkish installation guide. Native real Turkish audio on owner hardware NOT simulated.\n");finish(Activity.RESULT_OK,out);
 }catch(Throwable e){out.putString("stream","\nFAIL Turkish Voice fixture: "+e.getClass().getSimpleName()+": "+e.getMessage()+"\n");finish(Activity.RESULT_CANCELED,out);}}
}
