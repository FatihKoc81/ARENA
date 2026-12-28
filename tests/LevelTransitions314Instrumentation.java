package com.fatihkoc.arena.fixture;
import android.app.Activity;
import android.app.Instrumentation;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.os.Bundle;
import android.speech.tts.Voice;
import java.util.Locale;
import java.io.InputStream;
import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;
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
public final class LevelTransitions314Instrumentation extends Instrumentation {
 private Bundle args;
 @Override public void onCreate(Bundle args){this.args=args;super.onCreate(args);start();}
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
  req("com.fatihkoc.arena.mobile.test".equals(c.getPackageName())&&info.getLongVersionCode()==1475L&&"1.0.314".equals(info.versionName),"wrong Test package/version");
  Intent intent=new Intent(Intent.ACTION_MAIN);intent.setClassName(c.getPackageName(),"com.fatihkoc.arena.mobile.MainActivity");intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
  Activity a=startActivitySync(intent);Object bridge=a.getClass().getMethod("getBridge").invoke(a);WebView w=(WebView)bridge.getClass().getMethod("getWebView").invoke(bridge);
  until(w,"document.readyState==='complete'&&window.ArenaHub&&window.ArenaOyunGiris&&window.ArenaOyunlar3&&window.ArenaMatBulmaca&&document.querySelector('.az-izgara')",90000,"Actual Test314 WebView did not load active game catalog");
  String script;try(InputStream is=getContext().getAssets().open("level314-fixture.js");ByteArrayOutputStream bytes=new ByteArrayOutputStream()){byte[] buf=new byte[8192];int n;while((n=is.read(buf))!=-1)bytes.write(buf,0,n);script=new String(bytes.toByteArray(),StandardCharsets.UTF_8);}
  String mode=args==null?null:args.getString("mode");req(mode!=null&&mode.matches("raf|slide|sudoku|math"),"Missing fixture mode");
  checkpoint("Native fixture ready for "+mode);
  req(Boolean.TRUE.equals(eval(w,"window.__level314Mode="+JSONObject.quote(mode)+";true")),"Fixture mode setup failed");
  eval(w,script);
  try{until(w,"window.__level314?.done===true",120000,"Actual active completion path did not finish");}catch(Throwable e){throw new AssertionError(e.getMessage()+"; state="+eval(w,"JSON.stringify(window.__level314)"));}
  JSONObject result=json(w,"window.__level314");
  req(result.isNull("error"),"Native completion fixture failed: "+result);
  JSONArray passed=result.getJSONArray("passed");req(passed.length()==1,"Native completion fixture count: "+result);
  for(int i=0;i<passed.length();i++)checkpoint("Actual Android "+passed.getString(i));
  out.putString("stream","\nPASS Test314 active completion path and larger controls, continuation/save.\n"); finish(Activity.RESULT_OK,out);
 }catch(Throwable e){out.putString("stream","\nFAIL Android level transition fixture: "+e.getClass().getSimpleName()+": "+e.getMessage()+"\n");finish(Activity.RESULT_CANCELED,out);}}
}
