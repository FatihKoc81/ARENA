package com.fatihkoc.arena.mobile;
import android.app.Activity;
import android.content.Context;
import android.content.SharedPreferences;
import android.content.pm.PackageInfo;
import android.content.pm.ApplicationInfo;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.util.Base64;
import com.getcapacitor.*;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.gms.ads.*;
import com.google.android.gms.ads.rewarded.*;
import com.google.android.gms.ads.interstitial.*;
import com.google.android.ump.*;
import com.google.ads.mediation.unity.UnityMediationAdapter;
import java.security.KeyFactory;
import java.security.MessageDigest;
import java.security.Signature;
import java.security.spec.X509EncodedKeySpec;
import java.nio.charset.StandardCharsets;
import org.json.JSONObject;

/** Separate production contract. Preview compiled unarmed; no test diagnostic or live switch. */
@CapacitorPlugin(name="ArenaProductionAds")
public final class ArenaProductionAdsPlugin extends Plugin {
    private static final boolean PRODUCTION_APPROVED=false;
    private static final int APPROVED_VERSION=0;
    private static final String PERMIT_PUBLIC_KEY="";
    private static final String REWARDED_UNIT="ca-app-pub-8747781588851121/6187125931";
    private static final String INTERSTITIAL_UNIT="ca-app-pub-8747781588851121/2381768983";
    private final Handler main=new Handler(Looper.getMainLooper());
    private boolean busy=false, blocked=false, privacyBusy=false;
    private PluginCall active;
    private long lastInterstitial=0;
    private boolean approvedPackage(){
        if(!PRODUCTION_APPROVED||APPROVED_VERSION<=1453||PERMIT_PUBLIC_KEY.isEmpty())return false;
        try{
            Context c=getContext();String id=c.getPackageName();
            if(!"com.fatihkoc.arena.mobile".equals(id)||(c.getApplicationInfo().flags&ApplicationInfo.FLAG_DEBUGGABLE)!=0)return false;
            PackageInfo p=c.getPackageManager().getPackageInfo(id,0);
            long version=Build.VERSION.SDK_INT>=28?p.getLongVersionCode():p.versionCode;
            String installer=Build.VERSION.SDK_INT>=30?c.getPackageManager().getInstallSourceInfo(id).getInstallingPackageName():c.getPackageManager().getInstallerPackageName(id);
            return version==APPROVED_VERSION&&"com.android.vending".equals(installer)&&p.versionName!=null&&!p.versionName.toLowerCase(java.util.Locale.ROOT).contains("test")&&!p.versionName.toLowerCase(java.util.Locale.ROOT).contains("preview");
        }catch(Exception ex){return false;}
    }
    private boolean foreground(){
        Activity a=getActivity();return a!=null&&!a.isFinishing()&&!a.isDestroyed()&&a.hasWindowFocus();
    }
    private boolean canRequest(){
        try{return approvedPackage()&&foreground()&&UserMessagingPlatform.getConsentInformation(getContext()).canRequestAds()&&
            !new AdRequest.Builder().build().isTestDevice(getContext())&&!UnityMediationAdapter.isTestMode();}
        catch(Throwable e){return false;}
    }
    private void response(PluginCall c,String state){
        JSObject x=new JSObject();x.put("state",state);x.put("rewardGranted",false);x.put("productionArmed",approvedPackage());c.resolve(x);
    }
    @PluginMethod public void status(PluginCall c){response(c,approvedPackage()?"production_ready_requires_permit":"production_disabled");}
    @PluginMethod public void preparePrivacy(PluginCall c){
        if(!approvedPackage()||!foreground()){response(c,"production_disabled");return;}
        Activity a=getActivity();a.runOnUiThread(()->{
            if(privacyBusy||busy||blocked){response(c,"busy");return;}
            privacyBusy=true;
            try{UserMessagingPlatform.getConsentInformation(a).requestConsentInfoUpdate(a,new ConsentRequestParameters.Builder().build(),()->{
                UserMessagingPlatform.loadAndShowConsentFormIfRequired(a,error->{privacyBusy=false;response(c,error==null&&canRequest()?"consent_ready":"consent_or_test_blocked");});
            },error->{privacyBusy=false;response(c,"consent_required");});}
            catch(RuntimeException e){privacyBusy=false;response(c,"consent_required");}
        });
    }
    static final class Permit {
        final String nonce,purpose;final long expires;
        Permit(String n,String p,long e){nonce=n;purpose=p;expires=e;}
    }
    private Permit permit(String token,String purpose){
        if(!approvedPackage()||token==null||token.length()>4096||!token.matches("[A-Za-z0-9_-]+\\.[A-Za-z0-9_-]+\\.[A-Za-z0-9_-]+"))return null;
        try{
            String[] p=token.split("\\.");
            JSONObject h=new JSONObject(new String(Base64.decode(p[0],Base64.URL_SAFE|Base64.NO_WRAP|Base64.NO_PADDING),StandardCharsets.UTF_8));
            if(!"RS256".equals(h.optString("alg"))||!"JWT".equals(h.optString("typ"))||h.has("jku")||h.has("jwk"))return null;
            Signature s=Signature.getInstance("SHA256withRSA");
            s.initVerify(KeyFactory.getInstance("RSA").generatePublic(new X509EncodedKeySpec(Base64.decode(PERMIT_PUBLIC_KEY,Base64.DEFAULT))));
            s.update((p[0]+"."+p[1]).getBytes(StandardCharsets.US_ASCII));
            if(!s.verify(Base64.decode(p[2],Base64.URL_SAFE|Base64.NO_WRAP|Base64.NO_PADDING)))return null;
            JSONObject c=new JSONObject(new String(Base64.decode(p[1],Base64.URL_SAFE|Base64.NO_WRAP|Base64.NO_PADDING),StandardCharsets.UTF_8));
            long now=System.currentTimeMillis(),iat=c.optLong("iat",0),exp=c.optLong("exp",0);String n=c.optString("jti");
            long max="interstitial_break".equals(purpose)?15000:120000;
            if(!"arena-ads-production-v1".equals(c.optString("iss"))||!"com.fatihkoc.arena.mobile".equals(c.optString("aud"))||
                !purpose.equals(c.optString("purpose"))||c.optInt("version",-1)!=APPROVED_VERSION||!n.matches("[A-Za-z0-9_-]{43}")||
                iat<=0||iat>now+5000||exp<=now||exp<=iat||exp-iat>max)return null;
            return new Permit(n,purpose,exp);
        }catch(Exception ex){return null;}
    }
    private boolean consumePermit(Permit p){
        if(p==null||p.expires<=System.currentTimeMillis())return false;
        try{
            byte[] b=MessageDigest.getInstance("SHA-256").digest(p.nonce.getBytes(StandardCharsets.US_ASCII));
            StringBuilder k=new StringBuilder();for(byte x:b)k.append(String.format(java.util.Locale.ROOT,"%02x",x&255));
            SharedPreferences q=getContext().getSharedPreferences("arena_ads_permit_replay_v1",Context.MODE_PRIVATE);
            SharedPreferences.Editor e=q.edit();long now=System.currentTimeMillis();int activeCount=0;
            for(java.util.Map.Entry<String,?> v:q.getAll().entrySet()){
                if(!(v.getValue() instanceof Long)||((Long)v.getValue())<=now)e.remove(v.getKey());else activeCount++;
            }
            if(q.getLong(k.toString(),0)>now||activeCount>=128)return false;
            // Random nonce hash only, never user/auth/reward data.
            return e.putLong(k.toString(),p.expires).commit();
        }catch(Exception e){return false;}
    }
    private void finish(PluginCall c,String state){
        if(active!=c)return;active=null;busy=false;
        response(c,state);
    }
    private FullScreenContentCallback screen(PluginCall c){
        return new FullScreenContentCallback(){
            @Override public void onAdDismissedFullScreenContent(){finish(c,"closed_ssv_pending");}
            @Override public void onAdFailedToShowFullScreenContent(AdError e){finish(c,"show_failed");}
        };
    }
    @PluginMethod public void run(PluginCall c){
        if(!approvedPackage()){response(c,"production_disabled");return;}
        String purpose=c.getString("purpose","");
        boolean reward="solo_continue".equals(purpose),inter="interstitial_break".equals(purpose);
        if(!reward&&!inter||reward&&!Boolean.TRUE.equals(c.getBoolean("explicitOptIn",false))){response(c,"invalid_placement");return;}
        Permit p=permit(c.getString("permit",""),purpose);
        Activity a=getActivity();if(a==null){response(c,"not_foreground");return;}
        a.runOnUiThread(()->{
            if(busy||blocked||privacyBusy||!canRequest()){response(c,"consent_or_test_blocked");return;}
            long now=SystemClock.elapsedRealtime(),deadline=now+(reward?15000:1800);
            if(inter&&lastInterstitial!=0&&now-lastInterstitial<180000){response(c,"frequency_limited");return;}
            if(!consumePermit(p)){response(c,"permit_denied");return;}
            if(inter)lastInterstitial=now;busy=true;active=c;
            Runnable loadTimeout=()->finish(c,"load_timeout");main.postDelayed(loadTimeout,reward?15000:1800);
            Runnable showTimeout=()->{if(active==c){blocked=true;finish(c,"show_unconfirmed");}};
            try{MobileAds.initialize(a,init->a.runOnUiThread(()->{
                if(active!=c)return;
                if(p.expires<=System.currentTimeMillis()||SystemClock.elapsedRealtime()>deadline||!canRequest()){finish(c,"checks_changed");return;}
                AdRequest req=new AdRequest.Builder().build();
                if(req.isTestDevice(a)){finish(c,"test_device_blocked");return;}
                if(reward)RewardedAd.load(a,REWARDED_UNIT,req,new RewardedAdLoadCallback(){
                    @Override public void onAdLoaded(RewardedAd ad){
                        if(active!=c)return;
                        if(p.expires<=System.currentTimeMillis()||SystemClock.elapsedRealtime()>deadline||!canRequest()){finish(c,"expired");return;}
                        main.removeCallbacks(loadTimeout);
                        try{
                            ad.setServerSideVerificationOptions(new ServerSideVerificationOptions.Builder().setCustomData(p.nonce).build());
                            ad.setFullScreenContentCallback(screen(c));main.postDelayed(showTimeout,180000);
                            ad.show(a,rewardItem->{/* client completion is not a grant; server SSV decides */});
                        }catch(RuntimeException e){finish(c,"show_failed");}
                    }
                    @Override public void onAdFailedToLoad(LoadAdError e){finish(c,"no_fill");}
                });
                else InterstitialAd.load(a,INTERSTITIAL_UNIT,req,new InterstitialAdLoadCallback(){
                    @Override public void onAdLoaded(InterstitialAd ad){
                        if(active!=c)return;
                        if(p.expires<=System.currentTimeMillis()||SystemClock.elapsedRealtime()>deadline||!canRequest()){finish(c,"expired");return;}
                        main.removeCallbacks(loadTimeout);
                        try{ad.setFullScreenContentCallback(screen(c));main.postDelayed(showTimeout,180000);ad.show(a);}
                        catch(RuntimeException e){finish(c,"show_failed");}
                    }
                    @Override public void onAdFailedToLoad(LoadAdError e){finish(c,"no_fill");}
                });
            }));}catch(RuntimeException e){finish(c,"load_failed");}
        });
    }
}
