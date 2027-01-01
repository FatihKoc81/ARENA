package com.fatihkoc.arena.fixture;

import android.app.Activity;
import android.app.Instrumentation;
import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.os.Bundle;
import android.os.SystemClock;
import android.view.InputDevice;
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
public final class Pati44PlayInstrumentation extends Instrumentation {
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
    /** Sağ tuşunu bir parmakla basılı tutar, ikinci parmakla aralıklı zıplar; ara sıra KOŞ. */
    private void oyna(long ms,boolean kosDa)throws Exception{
        float[] sag=ekran("sag"),zip=ekran("zipla"),kos=ekran("kos");
        req(sag[4]>0&&zip[4]>0,"dokunmatik tuşlar görünmüyor");
        long d=SystemClock.uptimeMillis();float[] s={sag[0],sag[1]};
        inj(d,MotionEvent.ACTION_DOWN,new float[][]{s});
        long bitis=SystemClock.uptimeMillis()+ms;int i=0;
        while(SystemClock.uptimeMillis()<bitis&&Boolean.TRUE.equals(eval("['oyun','giris','olum'].includes(__pati()?.durum().durum)||!!__pati()?.durum().olum"))){
            Thread.sleep(420);
            float[] ikinci=(kosDa&&i%4==3)?kos:zip;float[][] iki={s,{ikinci[0],ikinci[1]}};
            inj(d,MotionEvent.ACTION_POINTER_DOWN|(1<<MotionEvent.ACTION_POINTER_INDEX_SHIFT),iki);
            Thread.sleep(i%3==0?520:260);
            inj(d,MotionEvent.ACTION_MOVE,iki);
            inj(d,MotionEvent.ACTION_POINTER_UP|(1<<MotionEvent.ACTION_POINTER_INDEX_SHIFT),iki);
            inj(d,MotionEvent.ACTION_MOVE,new float[][]{s});i++;
        }
        inj(d,MotionEvent.ACTION_UP,new float[][]{s});
    }
    private static final String OLCER="(()=>{const W=__patiFrame(),S=W.SuperPati;const o=S.oyuncu();const O=W.__olc={kare:0,uzun:0,ms:0,x0:o?o.x:0,maxX:o?o.x:0,hava:0,sagDok:0,zipDok:0,kosDok:0,can0:S.durum().can,ol0:S.durum().olum,dur:false,olumler:[],sonOlum:false,durumlar:{}};let son=performance.now();function f(t){const dt=t-son;son=t;O.kare++;if(O.kare>3){O.ms+=dt;if(dt>50)O.uzun++}const p=S.oyuncu();if(p){O.maxX=Math.max(O.maxX,p.x);if(!p.yer)O.hava++}const d=S.durum();if(d.olum&&!O.sonOlum){const V=(S.varlik()||[]).filter(v=>v.canli&&Math.abs(v.x-p.x)<48&&Math.abs(v.y-p.y)<48).map(v=>v.t+'@'+Math.round(v.x)+','+Math.round(v.y));O.olumler.push({x:Math.round(p.x),y:Math.round(p.y),vy:+p.vy.toFixed(1),yer:p.yer,guc:p.guc,yakin:V.slice(0,4),alt:Math.floor((p.y+p.h)/16)})}O.sonOlum=!!d.olum;O.durumlar[d.durum]=(O.durumlar[d.durum]||0)+1;if(S.dokun.sag)O.sagDok++;if(S.dokun.zipla)O.zipDok++;if(S.dokun.kos)O.kosDok++;if(!O.dur)W.requestAnimationFrame(f)}W.requestAnimationFrame(f);return true})()";
    private static final String SONUC="(()=>{const W=__patiFrame(),S=W.SuperPati,O=W.__olc;O.dur=true;const d=S.durum();return JSON.stringify({bolum:d.bolum,tema:d.tema,durum:d.durum,ilerleme:Math.round(O.maxX-O.x0),havada:O.hava,fps:O.kare>4?Math.round((O.kare-3)*1000/O.ms):0,uzunKare:O.uzun,sagDokunus:O.sagDok,ziplaDokunus:O.zipDok,kosDokunus:O.kosDok,canOnce:O.can0,canSonra:d.can,puan:d.puan,altin:d.altin,hatalar:(W.__hatalar||[]).slice(0,5),olumler:O.olumler.slice(0,4),durumlar:O.durumlar})})()";
    @Override public void onStart(){
        Bundle out=new Bundle();
        try{
            Context c=getTargetContext();
            Intent it=new Intent(Intent.ACTION_MAIN);it.setClassName(c.getPackageName(),"com.fatihkoc.arena.mobile.MainActivity");it.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);a=startActivitySync(it);
            Object br=a.getClass().getMethod("getBridge").invoke(a);w=(WebView)br.getClass().getMethod("getWebView").invoke(br);
            until("document.readyState==='complete'&&window.ArenaHub&&document.querySelector('.az-izgara')",90000);
            eval("window.__pati=()=>document.querySelector('#arenaIframeLayer iframe')?.contentWindow?.SuperPati;window.__patiFrame=()=>document.querySelector('#arenaIframeLayer iframe')?.contentWindow;localStorage.setItem('arenaZorluk_superPati','1');ArenaHub.launchGame('superPati');true");
            until("__patiFrame()&&__patiFrame().document.readyState!=='loading'",20000);
            eval("(()=>{const W=__patiFrame();W.__hatalar=[];W.addEventListener('error',e=>W.__hatalar.push(String(e.message)+' @'+(e.lineno||'')));W.addEventListener('unhandledrejection',e=>W.__hatalar.push('promise '+String(e.reason)));return true})()");
            until("__pati()&&__pati().durum().menu==='ana'&&innerWidth>innerHeight",25000);
            Thread.sleep(1500);shot("0-menu");cp("MENU "+evs("JSON.stringify({w:innerWidth,h:innerHeight,dpr:devicePixelRatio})"));
            // Gerçek dokunuşla TEK OYUNCU
            float[] b=ekranSec(".mb.sari.buyuk");dokun(b);
            until("__pati().durum().durum==='oyun'||__pati().durum().durum==='giris'",8000);
            until("__pati().durum().durum==='oyun'",15000);
            Thread.sleep(600);shot("1-basla");
            String[] bs=bolumArg.split(",");int[] bolumler=new int[bs.length];for(int q=0;q<bs.length;q++)bolumler[q]=Integer.parseInt(bs[q].trim());
            boolean hepsi=true;
            for(int k=0;k<bolumler.length;k++){
                int n=bolumler[k];
                if(k>0){eval("__pati().basla("+n+");true");until("__pati().durum().durum==='oyun'",15000);Thread.sleep(700);}
                eval(OLCER);
                oyna(k<2?16000:11000,k==0);
                shot("2-bolum"+(n+1));
                String r=evs(SONUC);
                JSONObject j=new JSONObject(r);
                boolean ok=j.getInt("ilerleme")>150&&j.getInt("sagDokunus")>0&&j.getInt("ziplaDokunus")>0&&j.getInt("havada")>0&&j.getJSONArray("hatalar").length()==0;
                if(!ok)hepsi=false;
                cp((ok?"OK":"SORUN")+" BOLUM "+(n+1)+" "+r);
            }
            req(Boolean.TRUE.equals(eval("!!__pati()")),"oyun kapandı");
            out.putString("stream","\n"+(hepsi?"PASS":"PARTIAL")+" Pati44 dokunmatik oynanış\n"+rapor);finish(Activity.RESULT_OK,out);
        }catch(Throwable e){shot("hata");out.putString("stream","\nFAIL Pati44 "+e+"\n"+rapor);finish(Activity.RESULT_CANCELED,out);}
    }
}
