package com.fatihkoc.arena.mobile;
import android.app.Activity;
import com.getcapacitor.*;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.ads.mediation.unity.UnityMediationAdapter;
import com.google.android.gms.ads.AdRequest;
import com.google.android.gms.ads.AdError;
import com.google.android.gms.ads.FullScreenContentCallback;
import com.google.android.gms.ads.RequestConfiguration;
import com.google.android.gms.ads.LoadAdError;
import com.google.android.gms.ads.ResponseInfo;
import com.google.android.gms.ads.rewarded.RewardedAd;
import com.google.android.gms.ads.rewarded.RewardedAdLoadCallback;
import com.google.android.gms.ads.interstitial.InterstitialAd;
import com.google.android.gms.ads.interstitial.InterstitialAdLoadCallback;
import com.google.android.gms.ads.MobileAds;
import com.google.android.ump.UserMessagingPlatform;
import com.google.android.ump.ConsentRequestParameters;
/** Owner diagnostic: own units remain load-only; explicit Google sample may show; never wallet/reward. */
@CapacitorPlugin(name="ArenaMediationTest")
public final class ArenaMediationTestPlugin extends Plugin {
    private static final boolean NETWORK_TEST_ARMED = false;
    private static final String REWARDED_TEST_UNIT = "";
    private static final String INTERSTITIAL_TEST_UNIT = "";
    private static final String GOOGLE_SAMPLE_UNIT="ca-app-pub-3940256099942544/5224354917";
    private boolean busy, rewardedAttempted, interstitialAttempted, sampleAttempted;
    private PluginCall activeBootstrap, activeVisible;
    private boolean visibleAttempted, visibleUnconfirmed, visibleShown;
    private RequestConfiguration priorTestConfig;
    private Runnable restoreTimer;
    private PluginCall activeProbe;
    private final android.os.Handler main=new android.os.Handler(android.os.Looper.getMainLooper());
    private boolean unitsConfigured(){return REWARDED_TEST_UNIT.matches("ca-app-pub-[0-9]{16}/[0-9]{10}")&&INTERSTITIAL_TEST_UNIT.matches("ca-app-pub-[0-9]{16}/[0-9]{10}");}
    private boolean enabled(){return NETWORK_TEST_ARMED&&properPackage()&&unitsConfigured();}
    private String network(ResponseInfo info){
        String n=info==null?null:info.getMediationAdapterClassName();
        if("com.google.ads.mediation.unity.UnityMediationAdapter".equals(n)||"com.google.ads.mediation.unity.UnityAdapter".equals(n))return "unity";
        if("com.google.ads.mediation.admob.AdMobAdapter".equals(n)||"com.google.android.gms.ads.MobileAds".equals(n))return "admob";
        return "other_or_unknown";
    }
    private void probeResult(PluginCall c,String state,String network,int code){
        if(activeProbe!=c)return;
        activeProbe=null;busy=false;
        if(rewardedAttempted&&interstitialAttempted)restoreTestConfig();
        JSObject r=new JSObject();r.put("state",state);r.put("network",network);r.put("code",code);r.put("testOnly",true);r.put("rewardGranted",false);c.resolve(r);
    }
    @PluginMethod public void prepareConsent(PluginCall c){
        if(!enabled()){answer(c,"network_disabled");return;}
        if(!Boolean.TRUE.equals(c.getBoolean("explicitTestConsent",false))||!device()||!validActivity()){answer(c,"admob_test_device_required");return;}
        Activity a=getActivity();
        a.runOnUiThread(()->{
            if(busy||visibleUnconfirmed||!device()||!validActivity()){answer(c,"busy_or_unverified");return;}
            busy=true;
            try{
                UnityMediationAdapter.setTestMode(true);
                UserMessagingPlatform.getConsentInformation(a).requestConsentInfoUpdate(a,new ConsentRequestParameters.Builder().build(),
                  ()->UserMessagingPlatform.loadAndShowConsentFormIfRequired(a,error->{busy=false;answer(c,error==null&&ump()?"consent_ready":"ump_required");}),
                  error->{busy=false;answer(c,"ump_required");});
            }catch(RuntimeException e){busy=false;answer(c,"ump_required");}
        });
    }

