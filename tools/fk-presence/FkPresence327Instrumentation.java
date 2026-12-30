package com.fatihkoc.arena.fixture;
import android.app.Activity;
import android.app.Instrumentation;
import android.content.Context;
import android.content.Intent;
import android.os.Bundle;
import java.util.List;
import java.lang.reflect.Method;
public class FkPresence327Instrumentation extends Instrumentation {
 public void onCreate(Bundle args){super.onCreate(args);start();}
 public void onStart(){
  Bundle out=new Bundle();
  try{
   Context ctx=getTargetContext();
   if(!ctx.getPackageName().equals("com.fatihkoc.arena.mobile.test")) throw new AssertionError("wrong QA target");
   try(java.io.InputStream f=ctx.getAssets().open("fk-presence-test.json")){if(f.read()==-1) throw new AssertionError("config missing");}
   ClassLoader cl=ctx.getClassLoader();
   Class<?> activity=cl.loadClass("com.fatihkoc.arena.mobile.MainActivity");
   Class<?> p=cl.loadClass("com.fk.presence.FkPresenceAndroid");
   Class<?> firebase=cl.loadClass("com.google.firebase.FirebaseApp");
   Activity a=startActivitySync(new Intent(ctx,activity).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
   try{
    waitForIdleSync();
    if(!((Boolean)p.getMethod("available").invoke(null))) throw new AssertionError("configured SDK unavailable");
    if(ctx.getSharedPreferences("fk_presence_v1",0).getBoolean("consent",false)) throw new AssertionError("not off by default");
    for(Object app:(List<?>)firebase.getMethod("getApps",Context.class).invoke(null,ctx))if("fkPresence".equals(firebase.getMethod("getName").invoke(app))) throw new AssertionError("named instance created without consent");
    runOnMainSync(()->{try{Method f=p.getMethod("foreground",boolean.class);f.invoke(null,false);f.invoke(null,true);}catch(Exception e){throw new RuntimeException(e);}});
    for(Object app:(List<?>)firebase.getMethod("getApps",Context.class).invoke(null,ctx))if("fkPresence".equals(firebase.getMethod("getName").invoke(app))) throw new AssertionError("named instance created on resume");
   }finally{runOnMainSync(()->a.finish());}
   out.putString("stream","\nPASS configured ARENA consent-off and foreground lifecycle never initialize metrics Firebase\n");finish(Activity.RESULT_OK,out);
  }catch(Throwable e){out.putString("stream","\nFAIL configured ARENA native gate "+e.getClass().getSimpleName()+"\n");finish(Activity.RESULT_CANCELED,out);}
 }
}
