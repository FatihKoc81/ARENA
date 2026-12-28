// Test-only generated Android project patch. Refuses real package, app ID, or live settings.
const fs=require('node:fs'), path=require('node:path');
const root=process.argv[2]||'.';
const config=JSON.parse(fs.readFileSync(path.join(root,'capacitor.config.json')));
if(config.appId!=='com.fatihkoc.arena.mediationlab.bridge')throw new Error('Not the isolated fixture');
const p=f=>path.join(root,f);
const mutate=(f,fn)=>fs.writeFileSync(p(f),fn(fs.readFileSync(p(f),'utf8')));
mutate('android/variables.gradle',s=>{
 for(const [name,value] of [['minSdkVersion',24],['compileSdkVersion',36],['targetSdkVersion',36]])s=s.replace(new RegExp(name+'\\s*=\\s*\\d+'),name+' = '+value);
 return s;
});
mutate('android/build.gradle',s=>s.replace(/com.android.tools.build:gradle:[0-9.]+/,'com.android.tools.build:gradle:8.13.2'));
mutate('android/app/build.gradle',s=>s+`
dependencies {
 implementation 'com.google.android.gms:play-services-ads:25.6.0'
 implementation 'com.unity3d.ads:unity-ads:4.22.0'
 implementation 'com.google.ads.mediation:unity:4.22.0.0'
 implementation 'com.google.android.ump:user-messaging-platform:4.0.0'
}
configurations.configureEach { exclude group: 'com.google.android.libraries.ads.mobile.sdk', module: 'ads-mobile-sdk' }
`);
mutate('android/app/src/main/AndroidManifest.xml',s=>{
 if(/ca-app-pub-(?!3940256099942544)/.test(s))throw new Error('Live ad ID found');
 s=s.replace('<manifest ', '<manifest xmlns:tools="http://schemas.android.com/tools" ');
 return s.replace('</application>',`
 <meta-data android:name="com.google.android.gms.ads.APPLICATION_ID" android:value="ca-app-pub-3940256099942544~3347511713"/>
 <meta-data android:name="com.google.android.gms.ads.DELAY_APP_MEASUREMENT_INIT" android:value="true"/>
 <provider android:name="androidx.startup.InitializationProvider" android:authorities="\${applicationId}.androidx-startup" android:exported="false" tools:node="merge">
  <meta-data android:name="com.unity3d.services.core.configuration.AdsSdkInitializer" tools:node="remove"/>
 </provider>
 </application>`);
});
const app='android/app/src/main/java/com/fatihkoc/arena/mediationlab/bridge/MainActivity.java';
mutate(app,s=>{
 if(!s.includes('extends BridgeActivity'))throw new Error('Unexpected Capacitor Activity');
 return s.replace(/\{\s*\}/,'{\n @Override public void onCreate(android.os.Bundle b){\n com.google.ads.mediation.unity.UnityMediationAdapter.setTestMode(true);\n registerPlugin(ArenaAdConsentPlugin.class);\n super.onCreate(b);\n }\n}');
});
