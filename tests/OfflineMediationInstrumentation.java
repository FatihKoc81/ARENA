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
   Object v=eval(web,"Boolean(window.ARENA_OWNER_BUILD && typeof window.arenaMediationTest==='function' && window.Capacitor)");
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
   require(info.getLongVersionCode()==1454L&&"1.0.295-mediation-test".equals(info.versionName),"wrong target version");
   Intent intent=new Intent(Intent.ACTION_MAIN);
   intent.setClassName(context.getPackageName(),context.getPackageName()+".MainActivity");
   intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
   Activity activity=startActivitySync(intent);
   Object bridge=activity.getClass().getMethod("getBridge").invoke(activity);
   WebView web=(WebView)bridge.getClass().getMethod("getWebView").invoke(bridge);
   require(waitReady(web),"Actual owner WebView did not expose its mediation test entry");
   String launch="(function(){window.__fixtureMediationResult=null;(async()=>{try{"+
    "const c=window.Capacitor,p=c.Plugins?.ArenaMediationTest||c.registerPlugin?.('ArenaMediationTest');"+
    "const s=await p.status();"+
    "const a=await p.probeLoad({kind:'rewarded',explicitTestConsent:false});"+
    "const b=await p.probeLoad({kind:'interstitial',explicitTestConsent:false});"+
    "const u=await p.prepareConsent({explicitTestConsent:false});"+
    "const sample=await p.bootstrapSample({explicitSampleConsent:false});"+
    "const visible=await p.showVisibleSample({explicitVisibleSampleConsent:false});"+
    "let rewarded=null,transition=null;window.cemberReklam('odul',x=>rewarded=x);window.cemberReklam('gecis',x=>transition=x);"+
    "let declined,visibleDeclined;const old=window.confirm;try{window.confirm=()=>false;declined=await window.arenaMediationTest();visibleDeclined=await window.arenaVisibleSampleTest();}finally{window.confirm=old;}"+
    "const marker=window.ARENA_OWNER_BUILD;window.__fixtureMediationResult={native:marker.build===1454&&marker.version==='1.0.295-mediation-test',armed:s.networkArmed===true&&s.adapterPresent===true&&s.testOnly===true&&s.rewardGranted===false,deniedReward:a.state==='consent_needed'&&a.rewardGranted===false,deniedTransition:b.state==='consent_needed'&&b.rewardGranted===false,consentDenied:u.state==='admob_test_device_required'&&u.rewardGranted===false,sampleDenied:sample.state==='sample_consent_needed'&&sample.rewardGranted===false,visibleDenied:visible.state==='sample_consent_needed'&&visible.rewardGranted===false,visibleDecline:visibleDeclined===false,rewarded:rewarded===false,transition:transition===true,uiDecline:declined===false};"+
    "}catch(e){window.__fixtureMediationResult={error:true};}})();return true;})()";
   require(Boolean.TRUE.equals(eval(web,launch)),"fixture probe did not launch");
   JSONObject result=null;long deadline=System.nanoTime()+TimeUnit.SECONDS.toNanos(35);
   while(System.nanoTime()<deadline){
     Object v=eval(web,"window.__fixtureMediationResult===null?null:JSON.stringify(window.__fixtureMediationResult)");
     if(v instanceof String){result=new JSONObject((String)v);break;}
     Thread.sleep(500);
   }
   require(result!=null,"native diagnostic response timeout");
   for(String k:new String[]{"native","armed","deniedReward","deniedTransition","consentDenied","sampleDenied","visibleDenied","visibleDecline","rewarded","transition","uiDecline"})require(result.optBoolean(k,false),"assertion failed: "+k);
   // Observe SDK's local automatic emulator test-device status and consent state, no IDs.
   ClassLoader loader=context.getClassLoader();
   // Verify the real bounded own-process reader with synthetic input only; no real SDK hash.
   String synthetic="0123456789ABCDEF0123456789ABCDEF";
   String since=new java.text.SimpleDateFormat("MM-dd HH:mm:ss.SSS",java.util.Locale.US).format(new java.util.Date());
   android.util.Log.i("Ads","Use RequestConfiguration.Builder.setTestDeviceIds(Arrays.asList(\""+synthetic+"\")) to get test ads on this device.");
   Class<?> reader=Class.forName("com.fatihkoc.arena.mobile.ArenaSdkTestHashReader",true,loader);
   java.lang.reflect.Method read=reader.getDeclaredMethod("readSince",String.class);read.setAccessible(true);
   boolean ownReader=synthetic.equals(read.invoke(null,since));
   require(ownReader,"own-PID SDK test diagnostic parser/reader did not match synthetic message");

   Class<?> b=Class.forName("com.google.android.gms.ads.AdRequest$Builder",true,loader);
   Object request=b.getConstructor().newInstance();request=b.getMethod("build").invoke(request);
   boolean device=(Boolean)request.getClass().getMethod("isTestDevice",Context.class).invoke(request,context);
   Class<?> ump=Class.forName("com.google.android.ump.UserMessagingPlatform",true,loader);
   Object consent=ump.getMethod("getConsentInformation",Context.class).invoke(null,context);
   Class<?> consentInterface=Class.forName("com.google.android.ump.ConsentInformation",true,loader);
   boolean umpAllowed=(Boolean)consentInterface.getMethod("canRequestAds").invoke(consent);
   out.putString("stream","\nPASS exact 1454 offline WebView/native binding: "+result+"; own SDK diagnostic reader synthetic=true; local emulator test device="+device+"; local UMP allows="+umpAllowed+"\n");
   finish(Activity.RESULT_OK,out);
  }catch(Throwable e){
   out.putString("stream","\nFAIL offline fixture: "+e.getClass().getSimpleName()+": "+String.valueOf(e.getMessage())+"\n");
   finish(Activity.RESULT_CANCELED,out);
  }
 }
}
