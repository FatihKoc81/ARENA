package com.fatihkoc.arena.fixture;

import android.app.Activity;
import android.app.Instrumentation;
import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.os.Bundle;
import android.os.SystemClock;
import android.view.InputDevice;
import android.view.KeyEvent;
import android.view.MotionEvent;
import android.webkit.WebView;
import org.json.JSONObject;
import org.json.JSONTokener;
import java.io.File;
import java.io.FileOutputStream;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicReference;

/** Sanal telefonda Süper Pati'yi gerçek Android dokunuşlarıyla (çoklu parmak) oynar.
 *  Ölçer: ilerleme, zıplama, ölüm, kare hızı, JS hataları; her bölümden ekran görüntüsü alır. */
public final class PatiRotateInstrumentation extends Instrumentation {
    private Activity a; private WebView w; private final StringBuilder rapor=new StringBuilder();
    private String bolumArg="0,1,4,8,12,16,19",onek="";
    @Override public void onCreate(Bundle args){super.onCreate(args);if(args!=null){if(args.getString("bolumler")!=null)bolumArg=args.getString("bolumler");if(args.getString("onek")!=null)onek=args.getString("onek");}start();}
    private static void req(boolean b,String m){if(!b)throw new AssertionError(m);}
    private Object eval(String js)throws Exception{
        CountDownLatch l=new CountDownLatch(1);AtomicReference<String> r=new AtomicReference<>();
        runOnMainSync(()->w.evaluateJavascript(js,v->{r.set(v);l.countDown();}));
        req(l.await(15,TimeUnit.SECONDS),"WebView eval timeout");
        return new JSONTokener(r.get()==null?"null":r.get()).nextValue();
    }
    private String evs(String js)throws Exception{return String.valueOf(eval(js));}
    private void until(String js,long ms)throws Exception{
        long d=SystemClock.uptimeMillis()+ms;
        while(SystemClock.uptimeMillis()<d){if(Boolean.TRUE.equals(eval("(()=>{try{return Boolean("+js+")}catch(e){return false}})()")))return;Thread.sleep(80);}
        throw new AssertionError("Timed out "+js+" durum="+evs("JSON.stringify(window.__pati?.()?.durum?.()||null)"));
    }
    private void cp(String s){rapor.append(s).append('\n');Bundle b=new Bundle();b.putString("stream","\nCHECKPOINT "+s+"\n");sendStatus(1,b);}
    private void shot(String name){
        try{Bitmap b=getUiAutomation().takeScreenshot();if(b==null)return;File f=new File(getTargetContext().getCacheDir(),"pati-"+onek+name+".png");
            try(FileOutputStream o=new FileOutputStream(f)){b.compress(Bitmap.CompressFormat.PNG,100,o);}}catch(Throwable ignored){}
    }
    private float[] ekran(String id)throws Exception{
        JSONObject j=new JSONObject(evs("(()=>{const f=document.querySelector('#arenaIframeLayer iframe');const fr=f.getBoundingClientRect();const e=f.contentDocument.getElementById('"+id+"');const b=e.getBoundingClientRect();return JSON.stringify({x:(fr.left+b.left+b.width/2)*devicePixelRatio,y:(fr.top+b.top+b.height/2)*devicePixelRatio,w:b.width,h:b.height,g:getComputedStyle(e).display!=='none'&&b.width>0})})()"));
        int[] loc=new int[2];runOnMainSync(()->w.getLocationOnScreen(loc));
        return new float[]{(float)j.getDouble("x")+loc[0],(float)j.getDouble("y")+loc[1],(float)j.getDouble("w"),(float)j.getDouble("h"),j.getBoolean("g")?1f:0f};
    }
    private float[] ekranSec(String sel)throws Exception{
        JSONObject j=new JSONObject(evs("(()=>{const f=document.querySelector('#arenaIframeLayer iframe');const fr=f.getBoundingClientRect();const e=f.contentDocument.querySelector('"+sel+"');const b=e.getBoundingClientRect();return JSON.stringify({x:(fr.left+b.left+b.width/2)*devicePixelRatio,y:(fr.top+b.top+b.height/2)*devicePixelRatio})})()"));
        int[] loc=new int[2];runOnMainSync(()->w.getLocationOnScreen(loc));
        return new float[]{(float)j.getDouble("x")+loc[0],(float)j.getDouble("y")+loc[1]};
    }
    private void inj(long down,int action,float[][] p){
        int n=p.length;MotionEvent.PointerProperties[] pp=new MotionEvent.PointerProperties[n];MotionEvent.PointerCoords[] pc=new MotionEvent.PointerCoords[n];
        for(int i=0;i<n;i++){pp[i]=new MotionEvent.PointerProperties();pp[i].id=i;pp[i].toolType=MotionEvent.TOOL_TYPE_FINGER;pc[i]=new MotionEvent.PointerCoords();pc[i].x=p[i][0];pc[i].y=p[i][1];pc[i].pressure=1;pc[i].size=0.1f;}
        MotionEvent e=MotionEvent.obtain(down,SystemClock.uptimeMillis(),action,n,pp,pc,0,0,1,1,0,0,InputDevice.SOURCE_TOUCHSCREEN,0);
        req(getUiAutomation().injectInputEvent(e,true),"touch injection failed");e.recycle();
    }
    private void dokun(float[] p)throws Exception{long d=SystemClock.uptimeMillis();float[][] a1={{p[0],p[1]}};inj(d,MotionEvent.ACTION_DOWN,a1);Thread.sleep(90);inj(d,MotionEvent.ACTION_UP,a1);}


