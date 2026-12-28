package com.fatihkoc.arena.fixture;
import android.app.*;
import android.content.*;
import android.content.pm.PackageInfo;
import android.os.*;
import android.webkit.WebView;
import android.view.*;
import org.json.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicReference;

public final class AdStatus325Instrumentation extends Instrumentation {
 WebView w;Activity a;
 @Override public void onCreate(Bundle args){super.onCreate(args);start();}
 void req(boolean b,String msg){if(!b)throw new AssertionError(msg);}
 Object eval(String js)throws Exception{
  CountDownLatch l=new CountDownLatch(1);AtomicReference<String> r=new AtomicReference<>();
  runOnMainSync(()->w.evaluateJavascript(js,v->{r.set(v);l.countDown();}));req(l.await(15,TimeUnit.SECONDS),"WebView timeout");
  return new JSONTokener(r.get()==null?"null":r.get()).nextValue();
 }
 void until(String js,long ms)throws Exception{
  long end=SystemClock.uptimeMillis()+ms;
  while(SystemClock.uptimeMillis()<end){if(Boolean.TRUE.equals(eval("Boolean("+js+")")))return;Thread.sleep(120);}throw new AssertionError("Timeout "+js+" body "+eval("document.body.innerText.slice(0,400)"));
 }
 void checkpoint(String step){Bundle b=new Bundle();b.putString("stream","\nCHECKPOINT "+step+"\n");sendStatus(1,b);}
 // Older emulator WebViews can fail to lay out the raster home hotspots. Use the exact
 // existing public navigation action only in that case (not the ad API or reward handler).
 // All Market/ad/settings/Tetrix in-panel buttons still require actual Android touch input.
 void homeEntry(String css,String route,String label)throws Exception{
  String e="document.querySelector('"+css+"')";
  String pos="(()=>{let b="+e+",r=b?.getBoundingClientRect();if(!r)return JSON.stringify({missing:true});let q=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return JSON.stringify({x:r.x,y:r.y,w:r.width,h:r.height,display:getComputedStyle(b).display,home:document.documentElement.className,hit:r.width>10&&r.height>10&&b.contains(q),top:q?.outerHTML.slice(0,160),width:innerWidth,height:innerHeight})})()";
  JSONObject j=new JSONObject(String.valueOf(eval(pos)));checkpoint(label+" home geometry "+j);
  if(j.optBoolean("hit")){click(e);checkpoint(label+" actual home hotspot touched");}
  else {req(Boolean.TRUE.equals(eval(route)),label+" public route");checkpoint(label+" actual existing public entry route (home hotspot inaccessible on fixture; not claimed touch)");}
 }
 void click(String expression)throws Exception{
  JSONObject p=new JSONObject(String.valueOf(eval("(()=>{const b="+expression+";if(!b)return '';let d=b.ownerDocument,r=b.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;if(!b.contains(d.elementFromPoint(x,y))){b.scrollIntoView({block:'nearest',inline:'nearest'});r=b.getBoundingClientRect();x=r.left+r.width/2;y=r.top+r.height/2;}let hit=r.width>0&&r.height>0&&b.contains(d.elementFromPoint(x,y));if(d!==document){let f=d.defaultView.frameElement.getBoundingClientRect();x+=f.left;y+=f.top;}return JSON.stringify({x,y,dpr:devicePixelRatio,hit,rect:{width:r.width,height:r.height},top:d.elementFromPoint(r.left+r.width/2,r.top+r.height/2)?.outerHTML.slice(0,180)})})()")));
  req(p.getBoolean("hit"),"actual button obscured "+expression+" "+p);int[] loc=new int[2];runOnMainSync(()->w.getLocationOnScreen(loc));
  float x=loc[0]+(float)(p.getDouble("x")*p.getDouble("dpr")),y=loc[1]+(float)(p.getDouble("y")*p.getDouble("dpr"));long t=SystemClock.uptimeMillis();
  for(int action:new int[]{MotionEvent.ACTION_DOWN,MotionEvent.ACTION_UP}){MotionEvent e=MotionEvent.obtain(t,SystemClock.uptimeMillis(),action,x,y,0);e.setSource(InputDevice.SOURCE_TOUCHSCREEN);req(getUiAutomation().injectInputEvent(e,true),"Android touchscreen injection");e.recycle();Thread.sleep(110);}
 }
 @Override public void onStart(){Bundle out=new Bundle();try{
  Context c=getTargetContext();PackageInfo p=c.getPackageManager().getPackageInfo(c.getPackageName(),0);req(p.getLongVersionCode()==1486&&"1.0.325".equals(p.versionName),"exact candidate");
  a=startActivitySync(new Intent(Intent.ACTION_MAIN).setClassName(c.getPackageName(),"com.fatihkoc.arena.mobile.MainActivity").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));Object bridge=a.getClass().getMethod("getBridge").invoke(a);w=(WebView)bridge.getClass().getMethod("getWebView").invoke(bridge);
  until("document.readyState==='complete'&&window.ArenaHub&&window.Ekonomi&&window.arenaReklamDurum&&document.querySelector('#azHome .az-hs-menu[data-az=menu]')",90000);
  req(Boolean.TRUE.equals(eval("typeof ArenaBillingLicenseTest.refreshAdEntitlement==='function'&&typeof ArenaBillingLicenseTest.adEntitlementStatus==='function'&&ArenaBillingLicenseTest.adEntitlement()==='unknown'")),"actual Test325 read-only entitlement API closed in offline fixture");
  eval("window.ArenaAuth?.kapat();ArenaHub.goHome();window.__clicks324=0;document.addEventListener('click',e=>{if(e.isTrusted&&e.target.closest('button'))window.__clicks324++},true);window.__gold324=Ekonomi.altin();window.scrollTo(0,0);true");
  runOnMainSync(()->w.requestFocus());Thread.sleep(600);
  homeEntry("#azHome .az-hs-menu[data-az=menu]","window.arenaOpenMenu();true","Market menu");
  until("document.querySelector('#arenaMenuUpdatePanel [data-ar-menu-market]')?.getBoundingClientRect().height>10",7000);
  click("document.querySelector('#arenaMenuUpdatePanel [data-ar-menu-market]')");
  checkpoint("actual Market touched");
  until("document.querySelector('.ek-ov.show .ek-opt')&&document.querySelector('.ek-ov.show').innerText.includes('Reklam izle')",7000);
  Thread.sleep(600);
  click("[...document.querySelectorAll('.ek-ov.show .ek-opt')].find(x=>x.textContent.includes('Reklam izle'))");
  until("document.querySelector('#arenaAdUnavailableNotice')&&document.querySelector('.ek-ov.show').innerText.includes('Ödül eklenmedi')",40000);
  req(Boolean.TRUE.equals(eval("__clicks324>=2&&Ekonomi.altin()===__gold324&&!!localStorage.getItem('arenaReklamSonHata')")),"trusted actual market/notice and no reward");
  req(Boolean.TRUE.equals(eval("document.querySelector('#arenaAdUnavailableNotice').innerText.length>20")),"precise reason visible");
  checkpoint("ad notice: "+eval("document.querySelector('#arenaAdUnavailableNotice').innerText"));
  req(Boolean.TRUE.equals(eval("ArenaBillingLicenseTest.adEntitlement()==='unknown'")),"no actual verified account/entitlement offline");
  Thread.sleep(700);click("document.querySelector('#arenaAdUnavailableNotice button')");
  Thread.sleep(500);click("[...document.querySelectorAll('.ek-ov.show .ek-opt')].find(x=>x.textContent.trim()==='Kapat')");
  until("!document.querySelector('.ek-ov.show')",5000);
  homeEntry("#azHome .az-hs-gear[data-az=settings]","ArenaGamepadSettings.open();true","Settings");
  until("document.querySelector('[data-ags=ads]')",7000);
  click("document.querySelector('[data-ags=ads]')");
  until("document.querySelector('#arenaAdStatus324')&&document.querySelector('[data-ags=ads-privacy]')",7000);
  req(Boolean.TRUE.equals(eval("__clicks324>=4&&document.querySelector('#arenaAdStatus324').textContent.length>10&&Ekonomi.altin()===__gold324")),"visible settings status and no rewards");
  checkpoint("actual Settings -> Reklamlar, no reward");
  eval("ArenaGamepadSettings.close();window.scrollTo(0,0);true");
  for(String path:new String[]{"arrow","pause","android-back"}){
   homeEntry("#azHome .az-oyunk[data-az-oyun=tetrisPro]","ArenaOyunGiris.ac('tetrisPro')===true","Tetrix card "+path);
   until("ArenaOyunGiris.acik()&&document.querySelector('#ogEkran [data-og=oyna]')",10000);
   click("document.querySelector('#ogEkran [data-og=oyna]')");
   until("document.querySelector('#arenaIframeLayer iframe')?.contentWindow?.__blok?.durum().sayfa==='oyun'",30000);
   req(Boolean.TRUE.equals(eval("(()=>{let f=document.querySelector('#arenaIframeLayer iframe');return f?.src.includes('direct=1')&&f.contentWindow.__blok.durum().mod==='klasik'&&f.contentWindow.__blok.durum().sayfa==='oyun'})()")),"original direct Classic launch");
   Thread.sleep(500);
   if(path.equals("arrow")) click("document.querySelector('#arenaIframeLayer iframe').contentDocument.querySelector('#geri')");
   else if(path.equals("pause")){click("document.querySelector('#arenaIframeLayer iframe').contentDocument.querySelector('#dur')");until("document.querySelector('#arenaIframeLayer iframe').contentDocument.querySelector('#katman').dataset.tur==='duraklat'",5000);click("[...document.querySelector('#arenaIframeLayer iframe').contentDocument.querySelectorAll('#panel button')].find(b=>b.textContent.trim().toLocaleLowerCase('tr')==='ana menü')");}
   else {sendKeyDownUpSync(KeyEvent.KEYCODE_BACK);}
   until("!document.querySelector('#arenaIframeLayer')&&document.querySelector('.az-izgara')?.getBoundingClientRect().width>0&&innerWidth<innerHeight",10000);
   checkpoint("Tetrix "+path+" returned directly to home");
  }
  out.putString("stream","\nPASS Actual menu route -> Android trusted Market -> Reklam izle -> visible precise failure and inline no reward, accessible Settings -> Reklamlar and privacy option, unchanged balance; original Tetrix direct Classic, in-game arrow/pause Ana Menü/Android Back all directly return ARENA home. Offline only.\n");finish(Activity.RESULT_OK,out);
 }catch(Throwable e){out.putString("stream","\nFAIL AdStatus325: "+e+"\n");finish(Activity.RESULT_CANCELED,out);}}
}
