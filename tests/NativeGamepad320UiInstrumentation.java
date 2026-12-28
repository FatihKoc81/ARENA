package com.fatihkoc.arena.fixture;

import android.app.Activity;
import android.app.Instrumentation;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.os.Bundle;
import android.os.SystemClock;
import android.view.InputDevice;
import android.view.KeyEvent;
import android.view.MotionEvent;
import android.webkit.WebView;
import org.json.JSONTokener;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicReference;
import java.lang.reflect.Field;

/** Disposable offline fixture. Dispatches actual Android KeyEvent/MotionEvent objects
 * through the application's Activity overrides, then through the packaged WebView
 * callback/polling/game action path. Device IDs are synthetic, not physical USB/BT. */
public final class NativeGamepad320UiInstrumentation extends Instrumentation {
    private Activity a;
    private WebView w;
    private static final int ONE=10001,TWO=10002;
    @Override public void onCreate(Bundle args){super.onCreate(args);start();}
    private static void req(boolean b,String msg){if(!b)throw new AssertionError(msg);}
    private Object eval(String js)throws Exception{
        CountDownLatch l=new CountDownLatch(1);
        AtomicReference<String> r=new AtomicReference<>();
        runOnMainSync(()->w.evaluateJavascript(js,v->{r.set(v);l.countDown();}));
        req(l.await(15,TimeUnit.SECONDS),"Actual WebView evaluation timeout");
        return new JSONTokener(r.get()==null?"null":r.get()).nextValue();
    }
    private void until(String js,long ms)throws Exception{
        long deadline=SystemClock.uptimeMillis()+ms;
        while(SystemClock.uptimeMillis()<deadline){
            if(Boolean.TRUE.equals(eval("Boolean("+js+")")))return;
            Thread.sleep(60);
        }
        throw new AssertionError("Timed out "+js+" pads="+eval("JSON.stringify(window.ArenaNativeGamepad?.getGamepads())"));
    }
    private void checkpoint(String s){
        Bundle b=new Bundle();b.putString("stream","\nCHECKPOINT "+s+"\n");sendStatus(1,b);
    }
    private boolean key(int device,int code,int action,int source,int repeat)throws Exception{
        long now=SystemClock.uptimeMillis();
        KeyEvent e=new KeyEvent(now,now,action,code,repeat,0,device,0,0,source);
        AtomicReference<Boolean> consumed=new AtomicReference<>();
        runOnMainSync(()->consumed.set(a.dispatchKeyEvent(e)));
        return Boolean.TRUE.equals(consumed.get());
    }
    private void down(int device,int code,int source)throws Exception{
        req(key(device,code,KeyEvent.ACTION_DOWN,source,0),"native button down not consumed "+code);
    }
    private void up(int device,int code,int source)throws Exception{
        req(key(device,code,KeyEvent.ACTION_UP,source,0),"native button up not consumed "+code);
    }
    private void press(int device,int code,int source)throws Exception{
        down(device,code,source);Thread.sleep(125);up(device,code,source);Thread.sleep(130);
    }
    private void motion(int device,float x,float y,float rx,float ry,float hx,float hy,float lt,float rt)throws Exception{
        MotionEvent.PointerProperties p=new MotionEvent.PointerProperties();
        p.id=0;p.toolType=MotionEvent.TOOL_TYPE_UNKNOWN;
        MotionEvent.PointerCoords c=new MotionEvent.PointerCoords();
        c.x=x;c.y=y;c.setAxisValue(MotionEvent.AXIS_Z,rx);c.setAxisValue(MotionEvent.AXIS_RZ,ry);
        c.setAxisValue(MotionEvent.AXIS_HAT_X,hx);c.setAxisValue(MotionEvent.AXIS_HAT_Y,hy);
        c.setAxisValue(MotionEvent.AXIS_LTRIGGER,lt);c.setAxisValue(MotionEvent.AXIS_RTRIGGER,rt);
        long now=SystemClock.uptimeMillis();
        MotionEvent e=MotionEvent.obtain(now,now,MotionEvent.ACTION_MOVE,1,new MotionEvent.PointerProperties[]{p},new MotionEvent.PointerCoords[]{c},0,0,1f,1f,device,0,InputDevice.SOURCE_JOYSTICK,0);
        AtomicReference<Boolean> consumed=new AtomicReference<>();
        runOnMainSync(()->consumed.set(a.dispatchGenericMotionEvent(e)));
        e.recycle();req(Boolean.TRUE.equals(consumed.get()),"native joystick motion not consumed");
    }
    @Override public void onStart(){
        Bundle out=new Bundle();
        try{
            Context c=getTargetContext();
            PackageInfo info=c.getPackageManager().getPackageInfo(c.getPackageName(),0);
            req("com.fatihkoc.arena.mobile.test".equals(c.getPackageName())&&info.getLongVersionCode()==1481&&"1.0.320".equals(info.versionName),"wrong Test320 package/version");
            int physical=0;
            for(int id:InputDevice.getDeviceIds()){
                InputDevice d=InputDevice.getDevice(id);
                if(d!=null&&(d.supportsSource(InputDevice.SOURCE_GAMEPAD)||d.supportsSource(InputDevice.SOURCE_JOYSTICK)))physical++;
            }
            Intent intent=new Intent(Intent.ACTION_MAIN);
            intent.setClassName(c.getPackageName(),"com.fatihkoc.arena.mobile.MainActivity");
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            a=startActivitySync(intent);
            Object bridge=a.getClass().getMethod("getBridge").invoke(a);
            w=(WebView)bridge.getClass().getMethod("getWebView").invoke(bridge);
            until("document.readyState==='complete'&&window.ArenaNativeGamepad&&window.ArenaGamepad&&window.ArenaHub&&window.ArenaOyunGiris&&document.querySelector('.az-izgara')",90000);
            req(a.hasWindowFocus(),"activity lacks focus");
            // Fresh independent process: actual WebView focus and a neutral
            // physical-like controller, no temporary transport-test layer.
            runOnMainSync(()->{w.requestFocus();});
            eval("window.__nativePad=(id)=>ArenaNativeGamepad.getGamepads().find(p=>p.id==='Android controller '+id);true");
            motion(ONE,0,0,0,0,0,0,0,0);
            until("ArenaNativeGamepad.isNative()&&__nativePad(10001)&&!document.hidden",6000);
            // End-to-end user entry: choose Bilardo tile in actual catalog, use
            // native controller A to activate the real focused game card and play.
            eval("(()=>{ArenaHub.goHome();const e=document.querySelector('.az-izgara [data-az-oyun=bilardo]');if(!e)return false;const i=Array.from(e.parentNode.parentNode.children).indexOf(e.parentNode);if(i>0)document.querySelector('[data-az-iz='+String.fromCharCode(34)+i+String.fromCharCode(34)+']')?.click();return true})()");
            until("(()=>{let e=document.querySelector('.az-izgara [data-az-oyun=bilardo]');if(!e)return false;let r=e.getBoundingClientRect();return r.width>0&&r.left>=0&&r.right<=innerWidth+2})()",10000);
            eval("(()=>{let e=document.querySelector('.az-izgara [data-az-oyun=bilardo]');document.querySelector('.gp-odak')?.classList.remove('gp-odak');e.scrollIntoView({block:'nearest',inline:'nearest'});e.focus({preventScroll:true});return true})()");
            until("document.activeElement?.matches('.az-izgara [data-az-oyun=bilardo]')&&ArenaGamepad.adaylar().includes(document.activeElement)",6000);
            checkpoint("Actual visible focused Bilardo card "+eval("JSON.stringify({active:document.activeElement.outerHTML.slice(0,180),hidden:document.hidden,focus:document.hasFocus(),top:document.elementFromPoint(innerWidth/2,innerHeight/2)?.outerHTML.slice(0,100)})"));
            down(ONE,KeyEvent.KEYCODE_BUTTON_A,InputDevice.SOURCE_GAMEPAD);
            until("__nativePad(10001).buttons[0].pressed",3000);
            Thread.sleep(250);up(ONE,KeyEvent.KEYCODE_BUTTON_A,InputDevice.SOURCE_GAMEPAD);Thread.sleep(180);
            checkpoint("Native A event delivered; UI after A "+eval("JSON.stringify({intro: ArenaOyunGiris.acik(),active:document.activeElement?.outerHTML.slice(0,180),focus:document.querySelector('.gp-odak')?.outerHTML.slice(0,180),hidden:document.hidden,home:document.documentElement.className,visible:!!document.querySelector('#ogEkran.ac')})"));
            until("ArenaOyunGiris.acik()&&document.querySelector('#ogEkran')?.textContent.includes('Bilardo')",6000);
            eval("document.querySelector('#ogEkran [data-og=oyna]').focus();true");
            press(ONE,KeyEvent.KEYCODE_BUTTON_A,InputDevice.SOURCE_GAMEPAD);
            until("ArenaBilardoDurum()?.durum==='nisan'&&innerWidth>innerHeight",23000);
            checkpoint("Real Android A button activates focused Bilardo catalog card, then Hemen Oyna and ten-second bot entry");
            // Controller code reaches actual game action, not just a callback.
            Thread.sleep(400);
            press(ONE,KeyEvent.KEYCODE_BUTTON_X,InputDevice.SOURCE_GAMEPAD);
            until("!!document.querySelector('.blx-spt')",5000);
            double before=((Number)eval("ArenaBilardoDurum().falso[0]")).doubleValue();
            press(ONE,KeyEvent.KEYCODE_DPAD_RIGHT,InputDevice.SOURCE_GAMEPAD);
            until("ArenaBilardoDurum().falso[0]>"+before,5000);
            press(ONE,KeyEvent.KEYCODE_BUTTON_B,InputDevice.SOURCE_GAMEPAD);
            until("!document.querySelector('.blx-spt')",5000);
            double pow=((Number)eval("ArenaBilardoDurum().guc")).doubleValue();
            press(ONE,KeyEvent.KEYCODE_BUTTON_R1,InputDevice.SOURCE_GAMEPAD);
            until("ArenaBilardoDurum().guc>"+pow,5000);
            down(ONE,KeyEvent.KEYCODE_BUTTON_A,InputDevice.SOURCE_GAMEPAD);
            until("ArenaBilardoDurum()?.durum==='vurus'||ArenaBilardoDurum()?.durum==='hareket'",5000);
            up(ONE,KeyEvent.KEYCODE_BUTTON_A,InputDevice.SOURCE_GAMEPAD);
            until("ArenaBilardoDurum()?.durum==='hareket'&&ArenaBilardoDurum().top.some(b=>Math.abs(b.vx)+Math.abs(b.vy)>0)",7000);
            checkpoint("Actual Android native X opens Bilardo spin, DPAD moves contact point, B closes, R1 increases shot power, A fires physical simulated cue ball");
            sendKeyDownUpSync(KeyEvent.KEYCODE_BACK);
            until("!ArenaBilardoDurum()&&innerWidth<innerHeight&&ArenaOrientation.desired()==='portrait'",17000);
            checkpoint("System hardware Back remains available and restores portrait after gamepad play");
            out.putString("stream","\nPASS Test320 native Android actual gamepad catalog and Bilardo controls; physical USB/Bluetooth hardware not asserted.\n");
            finish(Activity.RESULT_OK,out);
        }catch(Throwable e){
            out.putString("stream","\nFAIL Test320 native gamepad "+e+"\n");
            finish(Activity.RESULT_CANCELED,out);
        }
    }
}