    /** Only documented SDK test hash, not AAID or Android_ID. Local process memory only. */
    private boolean registerSdkHash(String token){
        if(device())return true;
        if(token==null||!token.matches("[A-F0-9]{32}"))return false;
        RequestConfiguration previous=null;
        try {
            previous=MobileAds.getRequestConfiguration();
            java.util.ArrayList<String> ids=new java.util.ArrayList<>(previous.getTestDeviceIds());
            if(!ids.contains(token))ids.add(token);
            MobileAds.setRequestConfiguration(previous.toBuilder().setTestDeviceIds(ids).build());
            if(!device()){MobileAds.setRequestConfiguration(previous);return false;}
            priorTestConfig=previous;
            restoreTimer=this::restoreTestConfig;
            main.postDelayed(restoreTimer,600000);
            return true;
        }catch(RuntimeException e){if(previous!=null)try{MobileAds.setRequestConfiguration(previous);}catch(RuntimeException ignored){}return false;}
    }
    private void restoreTestConfig(){
        if(restoreTimer!=null){main.removeCallbacks(restoreTimer);restoreTimer=null;}
        RequestConfiguration old=priorTestConfig;priorTestConfig=null;
        if(old!=null)try{MobileAds.setRequestConfiguration(old);}catch(RuntimeException ignored){}
    }
    @Override protected void handleOnDestroy(){restoreTestConfig();super.handleOnDestroy();}
    private void sampleResult(PluginCall c,String state,boolean loaded,int code){
        if(activeBootstrap!=c)return;
        activeBootstrap=null;busy=false;
        JSObject r=new JSObject();r.put("state",state);r.put("sampleLoaded",loaded);r.put("code",code);
        r.put("testOnly",true);r.put("rewardGranted",false);c.resolve(r);
    }
    private void recoverHash(PluginCall c,String since,boolean loaded,int code){
        if(activeBootstrap!=c)return;
        new Thread(()->{
            final String token=ArenaSdkTestHashReader.readSince(since);
            main.post(()->{
                if(activeBootstrap!=c)return;
                // Even the exact SDK diagnostic is insufficient unless local SDK confirms it.
                boolean verified=enabled()&&validActivity()&&ump()&&UnityMediationAdapter.isTestMode()&&registerSdkHash(token)&&device();
                sampleResult(c,verified?"sdk_test_ready":(loaded?"sample_only_sdk_unverified":"sample_failed_sdk_unverified"),loaded,code);
            });
        },"arena-own-sdk-test-only").start();
    }
    private void sampleLoad(PluginCall c,Activity a){
        if(activeBootstrap!=c)return;
        if(!enabled()||!validActivity()||!ump()||!UnityMediationAdapter.isTestMode()){
            sampleResult(c,"ump_or_test_mode_required",false,-1);return;
        }
        if(sampleAttempted){sampleResult(c,"sample_already_used",false,-1);return;}
        sampleAttempted=true;
        final String since=new java.text.SimpleDateFormat("MM-dd HH:mm:ss.SSS",java.util.Locale.US).format(new java.util.Date());
        main.postDelayed(()->{if(activeBootstrap==c)sampleResult(c,"sample_timeout",false,-1);},50000);
        try{
            MobileAds.initialize(a,init->a.runOnUiThread(()->{
                if(activeBootstrap!=c)return;
                if(!enabled()||!validActivity()||!ump()||!UnityMediationAdapter.isTestMode()){
                    sampleResult(c,"ump_or_test_mode_required",false,-1);return;
                }
                // Google sample ID is safe without SDK device registration. This is NOT an own unit request.
                // No show, no reward, no fallback or retry.
                try{
                    RewardedAd.load(a,GOOGLE_SAMPLE_UNIT,new AdRequest.Builder().build(),new RewardedAdLoadCallback(){
                        @Override public void onAdLoaded(RewardedAd ad){recoverHash(c,since,true,0);}
                        @Override public void onAdFailedToLoad(LoadAdError error){recoverHash(c,since,false,error.getCode());}
                    });
                }catch(RuntimeException e){sampleResult(c,"sample_unavailable",false,-1);}
            }));
        }catch(RuntimeException e){sampleResult(c,"sample_unavailable",false,-1);}
    }
    @PluginMethod public void bootstrapSample(PluginCall c){
        if(!enabled()){answer(c,"network_disabled");return;}
        if(!Boolean.TRUE.equals(c.getBoolean("explicitSampleConsent",false))){answer(c,"sample_consent_needed");return;}
        Activity a=getActivity();if(a==null){answer(c,"activity_required");return;}
        a.runOnUiThread(()->{
            if(busy||visibleUnconfirmed||sampleAttempted||!validActivity()){answer(c,"sample_already_used_or_busy");return;}
            if(device()){sampleResultAlreadyVerified(c);return;}
            busy=true;activeBootstrap=c;
            main.postDelayed(()->{if(activeBootstrap==c)sampleResult(c,"sample_consent_timeout",false,-1);},120000);
            try{
                UnityMediationAdapter.setTestMode(true);
                if(!UnityMediationAdapter.isTestMode()){sampleResult(c,"unity_test_required",false,-1);return;}
                // Privacy consent only, never an own unit load until device() returns true.
                UserMessagingPlatform.getConsentInformation(a).requestConsentInfoUpdate(a,new ConsentRequestParameters.Builder().build(),
                  ()->UserMessagingPlatform.loadAndShowConsentFormIfRequired(a,error->{
                      if(activeBootstrap!=c)return;
                      if(error!=null||!ump()){sampleResult(c,"ump_required",false,-1);return;}
                      sampleLoad(c,a);
                  }),
                  error->{if(activeBootstrap==c)sampleResult(c,"ump_required",false,-1);});
            }catch(RuntimeException e){sampleResult(c,"ump_required",false,-1);}
        });
    }
    private void sampleResultAlreadyVerified(PluginCall c){
        JSObject r=new JSObject();r.put("state","sdk_test_ready");r.put("sampleLoaded",false);r.put("code",0);r.put("testOnly",true);r.put("rewardGranted",false);c.resolve(r);
    }


