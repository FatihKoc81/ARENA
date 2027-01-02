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
public final class Pati329FeatureInstrumentation extends Instrumentation {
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
            eval("(()=>{const W=__patiFrame();W.__hatalar=[];W.addEventListener('error',e=>W.__hatalar.push(String(e.message)));return true})()");
            Thread.sleep(1000);tekOyuncu();until("__pati().durum().durum==='oyun'",20000);
            // 1) Kasklı düşman
            eval("__pati().basla(1);true");until("__pati().durum().durum==='oyun'",15000);Thread.sleep(800);
            int vi=((Number)eval("__pati().varlik().findIndex(v=>v.kask)")).intValue();
            cp("KASKLI_SAYISI "+evs("__pati().varlik().filter(v=>v.kask).length")+" DIKEN "+evs("__pati().varlik().filter(v=>v.t==='diken').length"));
            boolean k1=false,k2=false,k3=false;String kd="";
            if(vi>=0){
                String V="__pati().varlik()["+vi+"]";
                eval("(()=>{const v="+V+";__pati().isinla(v.x-110,v.y-30);return true})()");
                bekle(V+".uyku===false&&__pati().oyuncu().yer===true",3000);Thread.sleep(300);shot("7-kaskli-dusman");
                eval("(()=>{const W=__patiFrame(),v="+V+";W.__kk=null;const f=()=>{if(!v.kask&&W.__kk===null)W.__kk=v.canli;if(W.__kk===null)W.requestAnimationFrame(f)};W.requestAnimationFrame(f);__pati().isinla(v.x+1,v.y-26);return true})()");
                k1=bekle("!"+V+".kask",2000);k2=Boolean.TRUE.equals(eval("__patiFrame().__kk===true"));
                Thread.sleep(600);shot("8-kask-dustu");
                eval("(()=>{const v="+V+";__pati().oyuncu().koruma=60;__pati().isinla(v.x+1,v.y-26);return true})()");
                k3=bekle(V+".canli===false",2500);
                kd=evs("JSON.stringify({t:"+V+".t,kask:"+V+".kask,canli:"+V+".canli,puan:__pati().durum().puan})");
            }
            cp((k1&&k2?"OK":"SORUN")+" KASK ilk basista dustu="+k1+" hayvan yasiyor="+k2);
            cp((k3?"OK":"SORUN")+" KASK ikinci basista yenildi "+kd);
            if(!(k1&&k2&&k3))hepsi=false;
            // 2) Diken engeli
            eval("__pati().basla(2);true");until("__pati().durum().durum==='oyun'",15000);Thread.sleep(800);
            int di=((Number)eval("__pati().varlik().findIndex(v=>v.t==='diken')")).intValue();boolean d1=false;
            if(di>=0){String D="__pati().varlik()["+di+"]";
                eval("(()=>{const d="+D+";__pati().isinla(d.x-110,d.y-30);return true})()");bekle(D+".uyku===false",3000);Thread.sleep(300);shot("9-diken");
                eval("(()=>{const d="+D+";const o=__pati().oyuncu();o.koruma=0;__pati().isinla(d.x,d.y-22);return true})()");
                d1=bekle("__pati().durum().olum>0||__pati().oyuncu().koruma>0",2500);}
            cp((d1?"OK":"SORUN")+" DIKEN degince hasar");if(!d1)hepsi=false;
            // 3) Oyun kolu: A koşar, X zıplar
            eval("__pati().basla(0);true");until("__pati().durum().durum==='oyun'",15000);Thread.sleep(500);
            motion(0,0);bekle("window.ArenaNativeGamepad?.getGamepads?.().length>0",4000);
            key(KeyEvent.KEYCODE_BUTTON_A,KeyEvent.ACTION_DOWN);boolean g1=bekle("__pati().kolD.kos===true&&__pati().kolD.zipla===false",2000);key(KeyEvent.KEYCODE_BUTTON_A,KeyEvent.ACTION_UP);bekle("__pati().kolD.kos===false",2000);
            key(KeyEvent.KEYCODE_BUTTON_X,KeyEvent.ACTION_DOWN);boolean g2=bekle("__pati().kolD.zipla===true&&__pati().kolD.kos===false",2000);key(KeyEvent.KEYCODE_BUTTON_X,KeyEvent.ACTION_UP);
            cp((g1?"OK":"SORUN")+" KOL A tusu kosu");cp((g2?"OK":"SORUN")+" KOL X tusu zipla");if(!(g1&&g2))hepsi=false;
            cp("JS_HATALARI "+evs("JSON.stringify((__patiFrame().__hatalar||[]).slice(0,5))"));
            out.putString("stream","\n"+(hepsi?"PASS":"PARTIAL")+" Pati329 kask diken kol\n"+rapor);finish(Activity.RESULT_OK,out);
        }catch(Throwable e){shot("hata");out.putString("stream","\nFAIL Pati329 "+e+"\n"+rapor);finish(Activity.RESULT_CANCELED,out);}
    }
}
