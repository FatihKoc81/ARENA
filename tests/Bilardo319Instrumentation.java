package com.fatihkoc.arena.fixture;
import android.app.Activity;
import android.app.Instrumentation;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.res.Configuration;
import android.os.Bundle;
import android.os.SystemClock;
import android.view.MotionEvent;
import android.view.InputDevice;
import android.view.KeyEvent;
import android.webkit.WebView;
import org.json.JSONObject;
import org.json.JSONTokener;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicReference;
public final class Bilardo319Instrumentation extends Instrumentation {
 private Activity a; private WebView w;
 @Override public void onCreate(Bundle args){super.onCreate(args);start();}
 static void req(boolean b,String m){if(!b)throw new AssertionError(m);}
 Object eval(String js)throws Exception { CountDownLatch l=new CountDownLatch(1);AtomicReference<String> r=new AtomicReference<>();
  runOnMainSync(()->w.evaluateJavascript(js,v->{r.set(v);l.countDown();}));req(l.await(15,TimeUnit.SECONDS),"WebView timeout");return new JSONTokener(r.get()==null?"null":r.get()).nextValue();}
 JSONObject json(String js)throws Exception{return new JSONObject((String)eval("JSON.stringify("+js+")"));}
 void until(String js,long ms)throws Exception{long end=System.currentTimeMillis()+ms;while(System.currentTimeMillis()<end){if(Boolean.TRUE.equals(eval("Boolean("+js+")")))return;Thread.sleep(80);}throw new AssertionError("timed out "+js+" "+eval("JSON.stringify(ArenaBilardoDurum())"));}
 void checkpoint(String s){Bundle b=new Bundle();b.putString("stream","\nCHECKPOINT "+s+"\n");sendStatus(1,b);}
 double[] point(double x,double y)throws Exception {JSONObject v=json("({w:innerWidth,h:innerHeight})");int[] p=new int[2], wh=new int[2];runOnMainSync(()->{w.getLocationOnScreen(p);wh[0]=w.getWidth();wh[1]=w.getHeight();});return new double[]{p[0]+x*wh[0]/v.getDouble("w"),p[1]+y*wh[1]/v.getDouble("h")};}
 void motion(long dt,int action,double[] p){MotionEvent e=MotionEvent.obtain(dt,SystemClock.uptimeMillis(),action,(float)p[0],(float)p[1],0);e.setSource(InputDevice.SOURCE_TOUCHSCREEN);sendPointerSync(e);e.recycle();}
 void tap(double x,double y)throws Exception{double[] p=point(x,y);long dt=SystemClock.uptimeMillis();motion(dt,MotionEvent.ACTION_DOWN,p);Thread.sleep(50);motion(dt,MotionEvent.ACTION_UP,p);}
 void drag(double x,double y,double xx,double yy,boolean cancel)throws Exception{double[] p=point(x,y),q=point(xx,yy);long dt=SystemClock.uptimeMillis();motion(dt,MotionEvent.ACTION_DOWN,p);for(int i=1;i<=8;i++){Thread.sleep(28);motion(dt,MotionEvent.ACTION_MOVE,new double[]{p[0]+(q[0]-p[0])*i/8,p[1]+(q[1]-p[1])*i/8});}Thread.sleep(120);motion(dt,cancel?MotionEvent.ACTION_CANCEL:MotionEvent.ACTION_UP,q);}
 JSONObject rect(String selector)throws Exception{return json("(()=>{let r=document.querySelector("+JSONObject.quote(selector)+").getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height}})()");}
 void click(String selector)throws Exception{JSONObject r=rect(selector);tap(r.getDouble("x")+r.getDouble("w")/2,r.getDouble("y")+r.getDouble("h")/2);}
 @Override public void onStart(){Bundle out=new Bundle();try{
  Context c=getTargetContext();PackageInfo f=c.getPackageManager().getPackageInfo(c.getPackageName(),0);req(f.getLongVersionCode()==1480&&"1.0.319".equals(f.versionName),"exact Test319");
  Intent intent=new Intent(Intent.ACTION_MAIN);intent.setClassName(c.getPackageName(),"com.fatihkoc.arena.mobile.MainActivity");intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);a=startActivitySync(intent);Object bridge=a.getClass().getMethod("getBridge").invoke(a);w=(WebView)bridge.getClass().getMethod("getWebView").invoke(bridge);
  until("document.readyState==='complete'&&window.ArenaHub&&window.ArenaBilardoDurum&&document.querySelector('.az-izgara')",90000);
  eval("ArenaHub.launchGame('bilardo');true");until("ArenaBilardoDurum()?.kilavuz&&innerWidth>innerHeight",15000);req(a.getResources().getConfiguration().orientation==Configuration.ORIENTATION_LANDSCAPE,"native landscape");
  JSONObject t=json("(()=>{let s=ArenaBilardoDurum(),c=s.top[0];return s.top.filter(x=>x.n).sort((a,b)=>Math.hypot(a.x-c.x,a.y-c.y)-Math.hypot(b.x-c.x,b.y-c.y))[0]})()");JSONObject p=t.getJSONObject("screen");tap(p.getDouble("x"),p.getDouble("y"));
  until("ArenaBilardoDurum()?.kilavuz?.hedef==="+t.getInt("n")+"&&ArenaBilardoDurum().kilavuz.topUc",5000);checkpoint("Trusted Android touch aim nearest-ball and contact/tangent guide");JSONObject c0=json("({cue:ArenaBilardoDurum().top[0].screen,w:ArenaBilardoDurum().field.w})");JSONObject pc=c0.getJSONObject("cue");double ll=c0.getDouble("w")*.25;tap(pc.getDouble("x")+ll*Math.cos(.05),pc.getDouble("y")+ll*Math.sin(.05));
  click(".blx-falso");until("document.querySelector('.blx-spt')",4000);JSONObject r=rect(".blx-spt");double x=r.getDouble("x"),y=r.getDouble("y"),ww=r.getDouble("w"),hh=r.getDouble("h");drag(x+ww*.5,y+hh*.5,x+ww*.73,y+hh*.67,false);until("ArenaBilardoDurum().falso[0]>.15&&ArenaBilardoDurum().falso[1]<-.15",4000);click(".blx-sp [data-a=blKapa]");until("!document.querySelector('.blx-sp')",4000);checkpoint("Trusted Android spin drag and close");
  JSONObject m=json("ArenaBilardoDurum().meter");x=m.getDouble("x");y=m.getDouble("y")+m.getDouble("h")*.06;double z=y+m.getDouble("h")*.8;drag(x,y,x,z,true);until("ArenaBilardoDurum().guc===0&&ArenaBilardoDurum().durum==='nisan'",4000);drag(x,y,x,z,false);
  until("ArenaBilardoDurum().durum==='hareket'&&ArenaBilardoDurum().kilavuz===null&&ArenaBilardoDurum().falso.every(x=>x===0)",4000);checkpoint("Trusted Android power pull cancel/release; rolling hides guide and reset spin");
  until("ArenaBilardoDurum().top.slice(1).some(x=>Math.hypot(x.vx,x.vy)>1)",10000);checkpoint("Real Android collision transfers motion");
  boolean rail=false,bot=false,settled=false;long end=System.currentTimeMillis()+45000;while(System.currentTimeMillis()<end){JSONObject s=json("ArenaBilardoDurum()");rail|=s.getJSONArray("railMoving").length()>0||s.getJSONArray("rail").length()>0;bot|=s.getInt("sira")==1;if((s.getString("durum").equals("nisan")&&s.getInt("sira")==0)||s.getString("durum").equals("bitti")){settled=true;break;}Thread.sleep(120);}req(settled,"real shot and bot settle");checkpoint("Real settled/turn observation rail="+rail+" bot="+bot);
  sendKeyDownUpSync(KeyEvent.KEYCODE_BACK);until("!ArenaBilardoDurum()&&innerWidth<innerHeight&&ArenaOrientation.desired()==='portrait'",15000);req(a.getResources().getConfiguration().orientation==Configuration.ORIENTATION_PORTRAIT,"native portrait after Bilardo");checkpoint("Trusted hardware Back actual portrait home");
  out.putString("stream","\nPASS Test319 native trusted Bilardo aiming, spin, power cancel/release, collision and hardware Back.\n");finish(Activity.RESULT_OK,out);
 }catch(Throwable e){out.putString("stream","\nFAIL Test319 Bilardo native "+e+"\n");finish(Activity.RESULT_CANCELED,out);}}
}
