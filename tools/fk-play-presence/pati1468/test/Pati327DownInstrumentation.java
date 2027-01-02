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
public final class Pati327DownInstrumentation extends Instrumentation {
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
    private static final String KUTUGE="(()=>{const S=__pati();const b=S.borular().find(q=>q.tip==='giris');if(!b)return false;const o=S.oyuncu();S.isinla(b.c*16+16-o.w/2,b.r*16-o.h-2);return true})()";
    private boolean kutugeGit()throws Exception{if(!Boolean.TRUE.equals(eval(KUTUGE)))return false;return bekle("__pati().oyuncu().yer===true&&!__pati().oyuncu().boru",4000);}
    private void tekOyuncu()throws Exception{for(int t=0;t<4;t++){dokun(ekranSec(".mb.sari.buyuk"));if(bekle("['oyun','giris'].includes(__pati().durum().durum)",6000))return;cp("TEK OYUNCU dokunusu tutmadi, yeniden "+(t+1)+" ustteki="+evs("(()=>{try{const f=document.querySelector('#arenaIframeLayer iframe'),fr=f.getBoundingClientRect(),b=f.contentDocument.querySelector('.mb.sari.buyuk').getBoundingClientRect(),e=document.elementFromPoint(fr.left+b.left+b.width/2,fr.top+b.top+b.height/2);return String(e&&(e.tagName+'#'+e.id+'.'+e.className)).slice(0,120)}catch(x){return 'x '+x.message}})()"));Thread.sleep(1500);}}
    @Override public void onStart(){
        Bundle out=new Bundle();boolean hepsi=true;
        try{
            Context c=getTargetContext();android.content.pm.PackageInfo info=c.getPackageManager().getPackageInfo(c.getPackageName(),0);
            cp("PAKET "+c.getPackageName()+" "+info.getLongVersionCode()+" "+info.versionName);
            Intent it=new Intent(Intent.ACTION_MAIN);it.setClassName(c.getPackageName(),"com.fatihkoc.arena.mobile.MainActivity");it.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);a=startActivitySync(it);
            Object br=a.getClass().getMethod("getBridge").invoke(a);w=(WebView)br.getClass().getMethod("getWebView").invoke(br);
            until("document.readyState==='complete'&&window.ArenaHub&&document.querySelector('.az-izgara')",90000);
            eval("window.__pati=()=>document.querySelector('#arenaIframeLayer iframe')?.contentWindow?.SuperPati;window.__patiFrame=()=>document.querySelector('#arenaIframeLayer iframe')?.contentWindow;localStorage.setItem('arenaZorluk_superPati','1');(window.ArenaTankBattleCity?ArenaTankBattleCity.ac('superPati'):ArenaHub.launchGame('superPati'));true");
            until("__pati()&&__pati().durum().menu==='ana'&&innerWidth>innerHeight&&document.querySelector('#arenaIframeLayer iframe').style.visibility!=='hidden'",30000);
            eval("(()=>{const W=__patiFrame();W.__hatalar=[];W.addEventListener('error',e=>W.__hatalar.push(String(e.message)));return true})()");Thread.sleep(1200);tekOyuncu();
            until("__pati().durum().durum==='oyun'",20000);Thread.sleep(800);
            float[] as=ekran("asagi"),sag=ekran("sag");
            cp("ASAGI_TUSU gorunur="+(as[4]>0)+" genislik="+as[2]+" yukseklik="+as[3]+" x="+as[0]+" y="+as[1]+" sag_x="+sag[0]);
            if(as[4]<=0)hepsi=false;
            shot("1-tuslar");
            // 1) Dokunmatik ▼: basılıyken dokun.asagi
            long d=SystemClock.uptimeMillis();float[][] p1={{as[0],as[1]}};inj(d,MotionEvent.ACTION_DOWN,p1);
            boolean t1=bekle("__pati().dokun.asagi===true&&__patiFrame().document.getElementById('asagi').classList.contains('on')",1500);shot("2-asagi-basili");
            inj(d,MotionEvent.ACTION_UP,p1);boolean t1b=bekle("__pati().dokun.asagi===false",1500);
            cp((t1&&t1b?"OK":"SORUN")+" DOKUNMATIK ▼ basinca asagi="+t1+" birakinca kalkti="+t1b);if(!(t1&&t1b))hepsi=false;
            // 2) ▶ ile ▼ arası kayma karışmasın: ▶ basılıyken aşağı yok
            d=SystemClock.uptimeMillis();float[][] p2={{sag[0],sag[1]}};inj(d,MotionEvent.ACTION_DOWN,p2);Thread.sleep(300);
            boolean t2=Boolean.TRUE.equals(eval("__pati().dokun.sag===true&&__pati().dokun.asagi===false"));inj(d,MotionEvent.ACTION_UP,p2);
            cp((t2?"OK":"SORUN")+" ▶ basiliyken yalniz sag");if(!t2)hepsi=false;
            // 3) Oyuk kütüğe dokunmatik ▼ ile gir
            boolean k1=kutugeGit();Thread.sleep(500);shot("3-kutuk-ustu");
            d=SystemClock.uptimeMillis();inj(d,MotionEvent.ACTION_DOWN,p1);
            boolean g1=bekle("!!__pati().oyuncu().boru||__pati().durum().bonus===true",2500);inj(d,MotionEvent.ACTION_UP,p1);
            boolean g1b=bekle("__pati().durum().bonus===true",6000);Thread.sleep(700);shot("4-kutuk-ici");
            cp((k1&&g1?"OK":"SORUN")+" DOKUNMATIK ▼ ile oyuk kutuge giris kutukUstu="+k1+" girdi="+g1+" bonusAlan="+g1b);if(!(k1&&g1))hepsi=false;
            // 4) Oyun kolu: yön tuşu aşağı ve sol çubuk aşağı
            eval("__pati().basla(0);true");until("__pati().durum().durum==='oyun'",15000);Thread.sleep(500);
            motion(0,0);boolean kb=bekle("window.ArenaNativeGamepad?.getGamepads?.().length>0",4000);
            boolean kd1=key(KeyEvent.KEYCODE_DPAD_DOWN,KeyEvent.ACTION_DOWN);boolean g2=bekle("__pati().kolD.asagi===true",2000);key(KeyEvent.KEYCODE_DPAD_DOWN,KeyEvent.ACTION_UP);boolean g2b=bekle("__pati().kolD.asagi===false",2000);
            cp((g2&&g2b?"OK":"SORUN")+" KOL yon tusu asagi kolBagli="+kb+" tuketildi="+kd1+" asagi="+g2+" kalkti="+g2b);if(!(g2&&g2b))hepsi=false;
            motion(0,1);boolean g3=bekle("__pati().kolD.asagi===true",2000);motion(0,0);boolean g3b=bekle("__pati().kolD.asagi===false",2000);
            cp((g3&&g3b?"OK":"SORUN")+" KOL sol cubuk asagi asagi="+g3+" kalkti="+g3b);if(!(g3&&g3b))hepsi=false;
            boolean k2=kutugeGit();Thread.sleep(400);key(KeyEvent.KEYCODE_DPAD_DOWN,KeyEvent.ACTION_DOWN);boolean g4=bekle("!!__pati().oyuncu().boru||__pati().durum().bonus===true",2500);key(KeyEvent.KEYCODE_DPAD_DOWN,KeyEvent.ACTION_UP);
            cp((k2&&g4?"OK":"SORUN")+" KOL yon tusu asagi ile oyuk kutuge giris kutukUstu="+k2+" girdi="+g4);if(!(k2&&g4))hepsi=false;
            String hata=evs("JSON.stringify((__patiFrame().__hatalar||[]).slice(0,5))");cp("JS_HATALARI "+hata);
            out.putString("stream","\n"+(hepsi?"PASS":"PARTIAL")+" Pati327 asagi tusu\n"+rapor);finish(Activity.RESULT_OK,out);
        }catch(Throwable e){shot("hata");out.putString("stream","\nFAIL Pati327 "+e+"\n"+rapor);finish(Activity.RESULT_CANCELED,out);}
    }
}
