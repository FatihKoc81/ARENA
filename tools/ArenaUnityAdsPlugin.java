package com.fatihkoc.arena.mobile;

import android.os.Handler;
import android.os.Looper;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.unity3d.ads.IUnityAdsInitializationListener;
import com.unity3d.ads.IUnityAdsLoadListener;
import com.unity3d.ads.IUnityAdsShowListener;
import com.unity3d.ads.UnityAds;
import com.unity3d.ads.UnityAdsLoadOptions;
import com.unity3d.ads.UnityAdsShowOptions;

/** Independent Unity Ads test-only bridge. Never forwards purchases or real wallet rewards. */
@CapacitorPlugin(name="ArenaUnityAds")
public final class ArenaUnityAdsPlugin extends Plugin {
    private static final boolean CONFIG_APPROVED = false;
    private static final String GAME_ID = "";
    private static final String REWARDED = "";
    private final Handler main = new Handler(Looper.getMainLooper());
    private ArenaUnityRewardTicket active;
    private final java.util.LinkedHashSet<String> seen=new java.util.LinkedHashSet<>();
    private boolean initializedHere=false, blocked=false;
    private boolean configured(){
        return CONFIG_APPROVED && GAME_ID.matches("[0-9]{4,12}") && REWARDED.matches("[A-Za-z0-9_-]{3,80}") &&
            ("com.fatihkoc.arena.mobile".equals(getContext().getPackageName())||
             "com.fatihkoc.arena.mobile.test".equals(getContext().getPackageName()));
    }
    @PluginMethod public void status(PluginCall call){
        JSObject r=new JSObject();r.put("configured",configured()&&!blocked);r.put("testOnly",true);call.resolve(r);
    }
    private void finish(ArenaUnityRewardTicket task,PluginCall call,String state){
        if(active!=task||!task.finish())return;
        active=null;
        JSObject r=new JSObject();r.put("requestId",task.id);r.put("testOnly",true);r.put("state",state);call.resolve(r);
    }
    @PluginMethod public void showRewarded(PluginCall call){
        String id=call.getString("requestId","");
        if(!configured()||!Boolean.TRUE.equals(call.getBoolean("explicitTestConsent",false))||!id.matches("[a-f0-9]{32}")||getActivity()==null){
            call.reject("Unity test connection unavailable");return;
        }
        main.post(()->{
            if(blocked||active!=null||getActivity()==null||getActivity().isFinishing()){call.reject("Unity test busy");return;}
            if(seen.contains(id)){call.reject("Unity test request already used");return;}
            if(seen.size()>=64)seen.remove(seen.iterator().next());seen.add(id);
            ArenaUnityRewardTicket task=new ArenaUnityRewardTicket(id,REWARDED);active=task;
            main.postDelayed(()->{
                if(active==task&&task.active()&&!task.showing())finish(task,call,"unavailable");
            },30000);
            try{
                // Google UMP does not imply Unity consent. Before initialization use contextual/opt-out flags
                // after explicit test dialog, never personalized ads or actual monetization.
                UnityAds.setUserConsent(false);UnityAds.setUserOptOut(true);UnityAds.setNonBehavioral(true);
                if(UnityAds.isInitialized()){
                    if(!initializedHere){blocked=true;finish(task,call,"unavailable");return;}
                    loadTest(task,call);return;
                }
                UnityAds.initialize(getContext().getApplicationContext(),GAME_ID,true,new IUnityAdsInitializationListener(){
                    @Override public void onInitializationComplete(){main.post(()->{initializedHere=true;if(active==task&&task.active())loadTest(task,call);});}
                    @Override public void onInitializationFailed(UnityAds.UnityAdsInitializationError error,String message){main.post(()->finish(task,call,"unavailable"));}
                });
            }catch(RuntimeException ignored){finish(task,call,"unavailable");}
        });
    }
    private void loadTest(ArenaUnityRewardTicket task,PluginCall call){
        if(active!=task||!task.active())return;
        try{
            UnityAds.load(REWARDED,new UnityAdsLoadOptions(),new IUnityAdsLoadListener(){
                @Override public void onUnityAdsAdLoaded(String placement){
                    main.post(()->{
                        if(active!=task||!task.beginShow(placement))return;
                        if(getActivity()==null||getActivity().isFinishing()){finish(task,call,"unavailable");return;}
                        // A lost show callback must not permit a second possibly overlapping impression.
                        main.postDelayed(()->{if(active==task&&task.showing()){blocked=true;finish(task,call,"unconfirmed");}},180000);
                        try{UnityAds.show(getActivity(),REWARDED,new UnityAdsShowOptions(),new IUnityAdsShowListener(){
                            @Override public void onUnityAdsShowFailure(String p,UnityAds.UnityAdsShowError e,String m){main.post(()->{if(REWARDED.equals(p))finish(task,call,"failed");});}
                            @Override public void onUnityAdsShowStart(String p){}
                            @Override public void onUnityAdsShowClick(String p){}
                            @Override public void onUnityAdsShowComplete(String p,UnityAds.UnityAdsShowCompletionState state){
                                main.post(()->{if(active==task&&REWARDED.equals(p))finish(task,call,task.earned(p,state==UnityAds.UnityAdsShowCompletionState.COMPLETED)?"completed":"skipped");});
                            }
                        });}catch(RuntimeException ignored){finish(task,call,"failed");}
                    });
                }
                @Override public void onUnityAdsFailedToLoad(String placement,UnityAds.UnityAdsLoadError error,String message){main.post(()->{if(REWARDED.equals(placement)&&!task.showing())finish(task,call,"unavailable");});}
            });
        }catch(RuntimeException ignored){finish(task,call,"unavailable");}
    }
}
