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
public final class NativeGamepad320Instrumentation extends Instrumentation {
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
            // Block generic menu actions only while exhaustively checking the raw
            // transport mappings. No stubs of the native callback or gamepad API.
            eval("(()=>{const e=document.createElement('div');e.id='gp-test-block';e.setAttribute('data-arena-iframe','fixture');e.hidden=true;document.body.appendChild(e);window.__nativePad=(id)=>ArenaNativeGamepad.getGamepads().find(p=>p.id==='Android controller '+id);return true})()");
            motion(ONE,0,0,0,0,0,0,0,0);motion(TWO,0,0,0,0,0,0,0,0);
            until("ArenaNativeGamepad.isNative()&&__nativePad(10001)&&__nativePad(10002)&&__nativePad(10001).index!==__nativePad(10002).index",6000);
            checkpoint("Actual native synthetic joystick devices 10001 and 10002 have distinct JS indexes; physical-enumerated="+physical);
            int[] codes={
                KeyEvent.KEYCODE_BUTTON_A,KeyEvent.KEYCODE_BUTTON_B,KeyEvent.KEYCODE_BUTTON_X,KeyEvent.KEYCODE_BUTTON_Y,
                KeyEvent.KEYCODE_BUTTON_L1,KeyEvent.KEYCODE_BUTTON_R1,KeyEvent.KEYCODE_BUTTON_L2,KeyEvent.KEYCODE_BUTTON_R2,
                KeyEvent.KEYCODE_BUTTON_SELECT,KeyEvent.KEYCODE_BUTTON_START,KeyEvent.KEYCODE_BUTTON_THUMBL,KeyEvent.KEYCODE_BUTTON_THUMBR,
                KeyEvent.KEYCODE_DPAD_UP,KeyEvent.KEYCODE_DPAD_DOWN,KeyEvent.KEYCODE_DPAD_LEFT,KeyEvent.KEYCODE_DPAD_RIGHT,KeyEvent.KEYCODE_BUTTON_MODE
            };
            for(int i=0;i<codes.length;i++){
                down(ONE,codes[i],InputDevice.SOURCE_GAMEPAD);
                until("__nativePad(10001).buttons["+i+"].pressed&&!__nativePad(10002).buttons["+i+"].pressed",2500);
                up(ONE,codes[i],InputDevice.SOURCE_GAMEPAD);
                until("!__nativePad(10001).buttons["+i+"].pressed",2500);
            }
            checkpoint("Actual Android SOURCE_GAMEPAD A/B/X/Y, L1/R1/L2/R2, Select/Start, thumb clicks, four DPAD directions and Mode down/up mapped 17/17 independently");
            // A real composite USB HID can issue standard BUTTON_* KeyEvents
            // under SOURCE_KEYBOARD while its axes arrive under SOURCE_JOYSTICK.
            down(ONE,KeyEvent.KEYCODE_BUTTON_A,InputDevice.SOURCE_KEYBOARD);
            down(TWO,KeyEvent.KEYCODE_BUTTON_X,InputDevice.SOURCE_GAMEPAD);
            until("__nativePad(10001).buttons[0].pressed&&!__nativePad(10001).buttons[2].pressed&&__nativePad(10002).buttons[2].pressed&&!__nativePad(10002).buttons[0].pressed",3000);
            req(key(ONE,KeyEvent.KEYCODE_BUTTON_A,KeyEvent.ACTION_DOWN,InputDevice.SOURCE_KEYBOARD,1),"repeat not consumed");
            up(ONE,KeyEvent.KEYCODE_BUTTON_A,InputDevice.SOURCE_KEYBOARD);
            until("!__nativePad(10001).buttons[0].pressed&&__nativePad(10002).buttons[2].pressed",3000);
            up(TWO,KeyEvent.KEYCODE_BUTTON_X,InputDevice.SOURCE_GAMEPAD);
            motion(ONE,-.6f,-.4f,.3f,-.2f,-1,0,.8f,0);
            motion(TWO,.7f,.45f,-.2f,.3f,1,1,0,.75f);
            until("__nativePad(10001).axes[0]<-.55&&__nativePad(10001).axes[2]>.25&&__nativePad(10001).buttons[14].pressed&&__nativePad(10001).buttons[6].value>.7&&!__nativePad(10001).buttons[7].pressed&&__nativePad(10002).axes[0]>.6&&__nativePad(10002).buttons[15].pressed&&__nativePad(10002).buttons[13].pressed&&__nativePad(10002).buttons[7].value>.7&&!__nativePad(10002).buttons[6].pressed",4000);
            checkpoint("Actual composite KEYBOARD-source controller canonical A; two native devices independent buttons, four axes, analog triggers and HAT directions");
            // Normal keyboard and remote DPAD are not fed into the native pads.
            Object prior=eval("JSON.stringify(ArenaNativeGamepad.lastEvent())");
            key(7777,KeyEvent.KEYCODE_A,KeyEvent.ACTION_DOWN,InputDevice.SOURCE_KEYBOARD,0);
            key(7777,KeyEvent.KEYCODE_A,KeyEvent.ACTION_UP,InputDevice.SOURCE_KEYBOARD,0);
            key(7777,KeyEvent.KEYCODE_DPAD_CENTER,KeyEvent.ACTION_DOWN,InputDevice.SOURCE_DPAD,0);
            key(7777,KeyEvent.KEYCODE_DPAD_CENTER,KeyEvent.ACTION_UP,InputDevice.SOURCE_DPAD,0);
            Thread.sleep(200);
            req(prior.equals(eval("JSON.stringify(ArenaNativeGamepad.lastEvent())")),"ordinary keyboard or TV remote incorrectly published as a controller");
            req(Boolean.TRUE.equals(eval("!__nativePad(7777)")),"ordinary keyboard created a controller");
            // Exercise the actual Activity's focus callback (simulated loss/gain).
            runOnMainSync(()->{a.onWindowFocusChanged(false);a.onWindowFocusChanged(true);});
            until("[__nativePad(10001),__nativePad(10002)].every(p=>p.axes.every(v=>v===0)&&p.buttons.every(v=>!v.pressed))",4000);
            // Input-device removal is an explicit listener callback simulation,
            // not a claim of a disconnected hardware dongle.
            Class<?> nativeClass=c.getClassLoader().loadClass("com.fatihkoc.arena.mobile.ArenaNativePadBridge");
            Field field=nativeClass.getDeclaredField("instance");field.setAccessible(true);
            Object obj=field.get(null);
            req(obj instanceof android.hardware.input.InputManager.InputDeviceListener,"native listener missing");
            runOnMainSync(()->((android.hardware.input.InputManager.InputDeviceListener)obj).onInputDeviceRemoved(TWO));
            until("!!__nativePad(10001)&&!__nativePad(10002)",3000);
            checkpoint("Actual keyboard/TV remote passthrough, native focus loss neutralizes all controls, simulated device removal clears only that device");
            // End-to-end user entry: choose Bilardo tile in actual catalog, use
            // native controller A to activate the real focused game card and play.
            eval("(()=>{document.querySelector('#gp-test-block').remove();ArenaHub.goHome();const e=document.querySelector('.az-izgara [data-az-oyun=bilardo]');if(!e)return false;const i=Array.from(e.parentNode.parentNode.children).indexOf(e.parentNode);if(i>0)document.querySelector('[data-az-iz='+String.fromCharCode(34)+i+String.fromCharCode(34)+']')?.click();return true})()");
            until("(()=>{let e=document.querySelector('.az-izgara [data-az-oyun=bilardo]');if(!e)return false;let r=e.getBoundingClientRect();return r.width>0&&r.left>=0&&r.right<=innerWidth+2})()",10000);
            eval("document.querySelector('.az-izgara [data-az-oyun=bilardo]').focus();true");
            Thread.sleep(250);press(ONE,KeyEvent.KEYCODE_BUTTON_A,InputDevice.SOURCE_GAMEPAD);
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
            out.putString("stream","\nPASS Test320 native Android synthesized gamepad KeyEvent/MotionEvent, 17 button mappings, keyboard hybrid, two controller separation, game entry and real Bilardo controls; physical USB/Bluetooth hardware not asserted.\n");
            finish(Activity.RESULT_OK,out);
        }catch(Throwable e){
            out.putString("stream","\nFAIL Test320 native gamepad "+e+"\n");
            finish(Activity.RESULT_CANCELED,out);
        }
    }
}
