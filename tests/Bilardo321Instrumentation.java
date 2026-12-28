package com.fatihkoc.arena.fixture;
import android.app.Activity;
import android.graphics.Bitmap;
import java.io.File;
import java.io.FileOutputStream;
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
public final class Bilardo321Instrumentation extends Instrumentation {
 private Activity a; private WebView w; private Bundle args;
 @Override public void onCreate(Bundle args){this.args=args;super.onCreate(args);start();}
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
 void shot(Context c,String n)throws Exception{Bitmap x=getUiAutomation().takeScreenshot();req(x!=null,"screenshot");try(FileOutputStream f=new FileOutputStream(new File(c.getCacheDir(),n+".png"))){req(x.compress(Bitmap.CompressFormat.PNG,100,f),"PNG");}x.recycle();}
 @Override public void onStart(){Bundle out=new Bundle();try{
  Context c=getTargetContext();PackageInfo f=c.getPackageManager().getPackageInfo(c.getPackageName(),0);req(f.getLongVersionCode()==1482&&"1.0.321".equals(f.versionName),"exact Test321");
  Intent intent=new Intent(Intent.ACTION_MAIN);intent.setClassName(c.getPackageName(),"com.fatihkoc.arena.mobile.MainActivity");intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);a=startActivitySync(intent);Object bridge=a.getClass().getMethod("getBridge").invoke(a);w=(WebView)bridge.getClass().getMethod("getWebView").invoke(bridge);
  until("document.readyState==='complete'&&window.ArenaHub&&window.ArenaBilardoDurum&&document.querySelector('.az-izgara')",90000);
  if("960".equals(args.getString("width"))){eval("ArenaHub.launchGame('bilardo');true");}else{eval("ArenaOyunGiris.ac('bilardo');true");until("document.querySelector('#ogEkran [data-og=oyna]')",5000);click("#ogEkran [data-og=oyna]");}until("ArenaBilardoDurum()?.kilavuz&&innerWidth>innerHeight",23000);req(a.getResources().getConfiguration().orientation==Configuration.ORIENTATION_LANDSCAPE,"native landscape");until("!document.querySelector('.oo-toast')",8000);
  JSONObject t=json("(()=>{let s=ArenaBilardoDurum(),c=s.top[0];return s.top.filter(x=>x.n).sort((a,b)=>Math.hypot(a.x-c.x,a.y-c.y)-Math.hypot(b.x-c.x,b.y-c.y))[0]})()");JSONObject p=t.getJSONObject("screen");tap(p.getDouble("x"),p.getDouble("y"));
  until("ArenaBilardoDurum()?.kilavuz?.hedef==="+t.getInt("n")+"&&ArenaBilardoDurum().kilavuz.topUc",5000);checkpoint("Trusted Android touch aim nearest-ball and contact/tangent guide");
  JSONObject pix=json("(()=>{let s=ArenaBilardoDurum(),cv=document.querySelector('#ao2 canvas'),ctx=cv.getContext('2d'),r=cv.getBoundingClientRect(),q=s.top[0],k=s.kilavuz,t=.45,x=q.screen.x-(k.uc.y-q.y)*s.scale*t-r.left,y=q.screen.y+(k.uc.x-q.x)*s.scale*t-r.top,dx=-(k.uc.y-q.y),dy=k.uc.x-q.x,L=Math.hypot(dx,dy),white=0,dark=0;for(let i=-12;i<=12;i++){let xx=Math.round(x*s.dpr-dy/L*i),yy=Math.round(y*s.dpr+dx/L*i),a=Array.from(ctx.getImageData(xx,yy,1,1).data).slice(0,3);if(a.every(v=>v>217))white++;if(a.every(v=>v<65))dark++}return {white,dark,dpr:s.dpr,guide:s.guideWidth,w:innerWidth,h:innerHeight}})()");
  req(pix.getInt("white")>=2&&pix.getInt("dark")>=2&&pix.getDouble("guide")>=1.35,"pixel-verified crisp contrast "+pix);int width=pix.getInt("w");req(width==Integer.parseInt(args.getString("width")),"requested native width "+pix);shot(c,"bilardo321-guide-"+width);checkpoint("Native actual guide raster white core and dark outline "+pix);
  JSONObject f0=json("ArenaBilardoDurum().field"),before=json("ArenaBilardoDurum().aim");double rx=width-2,ey1=f0.getDouble("y")+f0.getDouble("h")*.22,ey2=f0.getDouble("y")+f0.getDouble("h")*.78;
  drag(rx,ey1,rx,ey2,false);until("ArenaBilardoDurum().durum==='nisan'&&ArenaBilardoDurum().guc===0&&ArenaBilardoDurum().top.every(x=>x.vx===0&&x.vy===0)",4000);
  req(!before.toString().equals(json("ArenaBilardoDurum().aim").toString()),"right edge didn't rotate");
  tap(f0.getDouble("x")+f0.getDouble("w")*.05,f0.getDouble("y")+f0.getDouble("h")*.15);
  until("-ArenaBilardoDurum().aim.dy<0",4000);drag(rx,ey1,rx,ey2,false);
  until("-ArenaBilardoDurum().aim.dy<0&&ArenaBilardoDurum().guc===0&&ArenaBilardoDurum().durum==='nisan'",4000);checkpoint("Native extreme-right physical touch rotates front aim and rear cue; no shot");
  click(".blx-falso");until("document.querySelector('.blx-spt')",4000);JSONObject r=rect(".blx-spt");double x=r.getDouble("x"),y=r.getDouble("y"),ww=r.getDouble("w"),hh=r.getDouble("h");drag(x+ww*.5,y+hh*.5,x+ww*.73,y+hh*.67,true);until("document.querySelector('.blx-sp')&&ArenaBilardoDurum().falso.every(x=>x===0)",4000);
  tap(x+ww*.72,y+hh*.62);until("!document.querySelector('.blx-sp')&&ArenaBilardoDurum().falso[0]>.15&&ArenaBilardoDurum().falso[1]<-.15",4000);
  click(".blx-falso");until("document.querySelector('.blx-spt')",4000);r=rect(".blx-spt");x=r.getDouble("x");y=r.getDouble("y");ww=r.getDouble("w");hh=r.getDouble("h");drag(x+ww*.5,y+hh*.5,x+ww*.73,y+hh*.67,false);until("!document.querySelector('.blx-sp')&&ArenaBilardoDurum().falso[0]>.15&&ArenaBilardoDurum().falso[1]<-.15",4000);checkpoint("Native spin tap and drag release auto-close, retains selected spin, cancel rollback");
  JSONObject m=json("ArenaBilardoDurum().meter");req(m.getDouble("w")>=14&&m.getDouble("hit")>=24&&m.getDouble("x")<width*.145,"wider left meter "+m);x=m.getDouble("x");y=m.getDouble("y")+m.getDouble("h")*.06;double z=y+m.getDouble("h")*.8;
  for(int side:new int[]{-1,1}){double xx=x+side*m.getDouble("hit")*.75;double[] start=point(xx,y),endp=point(xx,z);long dt=SystemClock.uptimeMillis();motion(dt,MotionEvent.ACTION_DOWN,start);Thread.sleep(60);motion(dt,MotionEvent.ACTION_MOVE,endp);until("ArenaBilardoDurum().guc>.7&&ArenaBilardoDurum().input==='guc'",4000);motion(dt,MotionEvent.ACTION_CANCEL,endp);until("ArenaBilardoDurum().guc===0&&ArenaBilardoDurum().durum==='nisan'",4000);}
  JSONObject c0=json("({cue:ArenaBilardoDurum().top[0].screen,w:ArenaBilardoDurum().field.w})");JSONObject pc=c0.getJSONObject("cue");double ll=c0.getDouble("w")*.25;tap(pc.getDouble("x")+ll*Math.cos(.05),pc.getDouble("y")+ll*Math.sin(.05));
  double[] ss=point(x,y),ee=point(x,z);long dt=SystemClock.uptimeMillis();motion(dt,MotionEvent.ACTION_DOWN,ss);Thread.sleep(60);motion(dt,MotionEvent.ACTION_MOVE,ee);until("ArenaBilardoDurum().guc>.7&&ArenaBilardoDurum().input==='guc'",4000);shot(c,"bilardo321-power-"+width);motion(dt,MotionEvent.ACTION_UP,ee);
  until("ArenaBilardoDurum().durum==='hareket'&&ArenaBilardoDurum().kilavuz===null&&ArenaBilardoDurum().falso.every(x=>x===0)",4000);checkpoint("Trusted Android power pull cancel/release; rolling hides guide and reset spin");
  until("ArenaBilardoDurum().top.slice(1).some(x=>Math.hypot(x.vx,x.vy)>1)",10000);checkpoint("Real Android collision transfers motion");
  boolean rail=false,bot=false,settled=false;long end=System.currentTimeMillis()+45000;while(System.currentTimeMillis()<end){JSONObject s=json("ArenaBilardoDurum()");rail|=s.getJSONArray("railMoving").length()>0||s.getJSONArray("rail").length()>0;bot|=s.getInt("sira")==1;if((s.getString("durum").equals("nisan")&&s.getInt("sira")==0)||s.getString("durum").equals("bitti")){settled=true;break;}Thread.sleep(120);}req(settled,"real shot and bot settle");checkpoint("Real settled/turn observation rail="+rail+" bot="+bot);
  sendKeyDownUpSync(KeyEvent.KEYCODE_BACK);until("!ArenaBilardoDurum()&&innerWidth<innerHeight&&ArenaOrientation.desired()==='portrait'",15000);req(a.getResources().getConfiguration().orientation==Configuration.ORIENTATION_PORTRAIT,"native portrait after Bilardo");checkpoint("Trusted hardware Back actual portrait home");
  out.putString("stream","\nPASS Test321 native trusted Bilardo right-edge, spin auto-close, wider power, raster guide, physics and Back. width="+width+"\n");finish(Activity.RESULT_OK,out);
 }catch(Throwable e){out.putString("stream","\nFAIL Test321 Bilardo native "+e+"\n");finish(Activity.RESULT_CANCELED,out);}}
}
