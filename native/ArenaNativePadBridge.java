package com.fatihkoc.arena.mobile;

import android.app.Activity;
import android.content.Context;
import android.hardware.input.InputManager;
import android.os.Handler;
import android.os.Looper;
import android.webkit.ValueCallback;
import android.view.InputDevice;
import android.view.KeyEvent;
import android.view.MotionEvent;
import android.webkit.WebView;
import org.json.JSONArray;
import org.json.JSONObject;
import java.lang.ref.WeakReference;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Arrays;

/**
 * Android's WebView can see joystick axes while controller KEYCODE_BUTTON_* events
 * are delivered through Activity rather than Gamepad API. Feed both transports
 * through one standard-shaped, per Android-device snapshot. No global key remap.
 */
public final class ArenaNativePadBridge implements InputManager.InputDeviceListener {
    private static ArenaNativePadBridge instance;
    private final WeakReference<Activity> owner;
    private final WeakReference<WebView> web;
    private final InputManager input;
    private final Map<Integer, Pad> pads = new LinkedHashMap<>();
    private boolean focused = true;
    private static final int SIZE = 17;

    private static final class Pad {
        final int id;
        String name;
        final boolean[] digital = new boolean[SIZE];
        final double[] axes = new double[4];
        double leftTrigger, rightTrigger, hatX, hatY;
        String last;
        Pad(int id,String name){this.id=id;this.name=name;}
        void clear() {
            Arrays.fill(digital,false); Arrays.fill(axes,0d);
            leftTrigger=rightTrigger=hatX=hatY=0d;
        }
        double button(int i) {
            double b=digital[i]?1d:0d;
            switch(i){
                case 6:return Math.max(b,leftTrigger);
                case 7:return Math.max(b,rightTrigger);
                case 12:return Math.max(b,hatY<-.5?1d:0d);
                case 13:return Math.max(b,hatY>.5?1d:0d);
                case 14:return Math.max(b,hatX<-.5?1d:0d);
                case 15:return Math.max(b,hatX>.5?1d:0d);
                default:return b;
            }
        }
    }

    public static void attach(Activity a,WebView w) {
        if(a==null||w==null)return;
        try {
            if(instance!=null) instance.dispose();
            instance=new ArenaNativePadBridge(a,w);
        } catch(RuntimeException ignored) { instance=null; }
    }
    private ArenaNativePadBridge(Activity a,WebView w) {
        owner=new WeakReference<>(a);web=new WeakReference<>(w);
        input=(InputManager)a.getSystemService(Context.INPUT_SERVICE);
        if(input!=null){
            input.registerInputDeviceListener(this,new Handler(Looper.getMainLooper()));
            for(int id:input.getInputDeviceIds())onInputDeviceAdded(id);
        }
        publishWhenReady(0);
    }
    // Activity starts before the local application scripts. Retry only while the
    // callback is not present, then publish every connected native identity neutral.
    private void publishWhenReady(final int attempt){
        if(attempt>=90)return;
        final ArenaNativePadBridge self=this;
        final WebView w=web.get();
        if(w==null)return;
        w.postDelayed(new Runnable(){@Override public void run(){
            if(instance!=self||web.get()==null)return;
            w.evaluateJavascript("!!window.ArenaNativeGamepad&&typeof window.ArenaNativeGamepad.update==='function'",new ValueCallback<String>(){
                @Override public void onReceiveValue(String value){
                    if(instance!=self)return;
                    if("true".equals(value)){
                        for(Pad p:pads.values())emit(p,true,true);
                    }else publishWhenReady(attempt+1);
                }
            });
        }},attempt==0?350L:1000L);
    }
    public static void detach(Activity a) {
        if(instance!=null&&instance.owner.get()==a){instance.dispose();instance=null;}
    }
    private void dispose(){
        if(input!=null)input.unregisterInputDeviceListener(this);
        for(Pad p:pads.values()){p.clear();emit(p,false,true);}
        pads.clear();
    }
    public static void focus(Activity a,boolean hasFocus) {
        ArenaNativePadBridge b=instance;
        if(b==null||b.owner.get()!=a)return;
        b.focused=hasFocus;
        // A release can be delivered to a system dialog or launcher instead of us.
        // Clear rather than leaving a button/trigger held when the user comes back.
        if(!hasFocus)for(Pad p:b.pads.values()){p.clear();b.emit(p,true,true);}
        else for(Pad p:b.pads.values())b.emit(p,true,true);
    }
    private static boolean has(int source,int mask){return (source&mask)==mask;}
    private static boolean gameSource(int source){
        return has(source,InputDevice.SOURCE_GAMEPAD)||has(source,InputDevice.SOURCE_JOYSTICK);
    }
    private static boolean gameDevice(InputDevice d){
        return d!=null&&gameSource(d.getSources());
    }
    private static String label(InputDevice d,int id){
        return d!=null&&d.getName()!=null?d.getName():"Android controller "+id;
    }
    private Pad pad(int id,InputDevice d) {
        Pad p=pads.get(id);
        if(p==null){p=new Pad(id,label(d,id));pads.put(id,p);}
        return p;
    }
    @Override public void onInputDeviceAdded(int id){
        InputDevice d=input==null?null:input.getInputDevice(id);
        if(gameDevice(d)){
            Pad p=pad(id,d);
            emit(p,true,true);
        }
    }
    @Override public void onInputDeviceChanged(int id){
        InputDevice d=input==null?null:input.getInputDevice(id);
        if(!gameDevice(d)){onInputDeviceRemoved(id);return;}
        Pad p=pad(id,d);p.name=label(d,id);emit(p,true,true);
    }
    @Override public void onInputDeviceRemoved(int id){
        Pad p=pads.remove(id);
        if(p!=null){p.clear();emit(p,false,true);}
    }

