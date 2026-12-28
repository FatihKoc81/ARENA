'use strict';
const fs=require('node:fs'),path=require('node:path');
const root=process.argv[2];if(!root)throw Error('isolated generated Android project required');
const p=f=>path.join(root,f);
const read=f=>fs.readFileSync(p(f),'utf8'), write=(f,s)=>fs.writeFileSync(p(f),s);
const mutate=(f,fn)=>write(f,fn(read(f)));
const config=JSON.parse(read('capacitor.config.json'));
if(config.appId!=='com.fatihkoc.arena.mobile')throw Error('unexpected namespace');
mutate('android/variables.gradle',s=>{
 for(const [name,value] of [['minSdkVersion',24],['compileSdkVersion',36],['targetSdkVersion',36]])s=s.replace(new RegExp(name+'\\s*=\\s*\\d+'),name+' = '+value);
 s=s.replace('ext {','ext {\n    rgcfaIncludeGoogle = true\n    androidxCredentialsVersion = \'1.3.0\'\n');
 return s;
});
mutate('android/build.gradle',s=>s.replace(/com.android.tools.build:gradle:[0-9.]+/,'com.android.tools.build:gradle:8.13.2').replace(/dependencies\s*\{/,"dependencies {\n        classpath 'com.google.gms:google-services:4.4.2'"));
mutate('android/app/build.gradle',s=>{
 if(!s.includes('applicationId "com.fatihkoc.arena.mobile"'))throw Error('unexpected application ID');
 return s.replace('applicationId "com.fatihkoc.arena.mobile"','applicationId "com.fatihkoc.arena.mobile.test"').replace(/versionCode\s+\d+/,'versionCode 1484').replace(/versionName\s+"[^"]+"/,'versionName "1.0.323"')+`
dependencies {
 implementation 'com.android.billingclient:billing:8.0.0'
 implementation 'com.google.android.gms:play-services-ads:25.6.0'
 implementation 'com.unity3d.ads:unity-ads:4.22.0'
 implementation 'com.google.ads.mediation:unity:4.22.0.0'
 implementation 'com.google.android.ump:user-messaging-platform:4.0.0'
}
configurations.configureEach { exclude group: 'com.google.android.libraries.ads.mobile.sdk', module: 'ads-mobile-sdk' }
`;
});
const manifest='android/app/src/main/AndroidManifest.xml';
mutate(manifest,s=>{
 if(/ca-app-pub-(?!3940256099942544)/.test(s))throw Error('live ad ID found');
 if(!s.includes('xmlns:tools='))s=s.replace('<manifest ','<manifest xmlns:tools="http://schemas.android.com/tools" ');
 s=s.replace('<application','<application android:name="com.fatihkoc.arena.mobile.ArenaUnityTestApplication" android:enableOnBackInvokedCallback="false"');
 for(const perm of ['android.permission.POST_NOTIFICATIONS','android.permission.RECORD_AUDIO','android.permission.MODIFY_AUDIO_SETTINGS','com.android.vending.BILLING'])
  if(!s.includes(perm))s=s.replace('<application','<uses-permission android:name="'+perm+'"/>\n    <application');
 s=s.replace(/android:screenOrientation="[^"]*"/g,'android:screenOrientation="unspecified"');
 if(!s.includes('android:screenOrientation="unspecified"'))s=s.replace('android:launchMode="singleTask"','android:launchMode="singleTask" android:screenOrientation="unspecified"');
 s=s.replace('</application>',`
 <meta-data android:name="com.google.android.gms.ads.APPLICATION_ID" android:value="ca-app-pub-3940256099942544~3347511713"/>
 <meta-data android:name="com.google.android.gms.ads.DELAY_APP_MEASUREMENT_INIT" android:value="true"/>
 <provider android:name="androidx.startup.InitializationProvider" android:authorities="\${applicationId}.androidx-startup" android:exported="false" tools:node="merge">
  <meta-data android:name="com.unity3d.services.core.configuration.AdsSdkInitializer" tools:node="remove"/>
 </provider>
 </application>`);
 return s;
});
mutate('android/app/src/main/res/values/strings.xml',s=>s.replace(/(<string name="app_name">)[^<]*(<\/string>)/,'$1ARENA Test$2').replace(/(<string name="title_activity_main">)[^<]*(<\/string>)/,'$1ARENA Test$2'));
// Exact Test322 native application classes are reintegrated as one verified original dex after normal Android SDK merge.
// The generated placeholder MainActivity must not be compiled, otherwise there would be duplicate classes.
const src='android/app/src/main/java/com/fatihkoc/arena/mobile';
fs.unlinkSync(p(src+'/MainActivity.java'));
write(src+'/ArenaUnityTestApplication.java',`
package com.fatihkoc.arena.mobile;
public final class ArenaUnityTestApplication extends android.app.Application {
 @Override protected void attachBaseContext(android.content.Context context){
   super.attachBaseContext(context);
   // attachBaseContext runs before providers/Activity. This flag is only in the signed Test323 candidate.
   com.google.ads.mediation.unity.UnityMediationAdapter.setTestMode(true);
   android.util.Log.i("ArenaMediation323","Unity test mode="+com.google.ads.mediation.unity.UnityMediationAdapter.isTestMode());
 }
}
`);
// Native fail-closed protection, independent of trusted web assets.
// The plugin is its own Gradle module; app dependencies alone are not on its compile classpath.
mutate('node_modules/@capacitor-community/admob/android/build.gradle',s=>s+`
dependencies {
 implementation 'com.google.android.gms:play-services-ads:25.6.0'
 implementation 'com.unity3d.ads:unity-ads:4.22.0'
 implementation 'com.google.ads.mediation:unity:4.22.0.0'
 implementation 'com.google.android.ump:user-messaging-platform:4.0.0'
}
configurations.configureEach { exclude group: 'com.google.android.libraries.ads.mobile.sdk', module: 'ads-mobile-sdk' }
`);
const plugin='node_modules/@capacitor-community/admob/android/src/main/java/com/getcapacitor/community/admob/AdMob.java';
mutate(plugin,s=>{
 const method=(name,body)=>{
  const mark='public void '+name+'(final PluginCall call) {';
  if(!s.includes(mark))throw Error('Missing AdMob API '+name);
  s=s.replace(mark,mark+'\n        '+body);
 };
 s=s.replace('public static final JSArray EMPTY_TESTING_DEVICES',`
    private boolean arenaTestAllowed(final PluginCall call) {
        boolean consent=false;
        try { consent=com.google.android.ump.UserMessagingPlatform.getConsentInformation(getContext()).canRequestAds(); }
        catch(RuntimeException ignored){}
        if(!consent || !com.google.ads.mediation.unity.UnityMediationAdapter.isTestMode()){
            call.reject("ARENA test: consent or Unity test mode unavailable");return false;
        }
        return true;
    }
    private boolean arenaSampleOnly(final PluginCall call, String expected) {
        if(!arenaTestAllowed(call))return false;
        if(!expected.equals(call.getString("adId")) || !Boolean.TRUE.equals(call.getBoolean("isTesting",false))){
            call.reject("ARENA test: only the official Google sample ad unit is allowed");return false;
        }
        return true;
    }
    public static final JSArray EMPTY_TESTING_DEVICES`);
 method('initialize','if (!arenaTestAllowed(call)) return; if (!Boolean.TRUE.equals(call.getBoolean("initializeForTesting",false))) { call.reject("ARENA test only"); return; }');
 // Wait until the actual GMA initialization callback, then recheck native consent.
 const old='public void onInitializationComplete(InitializationStatus initializationStatus) {}';
 if(!s.includes(old))throw Error('Unexpected AdMob initialization callback');
 s=s.replace(old,'public void onInitializationComplete(InitializationStatus initializationStatus) { if(arenaTestAllowed(call)) { bannerExecutor.initialize(); call.resolve(); } }');
 if(!s.includes('            bannerExecutor.initialize();\n            call.resolve();'))throw Error('Unexpected premature resolve');
 s=s.replace('            bannerExecutor.initialize();\n            call.resolve();','');
 method('prepareRewardVideoAd','if (!arenaSampleOnly(call,"ca-app-pub-3940256099942544/5224354917")) return;');
 method('prepareInterstitial','if (!arenaSampleOnly(call,"ca-app-pub-3940256099942544/1033173712")) return;');
 method('showRewardVideoAd','if (!arenaTestAllowed(call)) return;');
 method('showInterstitial','if (!arenaTestAllowed(call)) return;');
 method('showBanner','if (!arenaSampleOnly(call,"ca-app-pub-3940256099942544/6300978111")) return;');
 method('resumeBanner','if (!arenaTestAllowed(call)) return;');
 return s;
});
console.log('Generated Test323-only scaffold + strict native sample consent gate; no production source changes.');
