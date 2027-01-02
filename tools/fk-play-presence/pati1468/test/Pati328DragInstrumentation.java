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
public final class Pati328DragInstrumentation extends Instrumentation {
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

    private static final int PAD=10001;
    private boolean key(int code,int action)throws Exception{long n=SystemClock.uptimeMillis();KeyEvent e=new KeyEvent(n,n,action,code,0,0,PAD,0,0,InputDevice.SOURCE_GAMEPAD);AtomicReference<Boolean> c=new AtomicReference<>();runOnMainSync(()->c.set(a.dispatchKeyEvent(e)));return Boolean.TRUE.equals(c.get());}
    private boolean motion(float x,float y)throws Exception{MotionEvent.PointerProperties p=new MotionEvent.PointerProperties();p.id=0;p.toolType=MotionEvent.TOOL_TYPE_UNKNOWN;MotionEvent.PointerCoords c=new MotionEvent.PointerCoords();c.x=x;c.y=y;long n=SystemClock.uptimeMillis();
        MotionEvent e=MotionEvent.obtain(n,n,MotionEvent.ACTION_MOVE,1,new MotionEvent.PointerProperties[]{p},new MotionEvent.PointerCoords[]{c},0,0,1f,1f,PAD,0,InputDevice.SOURCE_JOYSTICK,0);AtomicReference<Boolean> r=new AtomicReference<>();runOnMainSync(()->r.set(a.dispatchGenericMotionEvent(e)));e.recycle();return Boolean.TRUE.equals(r.get());}
    private boolean bekle(String js,long ms)throws Exception{long d=SystemClock.uptimeMillis()+ms;while(SystemClock.uptimeMillis()<d){if(Boolean.TRUE.equals(eval("(()=>{try{return Boolean("+js+")}catch(e){return false}})()")))return true;Thread.sleep(40);}return false;}

