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
  req(((String)reject).contains("TR_VOICE_UNAVAILABLE"),"Unexpected native failure, fixture engine should be ready");
  eval(w,"(()=>{window.__ttsGood=\'pending\';Capacitor.Plugins.ArenaSes.konus({metin:\'Türkiye, Ankara.\',ses:\'tr-fixture\',hiz:.85}).then(x=>window.__ttsGood=x?.tamam===true?\'ok\':\'BAD\',e=>window.__ttsGood=String(e?.message||e));return true})()");
  until(w,"window.__ttsGood!==\'pending\'",25000); req("ok".equals(eval(w,"window.__ttsGood")),"Actual native positive Turkish fixture engine call failed");
  eval(w,"(()=>{window.__ttsEnglish=\'pending\';Capacitor.Plugins.ArenaSes.konus({metin:\'Eng test.\',ses:\'en-fixture\',hiz:.85}).then(()=>window.__ttsEnglish=\'BAD\',e=>window.__ttsEnglish=String(e?.message||e));return true})()");
  until(w,"window.__ttsEnglish!==\'pending\'",25000);req(String.valueOf(eval(w,"window.__ttsEnglish")).contains("TR_VOICE_UNAVAILABLE"),"Actual native English named voice was not rejected");
  // Actual packaged app bridge must use real Android fixture engine and report success.
  eval(w,"(()=>{window.__bridgeGood='pending';ArenaTTS.speak('Türkçe soru.').then(x=>window.__bridgeGood=x?'ok':'BAD');return true})()");
  until(w,"window.__bridgeGood!=='pending'",25000);req("ok".equals(eval(w,"window.__bridgeGood")),"Actual packaged WebView Turkish bridge positive path failed");
  out.putString("stream","\nPASS native Turkish Voice guard (Turkish available, English and missing rejected), actual native valid Turkish synthetic engine accepted, actual native English and invalid named voices rejected, actual packaged WebView chose the native verified Turkish engine. Negative/no-engine UI separately proven in JS fixture. Native real Turkish audio on owner hardware NOT simulated.\n");finish(Activity.RESULT_OK,out);
 }catch(Throwable e){out.putString("stream","\nFAIL Turkish Voice fixture: "+e.getClass().getSimpleName()+": "+e.getMessage()+"\n");finish(Activity.RESULT_CANCELED,out);}}
}
