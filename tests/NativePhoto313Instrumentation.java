package com.fatihkoc.arena.fixture;
import android.app.Activity;
import android.app.Instrumentation;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.os.Bundle;
import android.speech.tts.Voice;
import java.util.Locale;
import java.util.Collections;
import java.lang.reflect.Method;
import android.view.InputDevice;
import android.webkit.WebView;
import org.json.JSONObject;
import org.json.JSONArray;
import org.json.JSONTokener;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicReference;

/* Disposable fixture only, runs the actual candidate WebView offline. Virtual pads are explicitly
 * injected JavaScript fixtures; no claim that USB dongle hardware is attached to the emulator. */
public final class NativePhoto313Instrumentation extends Instrumentation {
 @Override public void onCreate(Bundle args){super.onCreate(args);start();}
 private static void req(boolean ok,String text){if(!ok)throw new AssertionError(text);}
 private Object eval(WebView web,String js)throws Exception{
  CountDownLatch l=new CountDownLatch(1);AtomicReference<String> r=new AtomicReference<>();
  runOnMainSync(()->web.evaluateJavascript(js,v->{r.set(v);l.countDown();}));
  req(l.await(30,TimeUnit.SECONDS),"WebView eval timed out: "+js.substring(0,Math.min(js.length(),150)));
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
  req("com.fatihkoc.arena.mobile.test".equals(c.getPackageName())&&info.getLongVersionCode()==1474L&&"1.0.313".equals(info.versionName),"wrong Test package or version");
  Intent intent=new Intent(Intent.ACTION_MAIN);intent.setClassName(c.getPackageName(),"com.fatihkoc.arena.mobile.MainActivity");intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
  Activity a=startActivitySync(intent);Object bridge=a.getClass().getMethod("getBridge").invoke(a);WebView w=(WebView)bridge.getClass().getMethod("getWebView").invoke(bridge);
  until(w,"document.readyState==='complete'&&window.ArenaHub&&window.ArenaOyunGiris&&window.ArenaYapboz&&document.querySelector('.az-izgara')",90000,"Actual native WebView did not load gallery routes");
  eval(w,"ArenaOyunGiris.ac('yapboz');document.querySelector('#ogEkran [data-og=oyna]').click();true");
  until(w,"window.ArenaYapboz&&ArenaYapboz.acik()&&document.querySelectorAll('#ypz .zor [data-a=parca]').length===6",16000,"Native Yapboz gallery launch");
  req(Boolean.TRUE.equals(eval(w,"JSON.stringify(Array.from(document.querySelectorAll('#ypz .zor [data-a=parca]')).map(e=>+e.dataset.i))===JSON.stringify([25,50,100,250,500,1000])&&document.querySelectorAll('#ypz [data-a=sahne]').length===89")),"Native Yapboz gallery exact piece options or new original gallery missing");
  req(Boolean.TRUE.equals(eval(w,"(()=>{const e=document.querySelector('#ypz .kategoriler'),a=[...e.children].map(x=>x.offsetTop);return a.every(x=>x===a[0])&&getComputedStyle(e).flexWrap==='nowrap'&&getComputedStyle(e).overflowX==='auto'&&ArenaYapboz.SAHNE.length===157&&document.querySelector('#ypz [data-a=sahne]').dataset.i==='68'})()")),"Native photo gallery categories must scroll in one row and legacy IDs remain");
  eval(w,"document.querySelector('#ypz [data-i=Arşiv]').click();true");until(w,"document.querySelectorAll('#ypz [data-a=sahne]').length===68",8000,"Native legacy gallery unavailable");
  req(Boolean.TRUE.equals(eval(w,"document.querySelector('#ypz [data-i=Tümü]').click();document.querySelector('#ypz [data-a=parca][data-i=\"25\"]').click();true")),"Native category and piece selection DOM clicks threw");
  until(w,"document.querySelector('#ypz [data-a=parca].on').dataset.i==='25'&&document.querySelector('#ypz [data-a=sahne][data-i=\"70\"]')!==null",8000,"Native photograph card or exact piece selection missing");
  eval(w,"(()=>{const a=ArenaYapboz.SAHNE[70],im=new Image();window.__photo313={src:a.src,resolved:new URL(a.src,location.href).href,status:'loading',page:location.href};im.onload=()=>{window.__photo313.status='loaded';window.__photo313.w=im.naturalWidth;window.__photo313.h=im.naturalHeight};im.onerror=()=>window.__photo313.status='error';im.src=a.src;return true})()");
  until(w,"window.__photo313.status!=='loading'",24000,"Native raw local file image timed out");
  checkpoint("Native offline full photo direct decode: "+eval(w,"JSON.stringify(window.__photo313)"));
  req(Boolean.TRUE.equals(eval(w,"window.__photo313.status==='loaded'&&window.__photo313.w>=900&&window.__photo313.h>=900")),"Native APK photo asset inaccessible: "+eval(w,"JSON.stringify(window.__photo313)"));
  req(Boolean.TRUE.equals(eval(w,"document.querySelector('#ypz [data-a=sahne][data-i=\"70\"]').click();true")),"Native photograph DOM click threw");
  try{until(w,"ArenaYapboz.durum()?.kalan===25",24000,"Native new offline photograph did not decode");}catch(Throwable e){throw new AssertionError(e.getMessage()+"; state="+eval(w,"JSON.stringify({d:ArenaYapboz.durum(),selected:document.querySelector('#ypz [data-a=parca].on')?.dataset.i,card:document.querySelector('#ypz [data-a=sahne][data-i=\"70\"]')?.innerText,busy:document.querySelector('#ypz [data-a=sahne][data-i=\"70\"]')?.getAttribute('aria-busy')})"));}
  eval(w,"document.querySelector('#ypz [data-a=photo]').click();true");
  until(w,"document.querySelector('#ypz .foto-credit')?.textContent.includes('commons.wikimedia.org')",8000,"Native photo credit missing");
  eval(w,"document.querySelector('#ypz [data-a=photoclose]').click();document.querySelector('#ypz [data-a=geri]').click();true");
  checkpoint("Actual Android 89 photographs, legacy archive, one-row categories, offline CC photo with credits");
  for(int n:new int[]{25,50,100,250,500,1000}){
    eval(w,"Array.from(document.querySelectorAll('#ypz [data-a=parca]')).find(e=>+e.dataset.i==="+n+").click();document.querySelector('#ypz [data-a=sahne]').click();true");
    until(w,"ArenaYapboz.durum()?.C*ArenaYapboz.durum()?.R==="+n+"&&ArenaYapboz.durum()?.kalan==="+n+"&&document.querySelectorAll('#ypz .tray-grid [data-piece]').length<=8",16000,"Native Yapboz actual "+n+" pieces");
    if(n==25){
      req(Boolean.TRUE.equals(eval(w,"(()=>{const s=ArenaYapboz.durum(),e=document.querySelector('#ypz .tray-grid [data-piece]'),id=+e.dataset.piece,r=e.getBoundingClientRect(),b=document.querySelector('#ypz .tah').getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2,xx=b.left+(id%s.C+.5)*b.width/s.C,yy=b.top+(Math.floor(id/s.C)+.5)*b.height/s.R;function fire(ty,a,z){e.dispatchEvent(new PointerEvent(ty,{bubbles:true,cancelable:true,pointerId:53,button:0,pointerType:'touch',isPrimary:true,clientX:a,clientY:z}))}fire('pointerdown',x,y);fire('pointermove',xx,yy);fire('pointerup',xx,yy);const q=ArenaYapboz.durum();return q.kalan===24&&q.done.includes(id)})()")),"Native Yapboz actual piece drag placement failed");
      eval(w,"document.querySelector('#ypz [data-a=geri]').click();document.querySelector('#ypz [data-a=sahne]').click();true");
      until(w,"ArenaYapboz.durum()?.kalan===24&&ArenaYapboz.durum().done.length===1",16000,"Native Yapboz saved placement did not resume");
      checkpoint("Actual Android Yapboz drag locks correct piece and resumes saved progress");
    }
    if(n==1000){
      req(Boolean.TRUE.equals(eval(w,"(()=>{const q=ArenaYapboz.durum(),c=document.querySelector('#ypz .tah .hayal');return q.texW>=1280&&q.texH>=2048&&q.texW<=1600&&q.texH<=2560&&c.width===q.texW&&c.height===q.texH&&ArenaYapboz.SAHNE[68].src.startsWith('data:image/webp;base64,')})()")),"Native Yapboz 1000 high-detail offline raster texture missing");
      checkpoint("Actual Android Yapboz 1000 high-resolution texture and source gallery preserved");
    }
    checkpoint("Actual Android Yapboz exact "+n+" pieces with bounded tray DOM");
    eval(w,"document.querySelector('#ypz [data-a=geri]').click();true");
    until(w,"document.querySelector('#ypz .zor [data-a=parca]')!==null",10000,"Native Yapboz return gallery");
  }
  eval(w,"ArenaMiniOyunlar.kapat();ArenaHub.goHome();true");
  until(w,"!ArenaYapboz.acik()&&!document.hidden&&window.ArenaHub",20000,"Native home unavailable after high-detail Yapboz close");
  checkpoint("Actual Android home responsive after high-detail Yapboz close");
  out.putString("stream","\nPASS actual Android offline photo gallery and all piece widths, native save/restore.\n");
  finish(Activity.RESULT_OK,out);
 }catch(Throwable e){out.putString("stream","\nFAIL Android photo fixture: "+e.getClass().getSimpleName()+": "+e.getMessage()+"\n");finish(Activity.RESULT_CANCELED,out);}}
}