    private String d(String js)throws Exception{return evs(js);}
    private void tekOyuncu()throws Exception{for(int t=0;t<4;t++){dokun(ekranSec(".mb.sari.buyuk"));if(bekle("['oyun','giris'].includes(__pati().durum().durum)",6000))return;cp("TEK OYUNCU dokunusu tutmadi, yeniden "+(t+1)+" ustteki="+evs("(()=>{try{const f=document.querySelector('#arenaIframeLayer iframe'),fr=f.getBoundingClientRect(),b=f.contentDocument.querySelector('.mb.sari.buyuk').getBoundingClientRect(),e=document.elementFromPoint(fr.left+b.left+b.width/2,fr.top+b.top+b.height/2);return String(e&&(e.tagName+'#'+e.id+'.'+e.className)).slice(0,120)}catch(x){return 'x '+x.message}})()"));Thread.sleep(1500);}}
    @Override public void onStart(){
        Bundle out=new Bundle();boolean hepsi=true;
        try{
            Context c=getTargetContext();
            Intent it=new Intent(Intent.ACTION_MAIN);it.setClassName(c.getPackageName(),"com.fatihkoc.arena.mobile.MainActivity");it.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);a=startActivitySync(it);
            Object br=a.getClass().getMethod("getBridge").invoke(a);w=(WebView)br.getClass().getMethod("getWebView").invoke(br);
            until("document.readyState==='complete'&&window.ArenaHub&&document.querySelector('.az-izgara')",90000);
            eval("window.__pati=()=>document.querySelector('#arenaIframeLayer iframe')?.contentWindow?.SuperPati;window.__patiFrame=()=>document.querySelector('#arenaIframeLayer iframe')?.contentWindow;localStorage.setItem('arenaZorluk_superPati','1');(window.ArenaTankBattleCity?ArenaTankBattleCity.ac('superPati'):ArenaHub.launchGame('superPati'));true");
            until("__pati()&&__pati().durum().menu==='ana'&&innerWidth>innerHeight&&document.querySelector('#arenaIframeLayer iframe').style.visibility!=='hidden'",30000);
            Thread.sleep(1200);tekOyuncu();
            until("__pati().durum().durum==='oyun'",20000);Thread.sleep(1500);
            float dpr=((Number)eval("devicePixelRatio")).floatValue();
            float[] sag=ekran("sag"),sol=ekran("sol"),zip=ekran("zipla");
            // 1) ▶ basılı: yürüyüş
            long t=SystemClock.uptimeMillis();float x=sag[0],y=sag[1];inj(t,MotionEvent.ACTION_DOWN,new float[][]{{x,y}});Thread.sleep(900);
            String yur=d("JSON.stringify({sag:__pati().dokun.sag,hizli:__pati().dokun.hizli,vx:+__pati().oyuncu().vx.toFixed(2)})");
            boolean a1=yur.contains("\"sag\":true")&&yur.contains("\"hizli\":false");
            // 2) sağa 30 css px çek: hızlı koşu
            for(int i=1;i<=6;i++){x=sag[0]+i*5*dpr;inj(t,MotionEvent.ACTION_MOVE,new float[][]{{x,y}});Thread.sleep(30);}
            boolean a2=bekle("__pati().dokun.hizli===true&&__pati().dokun.sag===true&&__pati().dokun.asagi===false&&__pati().oyuncu().vx>2.5",2500);
            String kos=d("JSON.stringify({hizli:__pati().dokun.hizli,vx:+__pati().oyuncu().vx.toFixed(2),kosIsik:__patiFrame().document.getElementById('kos').classList.contains('on'),atKare:__pati().oyuncu().atKare})");
            shot("5-saga-cekili-kosu");
            // 3) koşarken ikinci parmakla ZIPLA
            double y0=((Number)eval("__pati().oyuncu().y")).doubleValue();
            inj(t,MotionEvent.ACTION_POINTER_DOWN|(1<<MotionEvent.ACTION_POINTER_INDEX_SHIFT),new float[][]{{x,y},{zip[0],zip[1]}});
            boolean a3=bekle("(__pati().oyuncu().y<"+(y0-4)+"||__pati().oyuncu().yer===false)&&__pati().dokun.zipla===true&&__pati().dokun.hizli===true",2500);
            inj(t,MotionEvent.ACTION_POINTER_UP|(1<<MotionEvent.ACTION_POINTER_INDEX_SHIFT),new float[][]{{x,y},{zip[0],zip[1]}});
            // 4) geri çek: yürüyüşe dön
            for(int i=5;i>=0;i--){x=sag[0]+i*5*dpr;inj(t,MotionEvent.ACTION_MOVE,new float[][]{{x,y}});Thread.sleep(30);}
            boolean a4=bekle("__pati().dokun.hizli===false&&__pati().dokun.sag===true",1500);
            inj(t,MotionEvent.ACTION_UP,new float[][]{{x,y}});Thread.sleep(500);
            cp((a1?"OK":"SORUN")+" ▶ basili yuruyus "+yur);
            cp((a2?"OK":"SORUN")+" ▶ saga cekince hizli kosu "+kos);
            cp((a3?"OK":"SORUN")+" kosarken ZIPLA ikinci parmakla");
            cp((a4?"OK":"SORUN")+" geri cekince yuruyuse dondu");
            // 5) ◀ sola çek
            eval("__pati().isinla(240,150);true");bekle("__pati().oyuncu().yer===true",3000);
            t=SystemClock.uptimeMillis();x=sol[0];y=sol[1];inj(t,MotionEvent.ACTION_DOWN,new float[][]{{x,y}});Thread.sleep(500);
            for(int i=1;i<=6;i++){x=Math.max(2,sol[0]-i*5*dpr);inj(t,MotionEvent.ACTION_MOVE,new float[][]{{x,y}});Thread.sleep(30);}
            boolean a5=bekle("__pati().dokun.hizli===true&&__pati().dokun.sol===true&&__pati().oyuncu().vx<-2.5",2500);
            String sk=d("JSON.stringify({hizli:__pati().dokun.hizli,vx:+__pati().oyuncu().vx.toFixed(2)})");
            shot("6-sola-cekili-kosu");
            inj(t,MotionEvent.ACTION_UP,new float[][]{{x,y}});
            boolean a6=bekle("__pati().dokun.hizli===false&&__pati().dokun.sol===false",1500);
            cp((a5?"OK":"SORUN")+" ◀ sola cekince hizli kosu "+sk);
            cp((a6?"OK":"SORUN")+" birakinca durdu");
            hepsi=a1&&a2&&a3&&a4&&a5&&a6;
            cp("JS_HATALARI "+evs("JSON.stringify((__patiFrame().__hatalar||[]).slice(0,5))"));
            out.putString("stream","\n"+(hepsi?"PASS":"PARTIAL")+" Pati328 cekerek kosu\n"+rapor);finish(Activity.RESULT_OK,out);
        }catch(Throwable e){shot("hata");out.putString("stream","\nFAIL Pati328 "+e+"\n"+rapor);finish(Activity.RESULT_CANCELED,out);}
    }
}
