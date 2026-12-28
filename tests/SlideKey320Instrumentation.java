package com.fatihkoc.arena.fixture;
import android.app.Activity;
import android.app.Instrumentation;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.graphics.Bitmap;
import android.os.Bundle;
import android.os.SystemClock;
import android.view.InputDevice;
import android.view.MotionEvent;
import android.webkit.WebView;
import org.json.JSONObject;
import org.json.JSONArray;
import org.json.JSONTokener;
import java.io.File;
import java.io.FileOutputStream;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicReference;
public final class SlideKey320Instrumentation extends Instrumentation {
 private Activity a;private WebView w;private Bundle args;
 @Override public void onCreate(Bundle b){args=b;super.onCreate(b);start();}
 static void req(boolean x,String m){if(!x)throw new AssertionError(m);}
 Object eval(String js)throws Exception{CountDownLatch l=new CountDownLatch(1);AtomicReference<String> r=new AtomicReference<>();runOnMainSync(()->w.evaluateJavascript(js,v->{r.set(v);l.countDown();}));req(l.await(15,TimeUnit.SECONDS),"WebView eval");return new JSONTokener(r.get()==null?"null":r.get()).nextValue();}
 JSONObject json(String js)throws Exception{return new JSONObject((String)eval("JSON.stringify("+js+")"));}
 void until(String e,long ms)throws Exception{long end=System.currentTimeMillis()+ms;while(System.currentTimeMillis()<end){if(Boolean.TRUE.equals(eval("Boolean("+e+")")))return;Thread.sleep(100);}throw new AssertionError("Timeout "+e);}
 void ck(String s){Bundle b=new Bundle();b.putString("stream","\nCHECKPOINT "+s+"\n");sendStatus(1,b);}
 void shot(Context c,String name)throws Exception{Bitmap x=getUiAutomation().takeScreenshot();req(x!=null,"screenshot");try(FileOutputStream f=new FileOutputStream(new File(c.getCacheDir(),name+".png"))){req(x.compress(Bitmap.CompressFormat.PNG,100,f),"PNG");}x.recycle();}
 double[] point(double x,double y)throws Exception{JSONObject r=json("({w:innerWidth,h:innerHeight})");int[] p=new int[2],q=new int[2];runOnMainSync(()->{w.getLocationOnScreen(p);q[0]=w.getWidth();q[1]=w.getHeight();});return new double[]{p[0]+x*q[0]/r.getDouble("w"),p[1]+y*q[1]/r.getDouble("h")};}
 void ev(long dt,int act,double x,double y){MotionEvent e=MotionEvent.obtain(dt,SystemClock.uptimeMillis(),act,(float)x,(float)y,0);e.setSource(InputDevice.SOURCE_TOUCHSCREEN);sendPointerSync(e);e.recycle();}
 void drag(double x,double y,double x2,double y2)throws Exception{double[] p=point(x,y),q=point(x2,y2);long dt=SystemClock.uptimeMillis();ev(dt,MotionEvent.ACTION_DOWN,p[0],p[1]);for(int i=1;i<=8;i++){Thread.sleep(22);ev(dt,MotionEvent.ACTION_MOVE,p[0]+(q[0]-p[0])*i/8,p[1]+(q[1]-p[1])*i/8);}Thread.sleep(40);ev(dt,MotionEvent.ACTION_UP,q[0],q[1]);Thread.sleep(180);}
 @Override public void onStart(){Bundle out=new Bundle();try{
  Context c=getTargetContext();PackageInfo f=c.getPackageManager().getPackageInfo(c.getPackageName(),0);req(f.getLongVersionCode()==1481&&"1.0.320".equals(f.versionName),"exact Test320");
  Intent i=new Intent(Intent.ACTION_MAIN);i.setClassName(c.getPackageName(),"com.fatihkoc.arena.mobile.MainActivity");i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);a=startActivitySync(i);
  Object bridge=a.getClass().getMethod("getBridge").invoke(a);w=(WebView)bridge.getClass().getMethod("getWebView").invoke(bridge);
  until("document.readyState==='complete'&&window.ArenaHub&&window.ArenaBulmacaEk",90000);eval("localStorage.setItem('arenaBlokNo','1');ArenaHub.launchGame('blokKaydir');true");
  until("document.querySelector('#bek.bk .blk.k')",10000);
  JSONObject g=json("(()=>{let r=e=>{let a=e.getBoundingClientRect();return {x:a.x,y:a.y,w:a.width,h:a.height,right:a.right,bottom:a.bottom}};return {ic:r(document.querySelector('#bek .ic')),exit:r(document.querySelector('#bek .cikis')),red:r(document.querySelector('#bek .blk.k')),w:innerWidth,h:innerHeight}})()");
  int width=g.getInt("w");req(width==Integer.parseInt(args.getString("width")),"exact requested 9:20 width "+g);
  JSONObject ic=g.getJSONObject("ic"),exit=g.getJSONObject("exit"),red=g.getJSONObject("red");double u=ic.getDouble("w")/6;req(Math.abs(exit.getDouble("h")-u)<.8&&Math.abs(exit.getDouble("y")-(ic.getDouble("y")+2*u))<.8&&Math.abs(exit.getDouble("x")-ic.getDouble("right"))<.8&&Math.abs(exit.getDouble("right")-width)<1&&Math.abs(red.getDouble("y")+red.getDouble("h")/2-exit.getDouble("y")-exit.getDouble("h")/2)<.8,"one cell exit alignment "+g);ck("Actual Android "+width+" width exact red exit "+g);shot(c,"slidekey320-"+width);
  JSONObject sol=json("(()=>{let a=ArenaBulmacaEk._bkUret(1),p=a.p.slice(),out=[];for(let n=0;n<100&&p[0]!==4;n++){let m=ArenaBulmacaEk._bkCoz(a.b,p);if(!m)throw Error('no solution');out.push({i:m[0],delta:m[1]-p[m[0]],y:a.b[m[0]].y});p[m[0]]=m[1];}return {out,min:a.min,win:p[0]===4}})()");
  JSONArray m=sol.getJSONArray("out");req(sol.getBoolean("win")&&m.length()==sol.getInt("min"),"unchanged solution");
  for(int j=0;j<m.length();j++){JSONObject move=m.getJSONObject(j),r=json("(()=>{let a=document.querySelector('#bek .blk[data-b=\""+move.getInt("i")+"\"]').getBoundingClientRect();return {x:a.x,y:a.y,w:a.width,h:a.height}})()");double x=r.getDouble("x")+r.getDouble("w")/2,y=r.getDouble("y")+r.getDouble("h")/2,d=move.getInt("delta")*u;drag(x,y,x+(move.getInt("y")==1?0:d),y+(move.getInt("y")==1?d:0));}
  until("document.querySelector('#bek .son')?.textContent.includes('Çözdün')&&document.querySelector('#bek .blk.k').getBoundingClientRect().x>innerWidth",6000);ck("Actual Android trusted touch solution and red block out in "+m.length()+" moves");shot(c,"slidekey320-win-"+width);
  out.putString("stream","\nPASS Test320 native SlideKey one-cell red exit and true touch solution width="+width+".\n");finish(Activity.RESULT_OK,out);
 }catch(Throwable e){out.putString("stream","\nFAIL Test320 SlideKey "+e+"\n");finish(Activity.RESULT_CANCELED,out);}}
}
