package com.fatihkoc.arena.mobile;
import android.app.Activity;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import com.getcapacitor.*;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.gms.ads.*;
import com.google.android.gms.ads.rewarded.*;
import com.google.android.ump.*;
import com.google.ads.mediation.unity.UnityMediationAdapter;

/** Closed alpha only. Google's official demo ad unit; no own unit, purchase, wallet or reward. */
@CapacitorPlugin(name="ArenaClosedDemoAds")
public final class ArenaClosedDemoAdsPlugin extends Plugin {
    private static final boolean CLOSED_SAMPLE_ARMED=false;
    private static final String GOOGLE_SAMPLE_UNIT="ca-app-pub-3940256099942544/5224354917";
    private final Handler main=new Handler(Looper.getMainLooper());
    private PluginCall active;
    private boolean attempted,shown,busy,unconfirmed;
    private boolean enabled(){
        if(!CLOSED_SAMPLE_ARMED)return false;
        try{
            String id=getContext().getPackageName();if(!"com.fatihkoc.arena.mobile".equals(id))return false;
            android.content.pm.PackageInfo p=getContext().getPackageManager().getPackageInfo(id,0);
            long c=android.os.Build.VERSION.SDK_INT>=28?p.getLongVersionCode():p.versionCode;
            return c==1457L&&"1.0.298-closed-test".equals(p.versionName);
        }catch(Exception e){return false;}
    }
    private boolean foreground(Activity a){return getActivity()==a&&ArenaForegroundGate.foreground(a);}
    private void awaitForeground(PluginCall c,Activity a,long maxMs,String phase,Runnable next){
        ArenaForegroundGate.await(a,()->getActivity()==a&&enabled(),()->active==c,maxMs,ok->{
            if(active!=c)return;
            if(!ok||!foreground(a)){finish(c,"demo_not_foreground",-1,phase);return;}
            next.run();
        });
    }
    private boolean ump(){try{return UserMessagingPlatform.getConsentInformation(getContext()).canRequestAds();}catch(Exception e){return false;}}
    private boolean safe(Activity a){try{return enabled()&&foreground(a)&&ump()&&UnityMediationAdapter.isTestMode();}catch(Throwable e){return false;}}
    private void answer(PluginCall c,String state,boolean shownValue,int code,String phase){
        JSObject x=new JSObject();x.put("state",state);x.put("shown",shownValue);x.put("code",code);x.put("phase",phase);x.put("testOnly",true);
        x.put("sampleEnabled",enabled());x.put("rewardGranted",false);c.resolve(x);
    }
    private void finish(PluginCall c,String state,int code,String phase){
        if(active!=c)return;
        active=null;busy=false;answer(c,state,shown,code,phase);
    }
    @PluginMethod public void status(PluginCall c){answer(c,enabled()?"demo_ready":"demo_disabled",false,0,"status");}
    @PluginMethod public void privacy(PluginCall c){
        Activity a=getActivity();
        if(!enabled()||!foreground(a)){answer(c,"demo_not_foreground",false,-1,"consent");return;}
        a.runOnUiThread(()->{
            if(busy||!foreground(a)){answer(c,"demo_busy",false,-1,"consent");return;}
            busy=true;try{UserMessagingPlatform.showPrivacyOptionsForm(a,error->{busy=false;answer(c,error==null?"privacy_closed":"privacy_unavailable",false,error==null?0:error.getErrorCode(),"consent");});}
            catch(RuntimeException e){busy=false;answer(c,"privacy_unavailable",false,-1,"consent");}
        });
    }
    @PluginMethod public void showSample(PluginCall c){
        if(!enabled()){answer(c,"demo_disabled",false,-1,"gate");return;}
        if(!Boolean.TRUE.equals(c.getBoolean("explicitSampleConsent",false))){answer(c,"demo_consent_needed",false,-1,"gate");return;}
        // The WebView JS confirm can dismiss before window focus is restored. Never check it from
        // the bridge thread and immediately reject; settle on the UI thread for this exact invocation.
        main.post(()->{
            Activity a=getActivity();
            if(busy||attempted||unconfirmed){answer(c,"demo_already_used_or_busy",false,-1,"gate");return;}
            if(!ArenaForegroundGate.alive(a)){answer(c,"demo_not_foreground",false,-1,"pre_consent");return;}
            busy=true;active=c;shown=false;
            main.postDelayed(()->{if(active==c&&!attempted)finish(c,"demo_consent_timeout",-1,"consent");},120000);
            awaitForeground(c,a,5000,"pre_consent",()->requestConsent(c,a));
        });
    }
    private void requestConsent(PluginCall c,Activity a){
        if(active!=c||!foreground(a)){finish(c,"demo_not_foreground",-1,"pre_consent");return;}
        try{
            UnityMediationAdapter.setTestMode(true);
            if(!UnityMediationAdapter.isTestMode()){finish(c,"unity_test_required",-1,"gate");return;}
            UserMessagingPlatform.getConsentInformation(a).requestConsentInfoUpdate(a,new ConsentRequestParameters.Builder().build(),
              ()->main.post(()->awaitForeground(c,a,5000,"consent_form",()->{
                try{UserMessagingPlatform.loadAndShowConsentFormIfRequired(a,error->main.post(()->{
                    if(active!=c)return;
                    if(error!=null||!ump()){finish(c,"ump_required",error==null?-1:error.getErrorCode(),"consent");return;}
                    awaitForeground(c,a,5000,"post_consent",()->load(c,a));
                }));}catch(RuntimeException e){finish(c,"ump_required",-1,"consent");}
              })),error->main.post(()->{if(active==c)finish(c,"ump_required",error.getErrorCode(),"consent");}));
        }catch(RuntimeException e){finish(c,"ump_required",-1,"consent");}
    }
    private void load(PluginCall c,Activity a){
        if(active!=c||!safe(a)){finish(c,"demo_checks_changed",-1,"gate");return;}
        attempted=true;final long deadline=SystemClock.elapsedRealtime()+30000;
        Runnable timeout=()->finish(c,"demo_load_timeout",-1,"load");
        main.postDelayed(timeout,30000);
        try{
            // Closed demo uses Google only, no mediation adapter initialization/session.
            MobileAds.disableMediationAdapterInitialization(a);
            MobileAds.initialize(a,init->a.runOnUiThread(()->{
                if(active!=c)return;
                if(SystemClock.elapsedRealtime()>deadline){finish(c,"demo_load_timeout",-1,"load");return;}
                awaitForeground(c,a,Math.min(5000,deadline-SystemClock.elapsedRealtime()),"pre_load",()->{
                if(active!=c||!safe(a)||SystemClock.elapsedRealtime()>=deadline){finish(c,"demo_checks_changed",-1,"gate");return;}
                try{RewardedAd.load(a,GOOGLE_SAMPLE_UNIT,new AdRequest.Builder().build(),new RewardedAdLoadCallback(){
                    @Override public void onAdLoaded(RewardedAd ad){if(active!=c)return;if(SystemClock.elapsedRealtime()>deadline){finish(c,"demo_load_timeout",-1,"load");return;}main.removeCallbacks(timeout);awaitForeground(c,a,5000,"show_gate",()->show(c,a,ad));}
                    @Override public void onAdFailedToLoad(LoadAdError error){finish(c,"demo_load_failed",error.getCode(),"load");}
                });}catch(RuntimeException e){finish(c,"demo_load_failed",-1,"load");}
                });
            }));
        }catch(RuntimeException e){finish(c,"demo_load_failed",-1,"load");}
    }
    private void show(PluginCall c,Activity a,RewardedAd ad){
        if(active!=c||!safe(a)){finish(c,"demo_not_foreground",-1,"show_gate");return;}
        try{
            ad.setFullScreenContentCallback(new FullScreenContentCallback(){
                @Override public void onAdShowedFullScreenContent(){if(active==c)shown=true;}
                @Override public void onAdDismissedFullScreenContent(){finish(c,shown?"demo_shown_closed":"demo_not_confirmed",0,"show");}
                @Override public void onAdFailedToShowFullScreenContent(AdError e){finish(c,"demo_show_failed",e.getCode(),"show");}
            });
            main.postDelayed(()->{if(active==c){unconfirmed=true;finish(c,"demo_show_timeout",-1,"show");}},180000);
            ad.show(a,rewardItem->{/* Google sample TEST has no reward, no wallet credit. */});
        }catch(RuntimeException e){finish(c,"demo_show_failed",-1,"show");}
    }
}
