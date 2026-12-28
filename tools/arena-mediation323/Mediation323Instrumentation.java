package com.fatihkoc.arena.fixture;
import android.app.*;
import android.content.*;
import android.content.pm.PackageInfo;
import android.os.*;
import android.webkit.WebView;
import org.json.JSONTokener;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicReference;

public final class Mediation323Instrumentation extends Instrumentation {
 @Override public void onCreate(Bundle args){super.onCreate(args);start();}
 void req(boolean b,String msg){if(!b)throw new AssertionError(msg);}
 Object eval(WebView w,String js)throws Exception{
  CountDownLatch l=new CountDownLatch(1);AtomicReference<String> r=new AtomicReference<>();
  runOnMainSync(()->w.evaluateJavascript(js,v->{r.set(v);l.countDown();}));
  req(l.await(15,TimeUnit.SECONDS),"WebView eval timeout");
  return new JSONTokener(r.get()==null?"null":r.get()).nextValue();
 }
 void waitFor(WebView w,String js,long ms)throws Exception{
  long end=SystemClock.uptimeMillis()+ms;
  while(SystemClock.uptimeMillis()<end){if(Boolean.TRUE.equals(eval(w,"Boolean("+js+")")))return;Thread.sleep(150);}
  throw new AssertionError("Timed out "+js);
 }
 @Override public void onStart(){Bundle out=new Bundle();try{
  Context c=getTargetContext();PackageInfo p=c.getPackageManager().getPackageInfo(c.getPackageName(),0);
  req("com.fatihkoc.arena.mobile.test".equals(c.getPackageName())&&p.getLongVersionCode()==1484&&"1.0.323".equals(p.versionName),"wrong exact Test323");
  ClassLoader cl=c.getClassLoader();
  Class<?> gma=cl.loadClass("com.google.android.gms.ads.MobileAds"), unity=cl.loadClass("com.unity3d.ads.UnityAds"), adapter=cl.loadClass("com.google.ads.mediation.unity.UnityMediationAdapter");
  req(gma.getMethod("getVersion").invoke(null).toString().equals("25.6.0"),"GMA version");
  req(unity.getMethod("getVersion").invoke(null).toString().equals("4.22.0"),"Unity version");
  req(Boolean.TRUE.equals(adapter.getMethod("isTestMode").invoke(null)),"Unity test mode before Activity");
  req(Boolean.FALSE.equals(unity.getMethod("isInitialized").invoke(null)),"Unity unexpectedly initialized before consent");
  Object ad=adapter.getConstructor().newInstance();req(adapter.getMethod("getVersionInfo").invoke(ad).toString().startsWith("4.22.0"),"Adapter version");
  Intent i=new Intent(Intent.ACTION_MAIN).setClassName(c.getPackageName(),"com.fatihkoc.arena.mobile.MainActivity").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
  Activity a=startActivitySync(i);Object bridge=a.getClass().getMethod("getBridge").invoke(a);WebView w=(WebView)bridge.getClass().getMethod("getWebView").invoke(bridge);
  waitFor(w,"document.readyState==='complete'&&window.ArenaHub&&window.Capacitor?.Plugins?.AdMob&&window.Capacitor?.Plugins?.ArenaAdConsent",90000);
  eval(w,"(()=>{window.__mediation323=null;const p=Capacitor.Plugins; (async()=>{const consent=await p.ArenaAdConsent.canRequestAds(); let reject=[]; for(const [name,args] of [['initialize',{initializeForTesting:false}],['initialize',{initializeForTesting:true}],['prepareRewardVideoAd',{adId:'ca-app-pub-3940256099942544/5224354917',isTesting:true}],['prepareInterstitial',{adId:'ca-app-pub-3940256099942544/1033173712',isTesting:true}],['prepareRewardVideoAd',{adId:'not-a-sample-unit',isTesting:false}],['showRewardVideoAd',{}],['showInterstitial',{}]]){try{await p.AdMob[name](args);reject.push(false)}catch(e){reject.push(true)}}window.__mediation323={consent:consent.canRequestAds,reject};})().catch(e=>window.__mediation323={error:String(e)});return true})()");
  waitFor(w,"__mediation323!==null",20000);
  req(Boolean.TRUE.equals(eval(w,"__mediation323.consent===false&&__mediation323.reject?.length===7&&__mediation323.reject.every(Boolean)")),"native consent/sample gate "+eval(w,"JSON.stringify(__mediation323)"));
  req(Boolean.FALSE.equals(unity.getMethod("isInitialized").invoke(null)),"Unexpected Unity initialization");
  out.putString("stream","\nPASS Test323 actual Android ARENA entry, actual GMA25.6/Unity4.22/adapter test mode before Activity, native UMP false and seven real bridge calls rejected; no requests/show/reward.\n");finish(Activity.RESULT_OK,out);
 }catch(Throwable e){out.putString("stream","\nFAIL Test323: "+e+"\n");finish(Activity.RESULT_CANCELED,out);}}
}
