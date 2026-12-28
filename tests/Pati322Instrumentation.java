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
public final class Pati322Instrumentation extends Instrumentation {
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
    private void openPati(String layout)throws Exception{
        eval("(()=>{let k=JSON.parse(localStorage.getItem('arena_super_pati')||'{}');k.ayar={...k.ayar,kolDuzen:'"+layout+"'};localStorage.setItem('arena_super_pati',JSON.stringify(k));ArenaHub.launchGame('superPati');return true})()");
        until("window.__pati?.()&&__pati().durum().menu==='ana'&&innerWidth>innerHeight",20000);
        Thread.sleep(400);press(ONE,KeyEvent.KEYCODE_BUTTON_A,InputDevice.SOURCE_GAMEPAD);
        until("__pati()?.durum().durum==='oyun'&&__pati().oyuncu()?.yer===true",12000);
        req(Boolean.TRUE.equals(eval("__pati().ayar().kolDuzen==='"+layout+"'")),"saved layout not honored");
    }
    private void closePati()throws Exception{
        eval("ArenaTankBattleCity.kapat();true");until("!document.querySelector('#arenaIframeLayer')&&innerWidth<innerHeight",18000);
    }
    private void check(int code,int source,boolean jump,boolean run,String label)throws Exception{
        until("__pati()?.oyuncu()?.yer===true&&!__pati().oyuncu().zipBasili&&__pati().oyuncu().coyote>0&&!__pati().kolD.zipla&&!__pati().kolD.kos",12000);double y=((Number)eval("__pati().oyuncu().y")).doubleValue();
        down(ONE,code,source);
        until("!!__pati().kolD.zipla==="+jump+"&&!!__pati().kolD.kos==="+run,5000);
        if(jump)until("__pati().oyuncu().y<"+(y-2),4000);
        else {Thread.sleep(150);req(Boolean.TRUE.equals(eval("__pati().oyuncu().y>="+(y-1)+"&&!__pati().kolD.zipla")),"run incorrectly jumps "+label);}
        up(ONE,code,source);until("!__pati().kolD.zipla&&!__pati().kolD.kos",5000);checkpoint("Actual Android Pati "+label+" jump="+jump+" run="+run);
    }
    @Override public void onStart(){
        Bundle out=new Bundle();
        try{
            Context c=getTargetContext();PackageInfo info=c.getPackageManager().getPackageInfo(c.getPackageName(),0);
            req("com.fatihkoc.arena.mobile.test".equals(c.getPackageName())&&info.getLongVersionCode()==1483&&"1.0.322".equals(info.versionName),"wrong Test322 package/version");
            int physical=0;for(int id:InputDevice.getDeviceIds()){InputDevice d=InputDevice.getDevice(id);if(d!=null&&(d.supportsSource(InputDevice.SOURCE_GAMEPAD)||d.supportsSource(InputDevice.SOURCE_JOYSTICK)))physical++;}
            Intent intent=new Intent(Intent.ACTION_MAIN);intent.setClassName(c.getPackageName(),"com.fatihkoc.arena.mobile.MainActivity");intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);a=startActivitySync(intent);
            Object bridge=a.getClass().getMethod("getBridge").invoke(a);w=(WebView)bridge.getClass().getMethod("getWebView").invoke(bridge);
            until("document.readyState==='complete'&&window.ArenaNativeGamepad&&window.ArenaHub&&document.querySelector('.az-izgara')",90000);
            runOnMainSync(()->w.requestFocus());
            eval("window.__pati=()=>document.querySelector('#arenaIframeLayer iframe')?.contentWindow?.SuperPati;window.__patiFrame=()=>document.querySelector('#arenaIframeLayer iframe')?.contentWindow;window.__patiChild=(i)=>__patiFrame()?.document.querySelectorAll('.duo-frame')[i]?.contentWindow?.SuperPati;true");
            motion(ONE,0,0,0,0,0,0,0,0);until("ArenaNativeGamepad.isNative()&&ArenaNativeGamepad.getGamepads().length===1",6000);
            openPati("A");
            check(KeyEvent.KEYCODE_BUTTON_X,InputDevice.SOURCE_GAMEPAD,true,false,"standard X");
            check(KeyEvent.KEYCODE_BUTTON_Y,InputDevice.SOURCE_GAMEPAD,true,false,"standard Y");
            check(KeyEvent.KEYCODE_BUTTON_X,InputDevice.SOURCE_KEYBOARD,true,false,"hybrid KEYBOARD-source X");
            check(KeyEvent.KEYCODE_BUTTON_Y,InputDevice.SOURCE_KEYBOARD,true,false,"hybrid KEYBOARD-source Y");
            check(KeyEvent.KEYCODE_BUTTON_A,InputDevice.SOURCE_GAMEPAD,true,false,"saved A layout A");
            check(KeyEvent.KEYCODE_BUTTON_B,InputDevice.SOURCE_GAMEPAD,false,true,"saved A layout B");
            check(KeyEvent.KEYCODE_BUTTON_R1,InputDevice.SOURCE_GAMEPAD,false,true,"R1 run");
            down(ONE,KeyEvent.KEYCODE_BUTTON_X,InputDevice.SOURCE_GAMEPAD);down(ONE,KeyEvent.KEYCODE_BUTTON_Y,InputDevice.SOURCE_GAMEPAD);
            until("__pati().kolD.zipla&&!__pati().kolD.kos",5000);up(ONE,KeyEvent.KEYCODE_BUTTON_X,InputDevice.SOURCE_GAMEPAD);
            until("__pati().kolD.zipla&&!__pati().kolD.kos",5000);up(ONE,KeyEvent.KEYCODE_BUTTON_Y,InputDevice.SOURCE_GAMEPAD);until("!__pati().kolD.zipla",5000);checkpoint("Held X+Y independently release without stuck actions");closePati();
            openPati("B");
            check(KeyEvent.KEYCODE_BUTTON_X,InputDevice.SOURCE_GAMEPAD,true,false,"saved B layout X");
            check(KeyEvent.KEYCODE_BUTTON_Y,InputDevice.SOURCE_GAMEPAD,true,false,"saved B layout Y");
            check(KeyEvent.KEYCODE_BUTTON_B,InputDevice.SOURCE_GAMEPAD,true,false,"saved B layout B");
            check(KeyEvent.KEYCODE_BUTTON_A,InputDevice.SOURCE_GAMEPAD,false,true,"saved B layout A");
            closePati();
            motion(TWO,0,0,0,0,0,0,0,0);until("ArenaNativeGamepad.getGamepads().length===2",5000);
            eval("(()=>{let k=JSON.parse(localStorage.getItem('arena_super_pati')||'{}');k.ayar={...k.ayar,kolDuzen:'A'};localStorage.setItem('arena_super_pati',JSON.stringify(k));ArenaTankBattleCity.acLocal('superPati');return true})()");
            until("__patiFrame()?.ArenaPatiDuo?.state()?.states.every(p=>p.ready)",15000);press(ONE,KeyEvent.KEYCODE_BUTTON_START,InputDevice.SOURCE_GAMEPAD);
            until("__patiFrame()?.ArenaPatiDuo?.state()?.phase==='playing'&&__patiChild(0)?.oyuncu()&&__patiChild(1)?.oyuncu()",25000);
            down(ONE,KeyEvent.KEYCODE_BUTTON_X,InputDevice.SOURCE_GAMEPAD);until("__patiChild(0).kolD.zipla&&!__patiChild(0).kolD.kos&&!__patiChild(1).kolD.zipla&&!__patiChild(1).kolD.kos",5000);up(ONE,KeyEvent.KEYCODE_BUTTON_X,InputDevice.SOURCE_GAMEPAD);
            down(TWO,KeyEvent.KEYCODE_BUTTON_Y,InputDevice.SOURCE_KEYBOARD);until("__patiChild(1).kolD.zipla&&!__patiChild(1).kolD.kos&&!__patiChild(0).kolD.zipla&&!__patiChild(0).kolD.kos",5000);up(TWO,KeyEvent.KEYCODE_BUTTON_Y,InputDevice.SOURCE_KEYBOARD);
            down(TWO,KeyEvent.KEYCODE_BUTTON_B,InputDevice.SOURCE_GAMEPAD);until("__patiChild(1).kolD.kos&&!__patiChild(1).kolD.zipla&&!__patiChild(0).kolD.kos",5000);up(TWO,KeyEvent.KEYCODE_BUTTON_B,InputDevice.SOURCE_GAMEPAD);
            checkpoint("Actual Android 2 device Gamepad Plus P1 X and P2 hybrid Y jump only own engine, P2 B run only");
            closePati();
            out.putString("stream","\nPASS Test322 actual Android native Pati standard/hybrid X/Y jump, separate A/B layouts, two gamepads. Physical controller enumerated="+physical+"; owner hardware not asserted.\n");finish(Activity.RESULT_OK,out);
        }catch(Throwable e){out.putString("stream","\nFAIL Test322 Pati native "+e+"\n");finish(Activity.RESULT_CANCELED,out);}
    }
}
