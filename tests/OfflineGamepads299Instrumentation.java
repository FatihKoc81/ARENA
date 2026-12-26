package com.fatihkoc.arena.fixture;
import android.app.Activity;
import android.app.Instrumentation;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.os.Bundle;
import android.view.InputDevice;
import android.webkit.WebView;
import org.json.JSONObject;
import org.json.JSONTokener;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicReference;

/* Disposable fixture only, runs the actual candidate WebView offline. Virtual pads are explicitly
 * injected JavaScript fixtures; no claim that USB dongle hardware is attached to the emulator. */
public final class OfflineGamepads299Instrumentation extends Instrumentation {
 @Override public void onCreate(Bundle args){super.onCreate(args);start();}
 private static void req(boolean ok,String text){if(!ok)throw new AssertionError(text);}
 private Object eval(WebView web,String js)throws Exception{
  CountDownLatch l=new CountDownLatch(1);AtomicReference<String> r=new AtomicReference<>();
  runOnMainSync(()->web.evaluateJavascript(js,v->{r.set(v);l.countDown();}));
  req(l.await(12,TimeUnit.SECONDS),"WebView eval timed out");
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
  req("com.fatihkoc.arena.mobile.test".equals(c.getPackageName())&&info.getLongVersionCode()==1460L&&"1.0.299".equals(info.versionName),"wrong Test package or version");
  int physical=0;for(int id:InputDevice.getDeviceIds()){InputDevice d=InputDevice.getDevice(id);if(d!=null&&(d.supportsSource(InputDevice.SOURCE_GAMEPAD)||d.supportsSource(InputDevice.SOURCE_JOYSTICK)))physical++;}
  Intent intent=new Intent(Intent.ACTION_MAIN);intent.setClassName(c.getPackageName(),"com.fatihkoc.arena.mobile.MainActivity");intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
  Activity a=startActivitySync(intent);Object bridge=a.getClass().getMethod("getBridge").invoke(a);WebView w=(WebView)bridge.getClass().getMethod("getWebView").invoke(bridge);
  until(w,"window.ArenaHub&&window.ArenaTankBattleCity&&window.ArenaLocalPads",90000,"Actual native WebView did not load local controller entry");
  req(Boolean.TRUE.equals(eval(w,"typeof navigator.getGamepads==='function'")),"Actual Android WebView does not expose Gamepad API");checkpoint("Actual Android WebView Gamepad API available; physical devices="+physical);
  req(Boolean.TRUE.equals(eval(w,"(function(){window.__fixturePads=[];window.__setFixturePads=(a,b)=>{window.__fixturePads=[a,b].map((v,i)=>v===null?null:{id:'Fixture identical HID',index:v.index??i,mapping:v.mapping??'standard',connected:true,axes:v.axis||[0,0,0,0],buttons:Array.from({length:17},(_,j)=>({pressed:(v.b||[]).includes(j),value:(v.b||[]).includes(j)?1:0}))})};Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>window.__fixturePads});__setFixturePads({},{});window.__padManager=ArenaLocalPads.create();__padManager.poll();return __padManager.states().every(s=>s.ready)})()")),"two unique fixture devices failed");
  req(Boolean.TRUE.equals(eval(w,"(function(){__setFixturePads({axis:[-1,0,0,0],b:[0]},{axis:[1,0,0,0],b:[2]});let a=__padManager.poll();return a[0].index===0&&a[1].index===1&&a[0].left&&!a[0].right&&a[1].right&&!a[1].left&&a[0].a&&!a[1].a&&a[1].x&&!a[0].x})()")),"Android WebView pad independence failed");checkpoint("Two separate virtual HID indexes and independent D-pad/axis/button states");
  req(Boolean.TRUE.equals(eval(w,"(function(){__setFixturePads({},null);let a=__padManager.poll();return a[0].connected&&!a[1].connected&&!a[1].fire})()")),"disconnect did not clear pad");
  req(Boolean.TRUE.equals(eval(w,"(()=>{window.__g=(a,b)=>__setFixturePads(...[a,b].map(v=>v===null?null:{mapping:'',axis:[0,0,0,0,-1],...v}));window.__fixtureClock=0;window.__gManager=ArenaLocalPads.create({now:()=>__fixtureClock});const poll=(a,b)=>{__g(a,b);__fixtureClock+=100;return __gManager.poll()};for(let i=0;i<4;i++)poll({},{});if(__gManager.ready()||!__gManager.describe().includes('Kalibrasyon'))return false;const x=[{axis:[0,0,-1,0,-1]},{axis:[0,0,1,0,-1]},{axis:[0,0,0,-1,-1]},{axis:[0,0,0,1,-1]},{b:[6]},{b:[3]},{b:[9]},{b:[1]},{b:[12]},{b:[7]}];for(const d of x){poll(d,d);poll(d,d);for(let i=0;i<3;i++)poll({},{});}for(let i=0;i<3;i++)poll({},{});if(!__gManager.ready())return false;const a=poll({axis:[0,0,0,-1,-1],b:[6]},{axis:[0,0,0,1,-1],b:[9]});if(!a[0].left||!a[0].a||!a[1].right||!a[1].x||a[0].x||a[1].a)return false;poll({},null);poll({},{index:5});poll({},{index:5});poll({},{index:5,b:[3]});const reclaimed=poll({},{index:5,b:[3]});if(reclaimed[1].index!==5||reclaimed[1].ready||reclaimed[1].b)return false;poll({},{index:5});return __gManager.ready()})()")),"WebView actual generic calibration/any-button reconnection failed");
  checkpoint("Actual Android WebView nonstandard axis/button calibration and B-button new-index neutral-gated reconnect");
  eval(w,"__g({},{});ArenaTankBattleCity.ac('tankBattleCity');true");
  until(w,"document.querySelector('#arenaTankLayer iframe')?.contentWindow?.__tankTest",35000,"Tank actual iframe did not load");
  eval(w,"(()=>{let f=document.querySelector('#arenaTankLayer iframe').contentDocument;[...f.querySelectorAll('button')].find(b=>b.textContent.includes('Gamepad Plus')).click();return true})()");
  until(w,"document.querySelector('#arenaTankLayer iframe')?.contentDocument?.querySelector('#yanBasla')&&!document.querySelector('#arenaTankLayer iframe').contentDocument.querySelector('#yanBasla').disabled",12000,"Tank did not detect two distinct virtual controls");
  eval(w,"document.querySelector('#arenaTankLayer iframe').contentDocument.querySelector('#yanBasla').click();true");
  until(w,"document.querySelector('#arenaTankLayer iframe').contentWindow.__tankTest.d().players.length===2",12000,"Tank does not start two real players");checkpoint("Tank local two real players created");
  String tank="document.querySelector('#arenaTankLayer iframe').contentWindow.__tankTest.d()";
  checkpoint("Tank initial generic state="+json(w,tank));
  eval(w,"__g({},{});true");Thread.sleep(300);
  until(w,tank+".local.every(d=>d.ready)",25000,"Tank local controllers not neutral-ready: "+json(w,tank));checkpoint("Tank local controllers neutral-ready");
  if(json(w,tank).optBoolean("paused")){eval(w,"__g({b:[12]},{});true");Thread.sleep(350);eval(w,"__g({},{});true");}
  until(w,"!"+tank+".paused",10000,"Tank paused after orientation or resume");checkpoint("Tank not paused");
  // The 110-simulation-frame intro can be much slower than wall time in emulator.
  until(w,"document.querySelector('#arenaTankLayer iframe').contentDocument.getElementById('hSure').textContent!=='00:00'",25000,"Tank gameplay intro never finished: "+json(w,tank));
  JSONObject first=json(w,tank);req("yan".equals(first.optString("mod")),"wrong local mode");checkpoint("Tank intro complete state="+first);
  double x1=first.getJSONArray("players").getJSONObject(0).getDouble("x"),x2=first.getJSONArray("players").getJSONObject(1).getDouble("x");
  eval(w,"__g({axis:[0,0,0,-1,-1]},{axis:[0,0,0,1,-1]});true");
  JSONObject moved=first;boolean movedBoth=false;long movementEnd=System.nanoTime()+TimeUnit.SECONDS.toNanos(12);
  while(System.nanoTime()<movementEnd){Thread.sleep(250);moved=json(w,tank);movedBoth=moved.getJSONArray("players").getJSONObject(0).getDouble("x")<x1&&moved.getJSONArray("players").getJSONObject(1).getDouble("x")>x2;if(movedBoth)break;}
  req(movedBoth,"Native Tank simultaneous independent movement failed: start="+first+" observed="+moved);checkpoint("Tank actual movement passed");
  eval(w,"__g({},null);true");until(w,tank+".paused",5000,"Tank native disconnect not paused");
  eval(w,"__g({},{index:5});true");Thread.sleep(450);
  eval(w,"__g({},{index:5,b:[3]});true");Thread.sleep(450);
  until(w,tank+".local[1].index===5&&"+tank+".paused",8000,"Tank changed index did not reassign with non-A button");
  eval(w,"__g({},{index:5});true");until(w,tank+".local.every(d=>d.ready)",8000,"Tank replacement not neutral ready");
  eval(w,"__g({b:[12]},{index:5});true");Thread.sleep(350);eval(w,"__g({},{index:5});true");until(w,"!"+tank+".paused",8000,"Tank resume after generic replacement failed");
  eval(w,"__g({},{});ArenaTankBattleCity.kapat();ArenaTankBattleCity.ac('superPati');true");
  until(w,"document.querySelector('#arenaIframeLayer iframe')?.contentWindow?.SuperPati",35000,"Pati actual iframe did not load");
  eval(w,"(()=>{let f=document.querySelector('#arenaIframeLayer iframe').contentDocument;[...f.querySelectorAll('button')].find(b=>b.textContent.includes('Gamepad Plus')).click();return true})()");
  until(w,"document.querySelector('#arenaIframeLayer iframe').contentDocument.querySelector('.duo-start')&&!document.querySelector('#arenaIframeLayer iframe').contentDocument.querySelector('.duo-start').disabled",15000,"Pati did not detect two virtual pads");
  eval(w,"document.querySelector('#arenaIframeLayer iframe').contentDocument.querySelector('.duo-start').click();true");
  String pati="document.querySelector('#arenaIframeLayer iframe').contentWindow.ArenaPatiDuo.state()";
  until(w,pati+"?.phase==='playing'",35000,"Pati split engines not started");checkpoint("Pati actual two engine frames started");
  until(w,"[...document.querySelector('#arenaIframeLayer iframe').contentDocument.querySelectorAll('.duo-frame')].every(f=>f.contentWindow.SuperPati?.durum().durum==='oyun')",25000,"Pati gameplay intro not finished");
  eval(w,"__g({axis:[0,0,0,1,-1]},{});true");JSONObject q=null;boolean patiMoved=false;long patiEnd=System.nanoTime()+TimeUnit.SECONDS.toNanos(12);
  while(System.nanoTime()<patiEnd){Thread.sleep(250);q=json(w,pati);try{patiMoved=q.getJSONArray("data").getJSONObject(0).getDouble("x")>q.getJSONArray("data").getJSONObject(1).getDouble("x")+4;}catch(Exception ignored){}if(patiMoved)break;}
  req(patiMoved,"Native Pati independent engines movement failed: "+q);
  eval(w,"__g({},null);true");until(w,pati+"?.phase==='paused'",5000,"Pati native disconnect did not pause");
  out.putString("stream","\nPASS actual Android WebView Gamepad API and two distinct virtual HID inputs, actual generic calibration and Tank/Pati independent movement, changed-index any-button reconnect, and disconnect. Android hardware gamepads enumerated="+physical+" (virtual JS fixture, not physical dongle verification).\n");
  finish(Activity.RESULT_OK,out);
 }catch(Throwable e){out.putString("stream","\nFAIL Android local gamepad fixture: "+e.getClass().getSimpleName()+": "+e.getMessage()+"\n");finish(Activity.RESULT_CANCELED,out);}}
}