    static int standardButton(int key){
        switch(key){
            case KeyEvent.KEYCODE_BUTTON_A:case KeyEvent.KEYCODE_BUTTON_1:case KeyEvent.KEYCODE_DPAD_CENTER:return 0;
            case KeyEvent.KEYCODE_BUTTON_B:case KeyEvent.KEYCODE_BUTTON_2:return 1;
            case KeyEvent.KEYCODE_BUTTON_X:case KeyEvent.KEYCODE_BUTTON_3:return 2;
            case KeyEvent.KEYCODE_BUTTON_Y:case KeyEvent.KEYCODE_BUTTON_4:return 3;
            case KeyEvent.KEYCODE_BUTTON_L1:case KeyEvent.KEYCODE_BUTTON_5:return 4;
            case KeyEvent.KEYCODE_BUTTON_R1:case KeyEvent.KEYCODE_BUTTON_6:return 5;
            case KeyEvent.KEYCODE_BUTTON_L2:case KeyEvent.KEYCODE_BUTTON_7:return 6;
            case KeyEvent.KEYCODE_BUTTON_R2:case KeyEvent.KEYCODE_BUTTON_8:return 7;
            case KeyEvent.KEYCODE_BUTTON_SELECT:case KeyEvent.KEYCODE_BUTTON_9:return 8;
            case KeyEvent.KEYCODE_BUTTON_START:case KeyEvent.KEYCODE_BUTTON_10:return 9;
            case KeyEvent.KEYCODE_BUTTON_THUMBL:case KeyEvent.KEYCODE_BUTTON_11:return 10;
            case KeyEvent.KEYCODE_BUTTON_THUMBR:case KeyEvent.KEYCODE_BUTTON_12:return 11;
            case KeyEvent.KEYCODE_DPAD_UP:return 12;
            case KeyEvent.KEYCODE_DPAD_DOWN:return 13;
            case KeyEvent.KEYCODE_DPAD_LEFT:return 14;
            case KeyEvent.KEYCODE_DPAD_RIGHT:return 15;
            case KeyEvent.KEYCODE_BUTTON_MODE:return 16;
            // Do not consume unidentified buttons, OS BACK or HOME.
            default:return -1;
        }
    }
    public static boolean key(Activity a,KeyEvent event){
        ArenaNativePadBridge b=instance;
        if(b==null||b.owner.get()!=a||event==null)return false;
        try{return b.onKey(event);}catch(RuntimeException ignored){return false;}
    }
    private boolean onKey(KeyEvent e){
        int index=standardButton(e.getKeyCode());
        if(index<0||e.getDeviceId()<0)return false;
        InputDevice d=e.getDevice();
        // A plain DPAD remote/keyboard must keep Android's normal navigation.
        // Physical composite pads may report button keys under SOURCE_KEYBOARD.
        boolean explicitControllerButton=KeyEvent.isGamepadButton(e.getKeyCode());
        if(!gameSource(e.getSource())&&!gameDevice(d)&&!explicitControllerButton)return false;
        int action=e.getAction();
        if(action!=KeyEvent.ACTION_DOWN&&action!=KeyEvent.ACTION_UP)return false;
        if(!focused)return false;
        Pad p=pad(e.getDeviceId(),d);
        boolean down=action==KeyEvent.ACTION_DOWN;
        if(p.digital[index]!=down||p.last==null){p.digital[index]=down;emit(p,true,false);}
        // Consume the duplicate WebView KeyEvent only for recognized controller
        // buttons. System Back, Home, media keys and ordinary TV dpad pass through.
        return true;
    }
    public static boolean motion(Activity a,MotionEvent event){
        ArenaNativePadBridge b=instance;
        if(b==null||b.owner.get()!=a||event==null)return false;
        try{return b.onMotion(event);}catch(RuntimeException ignored){return false;}
    }
    private static InputDevice.MotionRange range(InputDevice d,int source,int axis){
        if(d==null)return null;
        InputDevice.MotionRange r=d.getMotionRange(axis,source);
        return r!=null?r:d.getMotionRange(axis);
    }
    private static double clamp(double n,double lo,double hi){
        return Double.isFinite(n)?Math.max(lo,Math.min(hi,n)):0d;
    }
    private static double centered(MotionEvent e,InputDevice d,int axis){
        double v=e.getAxisValue(axis);
        InputDevice.MotionRange r=range(d,e.getSource(),axis);
        if(r==null)return clamp(v,-1d,1d);
        double center=(r.getMin()+r.getMax())/2d;
        double span=v>=center?r.getMax()-center:center-r.getMin();
        double n=Math.abs(v-center)<=r.getFlat()?0d:(span>0?(v-center)/span:0d);
        return clamp(n,-1d,1d);
    }
    private static double trigger(MotionEvent e,InputDevice d,int axis){
        double v=e.getAxisValue(axis);
        InputDevice.MotionRange r=range(d,e.getSource(),axis);
        if(r==null)return clamp(v,0d,1d);
        double span=r.getMax()-r.getMin();
        return span>0?clamp((v-r.getMin())/span,0d,1d):0d;
    }
    private static int choice(MotionEvent e,InputDevice d,int preferred,int legacy){
        return range(d,e.getSource(),preferred)!=null?preferred:legacy;
    }
    private boolean onMotion(MotionEvent e){
        if(e.getDeviceId()<0||!has(e.getSource(),InputDevice.SOURCE_JOYSTICK)||!focused)return false;
        if(e.getActionMasked()!=MotionEvent.ACTION_MOVE)return false;
        final InputDevice d=e.getDevice();
        Pad p=pad(e.getDeviceId(),d);
        p.axes[0]=centered(e,d,MotionEvent.AXIS_X);p.axes[1]=centered(e,d,MotionEvent.AXIS_Y);
        p.axes[2]=centered(e,d,choice(e,d,MotionEvent.AXIS_RX,MotionEvent.AXIS_Z));
        p.axes[3]=centered(e,d,choice(e,d,MotionEvent.AXIS_RY,MotionEvent.AXIS_RZ));
        p.hatX=centered(e,d,MotionEvent.AXIS_HAT_X);p.hatY=centered(e,d,MotionEvent.AXIS_HAT_Y);
        p.leftTrigger=Math.max(trigger(e,d,MotionEvent.AXIS_LTRIGGER),trigger(e,d,MotionEvent.AXIS_BRAKE));
        p.rightTrigger=Math.max(trigger(e,d,MotionEvent.AXIS_RTRIGGER),trigger(e,d,MotionEvent.AXIS_GAS));
        emit(p,true,false);return true;
    }
    private void emit(Pad p,boolean connected,boolean force){
        WebView w=web.get();if(w==null)return;
        try {
            JSONArray buttons=new JSONArray(),axes=new JSONArray();
            for(int i=0;i<SIZE;i++)buttons.put(p.button(i));
            for(double n:p.axes)axes.put(n);
            JSONObject value=new JSONObject();
            value.put("id",p.id);value.put("name",p.name);value.put("connected",connected);
            value.put("buttons",buttons);value.put("axes",axes);
            String json=value.toString();
            if(!force&&json.equals(p.last))return;
            p.last=json;
            w.evaluateJavascript("window.ArenaNativeGamepad&&window.ArenaNativeGamepad.update("+json+");",null);
        }catch(Exception ignored){}
    }
}
