package com.fatihkoc.arena.mediationlab;

import android.app.Activity;
import android.os.Bundle;
import android.widget.*;
import android.view.*;
import android.graphics.Color;
import android.util.Log;
import com.google.android.gms.ads.*;
import com.google.android.gms.ads.rewarded.RewardedAd;
import com.google.android.gms.ads.rewarded.RewardedAdLoadCallback;
import com.google.ads.mediation.unity.UnityMediationAdapter;
import com.unity3d.ads.UnityAds;
import com.google.android.ump.*;

public final class LabActivity extends Activity {
  private static final String TAG="ArenaUnityLab";
  private static final String GOOGLE_SAMPLE_REWARDED="ca-app-pub-3940256099942544/5224354917";
  private ConsentInformation consent;
  private TextView info,state;
  private boolean initializing, initialized, busy;
  private int loads;
  private final int fg=Color.rgb(241,245,255), dim=Color.rgb(184,195,217);
  private int dp(int v){return (int)(getResources().getDisplayMetrics().density*v+0.5f);}
  private TextView text(LinearLayout root,String label,int sp,int color) {
    TextView v=new TextView(this);v.setText(label);v.setTextSize(sp);v.setTextColor(color);v.setPadding(0,dp(6),0,dp(8));root.addView(v);return v;
  }
  private void button(LinearLayout root,String label,Runnable op){Button b=new Button(this);b.setText(label);b.setAllCaps(false);b.setOnClickListener(v->op.run());root.addView(b);}
  @Override public void onCreate(Bundle b) {
    super.onCreate(b);
    ScrollView scroll=new ScrollView(this);scroll.setFillViewport(true);
    LinearLayout content=new LinearLayout(this);content.setOrientation(LinearLayout.VERTICAL);content.setPadding(dp(24),dp(28),dp(24),dp(28));content.setBackgroundColor(Color.rgb(20,26,49));scroll.addView(content);setContentView(scroll);
    text(content,"ARENA • Unity test laboratuvarı",26,fg);
    text(content,"Ayrı test paketi. Gerçek reklam, ödül veya gösterim yok; mevcut ARENA kurulumunu değiştirmez.",16,dim);
    consent=UserMessagingPlatform.getConsentInformation(this);
    // Test mode is set before any Google or Unity initialization. Never initialize Unity directly with an invented game ID.
    UnityMediationAdapter.setTestMode(true);
    UnityMediationAdapter adapter=new UnityMediationAdapter();
    String versions="AdMob SDK: "+MobileAds.getVersion()+"\nUnity SDK: "+UnityAds.getVersion()+"\nUnity adapter (API): "+adapter.getVersionInfo()+"\nUnity SDK (adapter): "+adapter.getSDKVersionInfo()+"\nUnity test modu: "+(UnityMediationAdapter.isTestMode()?"AÇIK":"KAPALI");
    info=text(content,versions,17,fg);
    Log.i(TAG,"VERSIONS "+versions.replace('\n','|'));
    state=text(content,"",16,fg);status("Henüz hiçbir reklam istenmedi.");
    button(content,"İzin durumunu kontrol et",this::requestConsent);
    button(content,"Google örnek reklamı yükle (gösterme)",this::loadSample);
    text(content,"Unity kaynak testi: mevcut yayıncı hesabındaki Game ID/placement, AdMob test cihazı ve Unity test modu doğrulanmadan çalıştırılmaz. Google örnek birimi Unity reklamı döndürmez.",15,dim);
    text(content,"Yalnızca Google örnek reklam yüklemesi. Gösterme, tıklama ve ödül kodu bulunmaz.",15,dim);
  }
  private void status(String detail){
    boolean permitted=false;try{permitted=consent!=null&&consent.canRequestAds();}catch(RuntimeException ignored){}
    String s=detail+"\nUMP reklam izni: "+(permitted?"VAR":"YOK")+"\nGMA başlatıldı: "+(initialized?"EVET":"HAYIR")+"\nUnity başlatıldı: "+(UnityAds.isInitialized()?"EVET":"HAYIR")+"\nÖrnek yükleme çağrısı: "+loads;
    state.setText(s);Log.i(TAG,"STATE "+s.replace('\n','|'));
  }
  private boolean permits(){try{return consent.canRequestAds()&&UnityMediationAdapter.isTestMode();}catch(RuntimeException e){return false;}}
  private void requestConsent(){
    if(busy)return;busy=true;
    consent.requestConsentInfoUpdate(this,new ConsentRequestParameters.Builder().build(),
      ()->UserMessagingPlatform.loadAndShowConsentFormIfRequired(this,e->{busy=false;status(e==null?"UMP kontrolü tamamlandı.":"UMP formu alınamadı.");}),
      e->{busy=false;status("UMP isteği başarısız; güvenli şekilde durdu.");});
  }
  private void loadSample(){
    if(busy||initializing)return;
    if(!permits()){status("ENGELLENDİ: UMP izni ve Unity test modu gerekli.");return;}
    if(!initialized){
      initializing=true;status("Yalnız örnek uygulama kimliği ile AdMob başlatılıyor.");
      MobileAds.initialize(this,init->{runOnUiThread(()->{initializing=false;initialized=true;Log.i(TAG,"GMA adapter status count="+init.getAdapterStatusMap().size());if(permits())loadSample();else status("İzin değişti; durduruldu.");});});
      return;
    }
    if(!permits()){status("İzin değişti; durduruldu.");return;}
    busy=true;loads++;status("Google SDK örnek birimini yükleme isteği gönderildi.");
    RewardedAd.load(this,GOOGLE_SAMPLE_REWARDED,new AdRequest.Builder().build(),new RewardedAdLoadCallback(){
      @Override public void onAdLoaded(RewardedAd ignored){busy=false;status("Google örnek reklam hazır; GÖSTERİLMEDİ. Unity kaynak testi yapılmadı.");}
      @Override public void onAdFailedToLoad(LoadAdError error){busy=false;status("Google örnek reklam yüklenemedi: "+error.getCode());}
    });
  }
}
