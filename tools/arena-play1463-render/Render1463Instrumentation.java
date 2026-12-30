package com.fatihkoc.arena.fixture;
import android.app.*;
import android.content.*;
import android.os.Bundle;
import android.webkit.WebView;
import org.json.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicReference;
public final class Render1463Instrumentation extends Instrumentation {
 private String mode;
 @Override public void onCreate(Bundle a){super.onCreate(a);mode=a==null?"verify":a.getString("mode","verify");start();}
 static void req(boolean b,String m){if(!b)throw new AssertionError(m);}
 Object eval(WebView w,String js)throws Exception{CountDownLatch l=new CountDownLatch(1);AtomicReference<String> ref=new AtomicReference<>();runOnMainSync(()->w.evaluateJavascript(js,s->{ref.set(s);l.countDown();}));req(l.await(10,TimeUnit.SECONDS),"WebView timeout");return new JSONTokener(ref.get()==null?"null":ref.get()).nextValue();}
 void waitTrue(WebView w,String s,long ms,String reason)throws Exception{long end=System.currentTimeMillis()+ms;while(System.currentTimeMillis()<end){try{if(Boolean.TRUE.equals(eval(w,"Boolean("+s+")")))return;}catch(Exception ignored){}Thread.sleep(250);}throw new AssertionError(reason);}
 void act(WebView w,String s)throws Exception{req(Boolean.TRUE.equals(eval(w,"(()=>{"+s+";return true})()")),"JS action failed "+s);}
 JSONObject json(WebView w,String s)throws Exception{return new JSONObject((String)eval(w,"JSON.stringify("+s+")"));}
 void settings(WebView w,String level)throws Exception{act(w,"document.querySelector('[data-az=settings]').click()");waitTrue(w,"document.querySelector('#arenaGamepadSettings [data-ags=render]')",12000,"Settings render row missing");act(w,"document.querySelector('#arenaGamepadSettings [data-ags=render]').click()");waitTrue(w,"document.querySelector('#arenaGamepadSettings [data-ags="+level+"]')",5000,"Preset missing");act(w,"document.querySelector('#arenaGamepadSettings [data-ags="+level+"]').click()");waitTrue(w,"ArenaRenderQuality.get()==='"+level+"'&&document.querySelector('#arenaGamepadSettings [data-ags="+level+"]').getAttribute('aria-pressed')==='true'",5000,"Preset selection not reflected");act(w,"ArenaGamepadSettings.close()");}
 JSONObject measureTank(WebView w)throws Exception{act(w,"ArenaTankBattleCity.ac('tankBattleCity')");waitTrue(w,"document.querySelector('#arenaTankLayer iframe')?.contentWindow?.__tankTest&&document.querySelector('#arenaTankLayer iframe').contentDocument.getElementById('game')",20000,"Tank actual route failed");
 JSONObject got=json(w,"(()=>{let f=document.querySelector('#arenaTankLayer iframe'),c=f.contentDocument.getElementById('game');return {width:c.width,height:c.height,quality:f.contentWindow.ArenaRenderQuality.get()}})()");act(w,"ArenaTankBattleCity.kapat()");waitTrue(w,"!document.querySelector('#arenaTankLayer')",10000,"Tank close failed");return got;}
 JSONObject measurePati(WebView w)throws Exception{act(w,"ArenaTankBattleCity.ac('superPati')");waitTrue(w,"document.querySelector('#arenaIframeLayer iframe')?.contentWindow?.SuperPati",25000,"Pati actual route failed");
 JSONObject got=json(w,"(()=>{let f=document.querySelector('#arenaIframeLayer iframe'),c=f.contentDocument.getElementById('oyun'),s=f.contentWindow.SuperPati.durum();return {ratio:c.width/s.VW,width:c.width,height:c.height,logicalWidth:s.VW,quality:f.contentWindow.ArenaRenderQuality.get()}})()");act(w,"ArenaTankBattleCity.kapat()");waitTrue(w,"!document.querySelector('#arenaIframeLayer')",18000,"Pati close failed");return got;}
 JSONObject measureBilliards(WebView w)throws Exception{act(w,"ArenaMiniOyunlar.ac('bilardo')");waitTrue(w,"document.querySelector('.o4-tuval canvas')?.width>0&&document.querySelector('.o4-tuval').getBoundingClientRect().width>100",20000,"Billiards actual canvas route failed");JSONObject got=json(w,"(()=>{let c=document.querySelector('.o4-tuval canvas'),r=document.querySelector('.o4-tuval').getBoundingClientRect();return {width:c.width,height:c.height,cssW:r.width,cssH:r.height,ratio:c.width/r.width}})()");act(w,"ArenaMiniOyunlar.kapat()");Thread.sleep(600);return got;}
 JSONObject measureBlok(WebView w)throws Exception{act(w,"ArenaTankBattleCity.ac('tetrisPro')");waitTrue(w,"document.querySelector('#arenaIframeLayer iframe')?.contentWindow?.__blok",20000,"Blok actual entry failed");
 waitTrue(w,"(()=>{const f=document.querySelector('#arenaIframeLayer iframe'),c=f?.contentDocument?.getElementById('tahta');return c&&c.getBoundingClientRect().width>50&&c.width>50})()",18000,"Blok board not laid out");JSONObject got=json(w,"(()=>{let f=document.querySelector('#arenaIframeLayer iframe'),c=f.contentDocument.getElementById('tahta'),r=c.getBoundingClientRect(),s=f.contentWindow.__blok.durum();return {width:c.width,height:c.height,cssW:r.width,cssH:r.height,ratio:c.width/r.width,rows:s.alan.length,cols:s.alan[0].length}})()");act(w,"ArenaTankBattleCity.kapat()");waitTrue(w,"!document.querySelector('#arenaIframeLayer')",15000,"Blok close failed");return got;}
 @Override public void onStart(){Bundle out=new Bundle();try{
 Context c=getTargetContext();req(c.getPackageName().equals("com.fatihkoc.arena.mobile"),"wrong package");long v=c.getPackageManager().getPackageInfo(c.getPackageName(),0).getLongVersionCode();
 Intent i=new Intent(Intent.ACTION_MAIN);i.setClassName(c.getPackageName(),c.getPackageName()+".MainActivity");i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);Activity a=startActivitySync(i);Object bridge=a.getClass().getMethod("getBridge").invoke(a);WebView w=(WebView)bridge.getClass().getMethod("getWebView").invoke(bridge);
 waitTrue(w,"window.ArenaHub&&window.ArenaGamepadSettings&&window.ArenaTankBattleCity&&window.ArenaMiniOyunlar&&window.Capacitor",75000,"Real WebView did not settle");
 if("seed".equals(mode)){req(v==1462,"wrong baseline");act(w,"localStorage.setItem('arena_super_pati',JSON.stringify({acik:3,rekor:137,yildiz:{0:2}}));localStorage.setItem('arenaSfx','off');localStorage.removeItem('arena_render_quality_v1')");out.putString("stream","\nPASS old actual package seeded private disposable progress\n");finish(Activity.RESULT_OK,out);return;}
 req(v==1463,"wrong candidate");waitTrue(w,"window.ArenaRenderQuality",5000,"Quality helper missing");
 if("persist".equals(mode)){req("high".equals(eval(w,"ArenaRenderQuality.get()")),"explicit preference not retained after process restart");req(Boolean.TRUE.equals(eval(w,"JSON.parse(localStorage.getItem('arena_super_pati')).rekor===137&&localStorage.getItem('arenaSfx')==='off'")),"old progress lost");out.putString("stream","\nPASS explicit high and actual Pati progress retained over process restart\n");finish(Activity.RESULT_OK,out);return;}
 req("low".equals(eval(w,"ArenaRenderQuality.get()")),"fresh/default must be low");
 if("fresh-default".equals(mode)){act(w,"document.querySelector('[data-az=settings]').click()");waitTrue(w,"document.querySelector('#arenaGamepadSettings [data-ags=render]')",12000,"settings row");act(w,"document.querySelector('#arenaGamepadSettings [data-ags=render]').click()");waitTrue(w,"document.querySelector('#arenaGamepadSettings [data-ags=low]').getAttribute('aria-pressed')==='true'",6000,"fresh low UI not selected");out.putString("stream","\nPASS clean first launch shows low render quality\n");finish(Activity.RESULT_OK,out);return;}
 if(!"fresh".equals(mode))req(Boolean.TRUE.equals(eval(w,"JSON.parse(localStorage.getItem('arena_super_pati')).rekor===137&&JSON.parse(localStorage.getItem('arena_super_pati')).acik===3&&localStorage.getItem('arenaSfx')==='off'")),"legacy progress or settings lost");
 req(Boolean.TRUE.equals(eval(w,"ArenaRenderQuality.dpr(3)<=1&&ArenaRenderQuality.pixelScale(3)===1&&ArenaRenderQuality.fixedScale(2)===1")),"low only actual buffer helpers");
 JSONObject lowT=measureTank(w),lowP=measurePati(w),lowB=measureBilliards(w),lowBlock=measureBlok(w);
 req(lowT.getInt("width")==800&&lowT.getInt("height")==416,"Tank low game backing wrong "+lowT);
 req(lowP.getInt("ratio")==1,"Pati low backing wrong "+lowP);
 req(lowB.getDouble("ratio")<1.08&&lowB.getDouble("ratio")>.9,"Billiards low backing wrong "+lowB);
 req(lowBlock.getDouble("ratio")<1.08&&lowBlock.getDouble("ratio")>.9&&lowBlock.getInt("rows")==22&&lowBlock.getInt("cols")==12,"Blok low board wrong "+lowBlock);
 settings(w,"medium");req("medium".equals(eval(w,"ArenaRenderQuality.get()")),"medium UI not persisted");
 settings(w,"high");JSONObject hiT=measureTank(w),hiP=measurePati(w),hiB=measureBilliards(w),hiBlock=measureBlok(w);
 req(hiT.getInt("width")==1600&&hiT.getInt("height")==832,"Tank high backing wrong "+hiT);
 req(hiP.getInt("ratio")>=2&&hiP.getInt("logicalWidth")==lowP.getInt("logicalWidth"),"Pati high logical grid changed "+hiP);
 req(hiB.getDouble("ratio")>lowB.getDouble("ratio")+0.4&&Math.abs(hiB.getDouble("cssW")-lowB.getDouble("cssW"))<10&&Math.abs(hiB.getDouble("cssH")-lowB.getDouble("cssH"))<10,"Billiards ratio/layout wrong "+hiB);
 req(hiBlock.getDouble("ratio")>lowBlock.getDouble("ratio")+.4&&hiBlock.getInt("rows")==22&&hiBlock.getInt("cols")==12,"Blok high ratio/grid wrong "+hiBlock);
 // Exact prior sample is designed to fail closed on any different build. No consent, no sample display, no paid calls.
 act(w,"window.__renderAdGate=null;(async()=>{try{const p=Capacitor.Plugins?.ArenaClosedDemoAds||Capacitor.registerPlugin?.('ArenaClosedDemoAds');const s=await p.status(),v=await p.showSample({explicitSampleConsent:false});window.__renderAdGate=s.sampleEnabled===false&&v.state==='demo_disabled'&&v.shown===false&&v.rewardGranted===false}catch(_){window.__renderAdGate=false}})()");
 waitTrue(w,"window.__renderAdGate!==null",15000,"Prior exact version gate result missing");req(Boolean.TRUE.equals(eval(w,"window.__renderAdGate")),"Prior exact version gate not fail-closed");
 out.putString("stream","\nPASS low/high real Tank, Pati, Bilardo and Blok drawing buffers; same grid/layout, medium & high explicit selection, old data retained, original ad gate fails closed.\nLOW="+lowT+" "+lowP+" "+lowB+" "+lowBlock+"\nHIGH="+hiT+" "+hiP+" "+hiB+" "+hiBlock+"\n");finish(Activity.RESULT_OK,out);
 }catch(Throwable x){out.putString("stream","\nFAIL "+x.toString()+"\n"+android.util.Log.getStackTraceString(x));finish(Activity.RESULT_CANCELED,out);}}
}
