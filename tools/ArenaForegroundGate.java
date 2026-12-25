package com.fatihkoc.arena.mobile;
import android.app.Activity;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import androidx.lifecycle.Lifecycle;
import androidx.lifecycle.LifecycleOwner;
import java.util.function.BooleanSupplier;
import java.util.function.Consumer;

/** Main-thread, bounded stable window gate used at each real ad SDK boundary. */
public final class ArenaForegroundGate {
    private static final long POLL_MS=100, STABLE_MS=200;
    private ArenaForegroundGate(){}
    static boolean alive(Activity a){
        return a!=null&&!a.isFinishing()&&!a.isDestroyed()&&a instanceof LifecycleOwner;
    }
    public static boolean foreground(Activity a){
        return alive(a)&&a.hasWindowFocus()&&((LifecycleOwner)a).getLifecycle().getCurrentState().isAtLeast(Lifecycle.State.RESUMED);
    }
    /** No callback for a superseded transaction. Never permits SDK operations while background. */
    public static void await(Activity a,BooleanSupplier same,BooleanSupplier active,long timeoutMs,Consumer<Boolean> result){
        final Handler h=new Handler(Looper.getMainLooper());
        final long deadline=SystemClock.elapsedRealtime()+Math.max(0,Math.min(timeoutMs,5000));
        h.post(new Runnable(){
            long stableSince=-1;
            public void run(){
                if(!active.getAsBoolean())return;
                if(!same.getAsBoolean()||!alive(a)){result.accept(false);return;}
                final long now=SystemClock.elapsedRealtime();
                if(now>=deadline){result.accept(false);return;}
                // No request on STARTED/PAUSED or STOPPED; a brief native dialog focus loss can recover.
                if(foreground(a)){
                    if(stableSince<0)stableSince=now;
                    if(now-stableSince>=STABLE_MS){result.accept(true);return;}
                }else stableSince=-1;
                h.postDelayed(this,Math.min(POLL_MS,Math.max(1,deadline-now)));
            }
        });
    }
}