    /** Explicit visible official Google DEMO only. No rewarded wallet call or SSV. */
    private void visibleResult(PluginCall c,String state,int code){
        if(activeVisible!=c)return;
        activeVisible=null;busy=false;
        JSObject r=new JSObject();r.put("state",state);r.put("shown",visibleShown);r.put("code",code);
        r.put("testOnly",true);r.put("rewardGranted",false);c.resolve(r);
    }
    private void visibleFocus(PluginCall c,Activity a,int attempts){
        if(activeVisible!=c)return;
        if(!validActivity()){visibleResult(c,"demo_checks_changed",-1);return;}
        if(a.hasWindowFocus()){visibleLoad(c,a);return;}
        if(attempts>=8){visibleResult(c,"demo_not_foreground",-1);return;}
        main.postDelayed(()->visibleFocus(c,a,attempts+1),250);
    }
    private void visibleLoad(PluginCall c,Activity a){
        if(activeVisible!=c)return;
        if(!enabled()||!validActivity()||!ump()||!UnityMediationAdapter.isTestMode()){
            visibleResult(c,"demo_privacy_or_test_mode_required",-1);return;
        }
        if(visibleAttempted){visibleResult(c,"demo_already_used",-1);return;}
        visibleAttempted=true;visibleShown=false;
        final long deadline=android.os.SystemClock.elapsedRealtime()+30000;
        Runnable timeout=()->visibleResult(c,"demo_load_timeout",-1);
        main.postDelayed(timeout,30000);
        try{MobileAds.initialize(a,init->a.runOnUiThread(()->{
            if(activeVisible!=c)return;
            if(!enabled()||!validActivity()||!a.hasWindowFocus()||!ump()||!UnityMediationAdapter.isTestMode()||android.os.SystemClock.elapsedRealtime()>deadline){
                visibleResult(c,"demo_checks_changed",-1);return;
            }
            // The sole visible show call always uses Google's fixed public test unit.
            try{RewardedAd.load(a,GOOGLE_SAMPLE_UNIT,new AdRequest.Builder().build(),new RewardedAdLoadCallback(){
                @Override public void onAdLoaded(RewardedAd ad){
                    if(activeVisible!=c)return;
                    if(!enabled()||!validActivity()||!a.hasWindowFocus()||!ump()||!UnityMediationAdapter.isTestMode()||android.os.SystemClock.elapsedRealtime()>deadline){
                        visibleResult(c,"demo_checks_changed",-1);return;
                    }
                    main.removeCallbacks(timeout);
                    try{
                        ad.setFullScreenContentCallback(new FullScreenContentCallback(){
                            @Override public void onAdShowedFullScreenContent(){if(activeVisible==c)visibleShown=true;}
                            @Override public void onAdDismissedFullScreenContent(){visibleResult(c,visibleShown?"demo_shown_closed":"demo_not_confirmed",0);}
                            @Override public void onAdFailedToShowFullScreenContent(AdError error){visibleResult(c,"demo_show_failed",error.getCode());}
                        });
                        main.postDelayed(()->{
                            if(activeVisible==c){visibleUnconfirmed=true;visibleResult(c,"demo_show_timeout",-1);}
                        },180000);
                        ad.show(a,rewardItem->{/* Intentional: official Google sample never earns game credits. */});
                    }catch(RuntimeException e){visibleResult(c,"demo_show_failed",-1);}
                }
                @Override public void onAdFailedToLoad(LoadAdError error){visibleResult(c,"demo_load_failed",error.getCode());}
            });}catch(RuntimeException e){visibleResult(c,"demo_load_failed",-1);}
        }));}catch(RuntimeException e){visibleResult(c,"demo_load_failed",-1);}
    }
    @PluginMethod public void showVisibleSample(PluginCall c){
        if(!enabled()){answer(c,"network_disabled");return;}
        if(!Boolean.TRUE.equals(c.getBoolean("explicitVisibleSampleConsent",false))){answer(c,"sample_consent_needed");return;}
        Activity a=getActivity();if(a==null){answer(c,"activity_required");return;}
        a.runOnUiThread(()->{
            if(busy||visibleAttempted||visibleUnconfirmed||!validActivity()){answer(c,"demo_already_used_or_busy");return;}
            busy=true;activeVisible=c;visibleShown=false;
            main.postDelayed(()->{if(activeVisible==c&&!visibleAttempted)visibleResult(c,"demo_consent_timeout",-1);},120000);
            try{
                UnityMediationAdapter.setTestMode(true);
                if(!UnityMediationAdapter.isTestMode()){visibleResult(c,"unity_test_required",-1);return;}
                // Official demo test unit may show without SDK device hash; no own-unit show path.
                UserMessagingPlatform.getConsentInformation(a).requestConsentInfoUpdate(a,new ConsentRequestParameters.Builder().build(),
                  ()->UserMessagingPlatform.loadAndShowConsentFormIfRequired(a,error->{
                    if(activeVisible!=c)return;
                    if(error!=null||!ump()){visibleResult(c,"ump_required",-1);return;}
                    visibleFocus(c,a,0);
                  }),error->{if(activeVisible==c)visibleResult(c,"ump_required",-1);});
            }catch(RuntimeException e){visibleResult(c,"ump_required",-1);}
        });
    }

