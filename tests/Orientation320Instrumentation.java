package com.fatihkoc.arena.fixture;
import android.app.Activity;
import android.app.Instrumentation;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.res.Configuration;
import android.os.Bundle;
import android.os.ParcelFileDescriptor;
import android.graphics.Bitmap;
import java.io.File;
import java.io.FileOutputStream;
import android.view.KeyEvent;
import android.webkit.WebView;
import org.json.JSONTokener;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicReference;
public final class Orientation320Instrumentation extends Instrumentation {
 private Activity a; private WebView w;
 @Override public void onCreate(Bundle args){super.onCreate(args);start();}
 static void req(boolean condition,String message){if(!condition)throw new AssertionError(message);}
 Object eval(String js)throws Exception{
   CountDownLatch l=new CountDownLatch(1);AtomicReference<String> r=new AtomicReference<>();
   runOnMainSync(()->w.evaluateJavascript(js,v->{r.set(v);l.countDown();}));
   req(l.await(15,TimeUnit.SECONDS),"WebView eval timeout");return new JSONTokener(r.get()==null?"null":r.get()).nextValue();
 }
 void until(String js,long ms)throws Exception{long end=System.currentTimeMillis()+ms;while(System.currentTimeMillis()<end){if(Boolean.TRUE.equals(eval("Boolean("+js+")")))return;Thread.sleep(100);}throw new AssertionError("Timed out: "+js+" state="+eval("JSON.stringify({surface:window.ArenaOrientation?.surface(),viewport:[innerWidth,innerHeight],html:document.documentElement.className})"));}
 void checkpoint(String s){Bundle b=new Bundle();b.putString("stream","\nCHECKPOINT "+s+"\n");sendStatus(1,b);}
 boolean actualNative(boolean land){int requested=a.getRequestedOrientation(),config=a.getResources().getConfiguration().orientation;
   return (land?(requested==0||requested==6||requested==8||requested==11):(requested==1||requested==7||requested==9||requested==12))&&config==(land?Configuration.ORIENTATION_LANDSCAPE:Configuration.ORIENTATION_PORTRAIT);}
 void verifyNative(boolean land,String label)throws Exception{long end=System.currentTimeMillis()+12000;while(System.currentTimeMillis()<end){if(actualNative(land)&&Boolean.TRUE.equals(eval(land?"innerWidth>innerHeight":"innerWidth<innerHeight")))return;Thread.sleep(100);}throw new AssertionError(label+" actual Android requested="+a.getRequestedOrientation()+" config="+a.getResources().getConfiguration().orientation+" viewport="+eval("JSON.stringify([innerWidth,innerHeight])"));}
 void land(String label,String start,String selector)throws Exception{eval(start+";true");until("document.querySelector("+org.json.JSONObject.quote(selector)+")&&ArenaOrientation.desired()==='landscape'&&innerWidth>innerHeight",15000);verifyNative(true,label);checkpoint("Actual native landscape "+label+" requested="+a.getRequestedOrientation()+" config="+a.getResources().getConfiguration().orientation+" viewport="+eval("JSON.stringify([innerWidth,innerHeight])"));}
 void home(String label,String close)throws Exception{if(close!=null)eval(close+";true");until("ArenaOrientation.desired()==='portrait'&&innerWidth<innerHeight&&document.documentElement.classList.contains('az-home')&&document.querySelector('.az-izgara').getBoundingClientRect().width>=innerWidth*.85",18000);verifyNative(false,label);Thread.sleep(400);req(actualNative(false),label+" portrait did not hold");checkpoint("Actual native full portrait home "+label+" requested="+a.getRequestedOrientation()+" config="+a.getResources().getConfiguration().orientation+" viewport/nav="+eval("JSON.stringify({view:[innerWidth,innerHeight],grid:document.querySelector('.az-izgara').getBoundingClientRect().width,nav:document.querySelector('#azNav')?.getBoundingClientRect().width})"));}
 void shot(Context c,String name)throws Exception{Bitmap bmp=getUiAutomation().takeScreenshot();req(bmp!=null,"native screenshot "+name);try(FileOutputStream f=new FileOutputStream(new File(c.getCacheDir(),name+".png"))){req(bmp.compress(Bitmap.CompressFormat.PNG,100,f),"screenshot write");}bmp.recycle();}
 @Override public void onStart(){Bundle out=new Bundle();try{
  Context c=getTargetContext();PackageInfo info=c.getPackageManager().getPackageInfo(c.getPackageName(),0);
  req("com.fatihkoc.arena.mobile.test".equals(c.getPackageName())&&info.getLongVersionCode()==1481L&&"1.0.320".equals(info.versionName),"wrong exact Test320");
  Intent intent=new Intent(Intent.ACTION_MAIN);intent.setClassName(c.getPackageName(),"com.fatihkoc.arena.mobile.MainActivity");intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
  a=startActivitySync(intent);Object bridge=a.getClass().getMethod("getBridge").invoke(a);w=(WebView)bridge.getClass().getMethod("getWebView").invoke(bridge);
  until("document.readyState==='complete'&&window.ArenaHub&&window.ArenaOrientation&&document.querySelector('.az-izgara')",90000);
  home("launch",null);
  // Use the instant the real matchmaking callback starts, not the asynchronous
  // Activity rotation/layout time that follows it (several seconds on emulators).
  eval("(()=>{let old=ArenaOda.hizli;ArenaOda.hizli=function(game,bot,...args){let start=Date.now();return old.call(this,game,function(...v){window.__actualBotDelay=Date.now()-start;window.__queueOpenDelay=start-window.__searchStart;return bot.apply(this,v)},...args)}})();true");
  land("Bilardo actual 10s offline bot","ArenaOyunGiris.ac('bilardo');window.__searchStart=Date.now();document.querySelector('#ogEkran [data-og=oyna]').click()","#ao2.blx");Number ms=(Number)eval("window.__actualBotDelay");req(ms.longValue()>=9900&&ms.longValue()<11500,"Bilardo offline deadline "+ms);checkpoint("Actual Bilardo offline Hemen Oyna bot after "+ms+" ms before independent native rotation; tap-to-queue="+eval("window.__queueOpenDelay")+" ms; tap-to-landscape="+eval("Date.now()-__searchStart")+" ms");shot(c,"orientation320-bilardo-land");sendKeyDownUpSync(KeyEvent.KEYCODE_BACK);home("Bilardo hardware Back",null);shot(c,"orientation320-bilardo-home");
  // Real stale native request on the real Activity, simulating a late old
  // game's callback after the hub has already opened.
  eval("Capacitor.Plugins.ScreenOrientation.lock({orientation:'landscape'});true");Thread.sleep(500);home("late native landscape lock recovery",null);
  land("Mangala actual game","ArenaHub.launchGame('mangala')","#ao2.mgx");home("Mangala in-app home","ArenaHub.goHome()");
  land("Solitaire actual game","ArenaHub.launchGame('solitaire')","#ao2 .sl2");home("Solitaire visible Back","document.querySelector('#ao2 .sl2 [data-a=kapat]').click()");
  land("Tavla actual waiting salon","ArenaHub.launchGame('canliSalon')","#salonLobi.ac");eval("window.__searchStart=Date.now();document.querySelector('#salonLobi [data-sl=hizli]').click();true");until("ArenaCanliSalon.tani().s&&!ArenaCanliSalon.tani().kod",15000);verifyNative(true,"Tavla actual bot");ms=(Number)eval("window.__actualBotDelay");req(ms.longValue()>=9900&&ms.longValue()<11500,"Tavla offline deadline "+ms);checkpoint("Actual Tavla offline Hemen Oyna bot after "+ms+" ms with no online room; tap-to-queue="+eval("window.__queueOpenDelay")+" ms; tap-to-bot="+eval("Date.now()-__searchStart")+" ms");sendKeyDownUpSync(KeyEvent.KEYCODE_BACK);Thread.sleep(350);if(Boolean.TRUE.equals(eval("ArenaCanliSalon.acikMi()")))sendKeyDownUpSync(KeyEvent.KEYCODE_BACK);home("Tavla hardware Back",null);shot(c,"orientation320-tavla-home");
  land("Salon lobby","ArenaHub.launchGame('canliSalon')","#salonLobi.ac");home("Salon visible Back","document.querySelector('#salonLobi [data-sl=kapat]').click()");
  land("Okey actual table","ArenaGercekMasa.ac('okey')","#agm:not([hidden])");home("Okey explicit home","ArenaHub.goHome()");
  land("Batak actual table","ArenaGercekMasa.ac('batak')","#agm:not([hidden])");home("Batak actual close","ArenaGercekMasa.kapat()");
  land("101 actual table","ArenaOkey101.bot()","#o1k.ac");home("101 explicit home","ArenaHub.goHome()");
  land("Tank actual game layer","ArenaHub.launchGame('tankBattleCity')","#arenaTankLayer");sendKeyDownUpSync(KeyEvent.KEYCODE_BACK);home("Tank hardware Back",null);
  land("Pati actual game layer","ArenaHub.launchGame('superPati')","#arenaIframeLayer[data-arena-iframe=superPati]");home("Pati explicit home","ArenaHub.goHome()");
  land("Local Tetrix dual game","ArenaTetrixSnakeDuo.open('tetrix')",".arena-ts-duo.tetrix");home("Local Tetrix close","ArenaTetrixSnakeDuo.close()");
  eval("ArenaTetrixSnakeDuo.open('snake');true");until("document.querySelector('.arena-ts-duo.snake')&&ArenaOrientation.desired()==='portrait'",10000);verifyNative(false,"Local Snake preserved portrait");home("Local Snake close","ArenaTetrixSnakeDuo.close()");
  runOnMainSync(()->a.moveTaskToBack(true));Thread.sleep(500);
  try(ParcelFileDescriptor fd=getUiAutomation().executeShellCommand("am start -W -n com.fatihkoc.arena.mobile.test/com.fatihkoc.arena.mobile.MainActivity")){Thread.sleep(1000);}
  home("actual background/foreground resume",null);
  out.putString("stream","\nPASS Test320 actual Android orientation landscape games, hardware/in-app back, home/close, stale lock and lifecycle; actual Activity portrait and full home bounds.\n");finish(Activity.RESULT_OK,out);
 }catch(Throwable e){out.putString("stream","\nFAIL Test320 orientation fixture: "+e.getClass().getSimpleName()+": "+e.getMessage()+"\n");finish(Activity.RESULT_CANCELED,out);}}
}
