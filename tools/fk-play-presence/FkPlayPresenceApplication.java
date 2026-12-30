package com.fatihkoc.arena.mobile;
import android.app.Application;
import android.app.Activity;
import android.os.Bundle;
public class FkPlayPresenceApplication extends Application {
 @Override public void onCreate(){super.onCreate();registerActivityLifecycleCallbacks(new Application.ActivityLifecycleCallbacks(){
 private boolean target(Activity a){return a instanceof MainActivity;}
 public void onActivityCreated(Activity a,Bundle b){if(target(a))com.fk.playpresence.FkPlayPresence.install(a,"arena","com.fatihkoc.arena.mobile");}
 public void onActivityResumed(Activity a){if(target(a)){com.fk.playpresence.FkPlayPresence.install(a,"arena","com.fatihkoc.arena.mobile");com.fk.playpresence.FkPlayPresence.foreground(true);}}
 public void onActivityPaused(Activity a){if(target(a))com.fk.playpresence.FkPlayPresence.foreground(false);}
 public void onActivityStarted(Activity a){} public void onActivityStopped(Activity a){} public void onActivitySaveInstanceState(Activity a,Bundle b){} public void onActivityDestroyed(Activity a){}
 });}
}