    @PluginMethod public void probeLoad(PluginCall c){
        if(!enabled()){answer(c,"network_disabled");return;}
        String kind=c.getString("kind","");
        if(!"rewarded".equals(kind)&&!"interstitial".equals(kind)){answer(c,"invalid_kind");return;}
        boolean consent=Boolean.TRUE.equals(c.getBoolean("explicitTestConsent",false));
        Activity a=getActivity();if(a==null){answer(c,"activity_required");return;}
        a.runOnUiThread(()->{
            boolean reward="rewarded".equals(kind);
            if(busy||visibleUnconfirmed||(reward?rewardedAttempted:interstitialAttempted)){answer(c,"test_already_used");return;}
            boolean d=device(),u=ump(),v=validActivity();
            if(!consent||!d||!u||!v){answer(c,ArenaMediationTestGate.blocked(true,consent,d,u,false,v));return;}
            try{
                UnityMediationAdapter.setTestMode(true);
                if(!ArenaMediationTestGate.allowed(true,consent,d,u,UnityMediationAdapter.isTestMode(),v)){answer(c,"unity_test_required");return;}
                busy=true;activeProbe=c;if(reward)rewardedAttempted=true;else interstitialAttempted=true;
                main.postDelayed(()->{if(activeProbe==c)probeResult(c,"test_timeout","none",-1);},45000);
                MobileAds.initialize(a,init->a.runOnUiThread(()->{
                    if(activeProbe!=c)return;
                    AdRequest req=new AdRequest.Builder().build();
                    if(!ArenaMediationTestGate.allowed(true,consent,req.isTestDevice(a),ump(),UnityMediationAdapter.isTestMode(),validActivity())){
                        probeResult(c,"test_checks_changed","none",-1);return;
                    }
                    // Load only. Do not call show, receive rewards, or retry.
                    try{
                        if(reward)RewardedAd.load(a,REWARDED_TEST_UNIT,req,new RewardedAdLoadCallback(){
                            @Override public void onAdLoaded(RewardedAd ad){probeResult(c,"loaded_no_show",network(ad.getResponseInfo()),0);}
                            @Override public void onAdFailedToLoad(LoadAdError error){probeResult(c,"no_fill_or_error","none",error.getCode());}
                        });
                        else InterstitialAd.load(a,INTERSTITIAL_TEST_UNIT,req,new InterstitialAdLoadCallback(){
                            @Override public void onAdLoaded(InterstitialAd ad){probeResult(c,"loaded_no_show",network(ad.getResponseInfo()),0);}
                            @Override public void onAdFailedToLoad(LoadAdError error){probeResult(c,"no_fill_or_error","none",error.getCode());}
                        });
                    }catch(RuntimeException ex){probeResult(c,"test_unavailable","none",-1);}
                }));
            }catch(RuntimeException ex){if(activeProbe==c)probeResult(c,"test_unavailable","none",-1);else{busy=false;answer(c,"test_unavailable");}}
        });
    }
    private boolean validActivity(){Activity a=getActivity();return a!=null&&!a.isFinishing()&&!a.isDestroyed();}
    private boolean properPackage(){
        try{
            String id=getContext().getPackageName();if(!"com.fatihkoc.arena.mobile".equals(id))return false;
            android.content.pm.PackageInfo pi=getContext().getPackageManager().getPackageInfo(id,0);
            long code=android.os.Build.VERSION.SDK_INT>=28?pi.getLongVersionCode():pi.versionCode;
            return code==1454L&&"1.0.295-mediation-test".equals(pi.versionName);
        }catch(Exception ex){return false;}
    }
    private boolean device(){try{return new AdRequest.Builder().build().isTestDevice(getContext());}catch(Throwable e){return false;}}
    private boolean ump(){try{return UserMessagingPlatform.getConsentInformation(getContext()).canRequestAds();}catch(Throwable e){return false;}}
    private boolean adapter(){try{Class.forName("com.google.ads.mediation.unity.UnityMediationAdapter",false,getClass().getClassLoader());return true;}catch(Throwable e){return false;}}
    private void answer(PluginCall c,String state){JSObject r=new JSObject();r.put("state",state);r.put("testOnly",true);r.put("adapterPresent",adapter());r.put("networkArmed",enabled());r.put("rewardGranted",false);c.resolve(r);}
    @PluginMethod public void status(PluginCall c){
        // Deliberately no call to MobileAds, Unity, UMP, or advertising IDs from status.
        answer(c,enabled()?"test_checks_required":"network_disabled");
    }
}
