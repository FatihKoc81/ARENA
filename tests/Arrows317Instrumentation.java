package com.fatihkoc.arena.fixture;
import android.app.Activity;
import android.app.Instrumentation;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.os.Bundle;
import android.graphics.Bitmap;
import android.webkit.WebView;
import org.json.JSONObject;
import org.json.JSONArray;
import org.json.JSONTokener;
import java.io.InputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicReference;
public final class Arrows317Instrumentation extends Instrumentation {
 @Override public void onCreate(Bundle args){super.onCreate(args);start();}
 static void req(boolean condition,String message){if(!condition)throw new AssertionError(message);}
 Object eval(WebView web,String js)throws Exception{
   CountDownLatch l=new CountDownLatch(1);AtomicReference<String> r=new AtomicReference<>();
   runOnMainSync(()->web.evaluateJavascript(js,v->{r.set(v);l.countDown();}));
   req(l.await(25,TimeUnit.SECONDS),"WebView eval timeout");return new JSONTokener(r.get()==null?"null":r.get()).nextValue();
 }
 void until(WebView w,String e,long ms)throws Exception{long deadline=System.currentTimeMillis()+ms;while(System.currentTimeMillis()<deadline){if(Boolean.TRUE.equals(eval(w,"Boolean("+e+")")))return;Thread.sleep(150);}throw new AssertionError("Timeout: "+e);}
 void checkpoint(String s){Bundle b=new Bundle();b.putString("stream","\nCHECKPOINT "+s+"\n");sendStatus(1,b);}
 @Override public void onStart(){Bundle out=new Bundle();try{
  Context c=getTargetContext();PackageInfo info=c.getPackageManager().getPackageInfo(c.getPackageName(),0);
  req("com.fatihkoc.arena.mobile.test".equals(c.getPackageName())&&info.getLongVersionCode()==1478L&&"1.0.317".equals(info.versionName),"wrong exact Test317");
  Intent intent=new Intent(Intent.ACTION_MAIN);intent.setClassName(c.getPackageName(),"com.fatihkoc.arena.mobile.MainActivity");intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
  Activity a=startActivitySync(intent);Object bridge=a.getClass().getMethod("getBridge").invoke(a);WebView w=(WebView)bridge.getClass().getMethod("getWebView").invoke(bridge);
  until(w,"document.readyState==='complete'&&window.ArenaHub&&window.ArenaOyunGiris&&window.ArenaBulmacaEk&&document.querySelector('.az-izgara')",90000);
  String script;try(InputStream is=getContext().getAssets().open("ok317-fixture.js");ByteArrayOutputStream bytes=new ByteArrayOutputStream()){byte[] buf=new byte[8192];int n;while((n=is.read(buf))!=-1)bytes.write(buf,0,n);script=new String(bytes.toByteArray(),StandardCharsets.UTF_8);}
  eval(w,script);until(w,"window.__ok317?.ready||window.__ok317?.done",40000);
  req(Boolean.TRUE.equals(eval(w,"window.__ok317.ready")),String.valueOf(eval(w,"JSON.stringify(window.__ok317)")));
  Number width=(Number)eval(w,"innerWidth"),height=(Number)eval(w,"innerHeight");
  req(width.intValue()==360||width.intValue()==432,"Unexpected native viewport "+width+"x"+height);
  Thread.sleep(500);
  Bitmap bmp=getUiAutomation().takeScreenshot();req(bmp!=null,"Native screenshot unavailable");
  File file=new File(c.getCacheDir(),"arrows317-"+width.intValue()+".png");
  try(FileOutputStream os=new FileOutputStream(file)){req(bmp.compress(Bitmap.CompressFormat.PNG,100,os),"Native screenshot write failed");}bmp.recycle();
  checkpoint("Actual native level25 screenshot "+width+"x"+height+" "+file.getName());
  eval(w,"__ok317Run();true");
  until(w,"window.__ok317?.done",60000);
  JSONObject result=new JSONObject((String)eval(w,"JSON.stringify(window.__ok317)"));
  req(result.isNull("error"),"Actual native arrows fixture failed: "+result);
  JSONArray passed=result.getJSONArray("passed");req(passed.length()==4,"Missing native checks: "+result);
  for(int i=0;i<passed.length();i++)checkpoint("Actual Android "+passed.getString(i));
  out.putString("stream","\nPASS Test317 actual original Arrows native dense geometry, exact legacy save, interactions, next and early solve.\n");finish(Activity.RESULT_OK,out);
 }catch(Throwable e){out.putString("stream","\nFAIL Test317 Arrows fixture: "+e.getClass().getSimpleName()+": "+e.getMessage()+"\n");finish(Activity.RESULT_CANCELED,out);}}
}