    @Override public void onStart(){
        Bundle out=new Bundle();
        try{
            String oyun=bolumArg.startsWith("tank")?"tankBattleCity":"superPati";
            Context c=getTargetContext();
            Intent it=new Intent(Intent.ACTION_MAIN);it.setClassName(c.getPackageName(),"com.fatihkoc.arena.mobile.MainActivity");it.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);a=startActivitySync(it);
            Object br=a.getClass().getMethod("getBridge").invoke(a);w=(WebView)br.getClass().getMethod("getWebView").invoke(br);
            until("document.readyState==='complete'&&window.ArenaHub&&document.querySelector('.az-izgara')",90000);
            eval("(window.ArenaTankBattleCity?ArenaTankBattleCity.ac('"+oyun+"'):ArenaHub.launchGame('"+oyun+"'));true");
            Thread.sleep(8000);
            new File(c.getCacheDir(),"hazir-"+onek).createNewFile();
            long son=SystemClock.uptimeMillis()+46000;int i=0;
            while(SystemClock.uptimeMillis()<son){
                int rot=a.getWindowManager().getDefaultDisplay().getRotation();int req=a.getRequestedOrientation();
                String js=evs("JSON.stringify({w:innerWidth,h:innerHeight,tip:screen.orientation&&screen.orientation.type,aci:screen.orientation&&screen.orientation.angle,istenen:window.ArenaOrientation&&ArenaOrientation.requested(),yuzey:window.ArenaOrientation&&ArenaOrientation.surface(),ic:(()=>{try{const f=document.querySelector('#arenaIframeLayer iframe');return f?[f.contentWindow.innerWidth,f.contentWindow.innerHeight]:null}catch(e){return 'x'}})(),tam:!!document.fullscreenElement})");
                cp("t="+(i*500)+" ekranDonus="+rot+" istenenYon="+req+" "+js);
                Thread.sleep(500);i++;
            }
            out.putString("stream","\nDONE "+oyun+"\n");finish(Activity.RESULT_OK,out);
        }catch(Throwable e){out.putString("stream","\nFAIL Rotate "+e+"\n"+rapor);finish(Activity.RESULT_CANCELED,out);}
    }
}
