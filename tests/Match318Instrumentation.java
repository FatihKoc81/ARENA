package com.fatihkoc.arena.fixture;
import android.app.Activity;
import android.app.Instrumentation;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.os.Bundle;
import android.webkit.WebView;
import org.json.JSONObject;
import org.json.JSONArray;
import org.json.JSONTokener;
import java.io.InputStream;
import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicReference;
public final class Match318Instrumentation extends Instrumentation {
 @Override public void onCreate(Bundle args){super.onCreate(args);start();}
 static void req(boolean condition,String message){if(!condition)throw new AssertionError(message);}
 Object eval(WebView web,String js)throws Exception{
   CountDownLatch l=new CountDownLatch(1);AtomicReference<String> r=new AtomicReference<>();
   runOnMainSync(()->web.evaluateJavascript(js,v->{r.set(v);l.countDown();}));
   req(l.await(20,TimeUnit.SECONDS),"WebView eval timeout");return new JSONTokener(r.get()==null?"null":r.get()).nextValue();
 }
 void until(WebView w,String e,long ms)throws Exception{long deadline=System.currentTimeMillis()+ms;while(System.currentTimeMillis()<deadline){if(Boolean.TRUE.equals(eval(w,"Boolean("+e+")")))return;Thread.sleep(150);}throw new AssertionError("Timeout: "+e);}
 void checkpoint(String s){Bundle b=new Bundle();b.putString("stream","\nCHECKPOINT "+s+"\n");sendStatus(1,b);}
 @Override public void onStart(){Bundle out=new Bundle();try{
  Context c=getTargetContext();PackageInfo info=c.getPackageManager().getPackageInfo(c.getPackageName(),0);
  req("com.fatihkoc.arena.mobile.test".equals(c.getPackageName())&&info.getLongVersionCode()==1479L&&"1.0.318".equals(info.versionName),"wrong Test318");
  Intent intent=new Intent(Intent.ACTION_MAIN);intent.setClassName(c.getPackageName(),"com.fatihkoc.arena.mobile.MainActivity");intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
  Activity a=startActivitySync(intent);Object bridge=a.getClass().getMethod("getBridge").invoke(a);WebView w=(WebView)bridge.getClass().getMethod("getWebView").invoke(bridge);
  until(w,"document.readyState==='complete'&&window.ArenaHub&&window.ArenaOyunGiris&&window.ArenaOda&&window.ArenaOyunlar2&&document.querySelector('.az-izgara')",90000);
  String script;try(InputStream is=getContext().getAssets().open("match10-native-fixture.js");ByteArrayOutputStream bytes=new ByteArrayOutputStream()){byte[] buf=new byte[8192];int n;while((n=is.read(buf))!=-1)bytes.write(buf,0,n);script=new String(bytes.toByteArray(),StandardCharsets.UTF_8);}
  eval(w,script);eval(w,"__match10NativeRun();true");until(w,"window.__match10Native?.done",60000);
  JSONObject result=new JSONObject((String)eval(w,"JSON.stringify(window.__match10Native)"));req(result.isNull("error"),"Actual native match fixture failed: "+result);
  JSONArray passed=result.getJSONArray("passed");req(passed.length()==3,"Missing match checks: "+result);for(int i=0;i<passed.length();i++)checkpoint("Actual Android "+passed.getString(i));
  out.putString("stream","\nPASS Test318 native ten-second real bot, queued back cancellation, genuine distinct mocked human wins before deadline.\n");finish(Activity.RESULT_OK,out);
 }catch(Throwable e){out.putString("stream","\nFAIL Test318 Match fixture: "+e.getClass().getSimpleName()+": "+e.getMessage()+"\n");finish(Activity.RESULT_CANCELED,out);}}
}
