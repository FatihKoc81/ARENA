package com.fatihkoc.arena.fixture;
import android.app.Activity;
import android.app.Instrumentation;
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

public final class OfflineMediationInstrumentation extends Instrumentation {
 @Override public void onCreate(Bundle args){super.onCreate(args);start();}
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
   require(info.getLongVersionCode()==1455L&&"1.0.296-closed-test".equals(info.versionName),"wrong target version");
   Intent intent=new Intent(Intent.ACTION_MAIN);
   intent.setClassName(context.getPackageName(),context.getPackageName()+".MainActivity");
   intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
   Activity activity=startActivitySync(intent);
   Object bridge=activity.getClass().getMethod("getBridge").invoke(activity);
   WebView web=(WebView)bridge.getClass().getMethod("getWebView").invoke(bridge);
   require(waitReady(web),"Actual closed WebView did not expose its demo entry");
   String launch="(function(){window.__fixtureMediationResult=null;(async()=>{try{"+
    "const c=window.Capacitor,p=c.Plugins?.ArenaClosedDemoAds||c.registerPlugin?.('ArenaClosedDemoAds');"+
    "const s=await p.status(),v=await p.showSample({explicitSampleConsent:false});"+
    "let rewarded=null,transition=null,declined;const old=window.confirm,oldAlert=window.alert;try{window.alert=()=>{};window.confirm=()=>false;declined=await window.arenaVisibleSampleTest();window.cemberReklam('odul',x=>rewarded=x);window.cemberReklam('gecis',x=>transition=x);}finally{window.confirm=old;window.alert=oldAlert;}"+
    "const marker=window.ARENA_CLOSED_BUILD;window.__fixtureMediationResult={native:marker.build===1455&&marker.version==='1.0.296-closed-test',armed:s.sampleEnabled===true&&s.testOnly===true&&s.rewardGranted===false,denied:v.state==='demo_consent_needed'&&v.rewardGranted===false&&v.shown===false,declined:declined===false,rewarded:rewarded===false,transition:transition===true,noOwner:!window.ARENA_OWNER_BUILD&&!window.arenaMediationTest&&!c.isPluginAvailable('ArenaMediationTest')};"+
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
   out.putString("stream","\nPASS exact 1455 offline WebView/native binding: "+result+"; no network or ad shown\n");
   finish(Activity.RESULT_OK,out);
  }catch(Throwable e){
   out.putString("stream","\nFAIL offline fixture: "+e.getClass().getSimpleName()+": "+String.valueOf(e.getMessage())+"\n");
   finish(Activity.RESULT_CANCELED,out);
  }
 }
}
