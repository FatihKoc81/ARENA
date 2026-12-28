package com.fatihkoc.arena.fixture;
import android.app.*;
import android.content.*;
import android.os.*;
import android.webkit.WebView;
import org.json.JSONTokener;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicReference;
public final class DataRetention323Instrumentation extends Instrumentation {
 private String phase;
 @Override public void onCreate(Bundle args){super.onCreate(args);phase=args.getString("phase","");start();}
 private Object eval(WebView w,String js)throws Exception{
  CountDownLatch l=new CountDownLatch(1);AtomicReference<String> r=new AtomicReference<>();runOnMainSync(()->w.evaluateJavascript(js,v->{r.set(v);l.countDown();}));if(!l.await(15,TimeUnit.SECONDS))throw new AssertionError("WebView timeout");return new JSONTokener(r.get()==null?"null":r.get()).nextValue();
 }
 @Override public void onStart(){Bundle o=new Bundle();try{
  Context c=getTargetContext();Intent i=new Intent(Intent.ACTION_MAIN).setClassName(c.getPackageName(),"com.fatihkoc.arena.mobile.MainActivity").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
  Activity a=startActivitySync(i);Object bridge=a.getClass().getMethod("getBridge").invoke(a);WebView w=(WebView)bridge.getClass().getMethod("getWebView").invoke(bridge);
  long stop=SystemClock.uptimeMillis()+90000;boolean ready=false;while(SystemClock.uptimeMillis()<stop){if(Boolean.TRUE.equals(eval(w,"document.readyState==='complete'&&Boolean(window.ArenaHub)"))){ready=true;break;}Thread.sleep(200);}
  if(!ready)throw new AssertionError("ARENA home unavailable");
  if("write".equals(phase)){if(!Boolean.TRUE.equals(eval(w,"(()=>{localStorage.setItem('arena-fixture-only-323','unchanged-local-data');return localStorage.getItem('arena-fixture-only-323')==='unchanged-local-data'})()")))throw new AssertionError("localStorage write");}
  else if("read".equals(phase)){if(!Boolean.TRUE.equals(eval(w,"(()=>{const same=localStorage.getItem('arena-fixture-only-323')==='unchanged-local-data';localStorage.removeItem('arena-fixture-only-323');return same})()")))throw new AssertionError("lost WebView localStorage");}
  else throw new AssertionError("phase");
  o.putString("stream","\nPASS actual ARENA WebView localStorage "+phase+" (offline disposable fixture)\n");finish(Activity.RESULT_OK,o);
 }catch(Throwable e){o.putString("stream","\nFAIL local data retention: "+e+"\n");finish(Activity.RESULT_CANCELED,o);}}
}
