"""Apply only to a separately generated Android QA scaffold, before compilation. Never repack/sign or upload."""
from pathlib import Path
import shutil,sys
ROOT=Path(__file__).resolve().parent
p=Path(sys.argv[1]).resolve()
gradle=p/'android/app/build.gradle'
root=p/'android/build.gradle'
application=p/'android/app/src/main/java/com/fatihkoc/arena/mobile/ArenaUnityTestApplication.java'
assert gradle.is_file() and root.is_file() and application.is_file()
g=gradle.read_text();r=root.read_text();j=application.read_text()
assert 'applicationId "com.fatihkoc.arena.mobile.test"' in g
assert 'FkPresenceAndroid' not in j and 'fk-presence-test-only' not in g
assert "UnityMediationAdapter.setTestMode(true)" in j
assert "com.android.application" in g
if 'org.jetbrains.kotlin:kotlin-gradle-plugin:' not in r:
    assert 'dependencies {' in r
    r=r.replace('dependencies {',"dependencies {\n        classpath 'org.jetbrains.kotlin:kotlin-gradle-plugin:2.0.21'",1)
if "apply plugin: 'kotlin-android'" not in g:
    g+="\napply plugin: 'kotlin-android'\nandroid { kotlinOptions { jvmTarget = '17' }; compileOptions { sourceCompatibility JavaVersion.VERSION_17; targetCompatibility JavaVersion.VERSION_17 } }\n"
g+="""\n// fk-presence-test-only; never copy to Play app
dependencies {
 implementation 'com.google.firebase:firebase-auth:24.0.1'
 implementation 'com.google.firebase:firebase-database:22.0.0'
 implementation 'org.jetbrains.kotlinx:kotlinx-coroutines-android:1.9.0'
}
"""
# Retain existing Unity explicit test-mode attachBaseContext. Add native lifecycle without rewriting original MainActivity dex.
marker=' @Override protected void attachBaseContext'
assert j.count(marker)==1
body=''' @Override public void onCreate() {
   super.onCreate();
   registerActivityLifecycleCallbacks(new android.app.Application.ActivityLifecycleCallbacks() {
     private boolean target(android.app.Activity a) { return "com.fatihkoc.arena.mobile.MainActivity".equals(a.getClass().getName()); }
     public void onActivityCreated(android.app.Activity a, android.os.Bundle b) { if(target(a)) com.fk.presence.FkPresenceAndroid.install(a,"arena"); }
     public void onActivityResumed(android.app.Activity a) { if(target(a)) { com.fk.presence.FkPresenceAndroid.install(a,"arena"); com.fk.presence.FkPresenceAndroid.foreground(true); } }
     public void onActivityPaused(android.app.Activity a) { if(target(a)) com.fk.presence.FkPresenceAndroid.foreground(false); }
     public void onActivityStarted(android.app.Activity a) {}
     public void onActivityStopped(android.app.Activity a) {}
     public void onActivitySaveInstanceState(android.app.Activity a, android.os.Bundle b) {}
     public void onActivityDestroyed(android.app.Activity a) {}
   });
 }
'''
j=j.replace(marker,body+marker)
src=ROOT/'overlay/app/src/main/java/com/fk/presence'
dest=p/'android/app/src/main/java/com/fk/presence';dest.mkdir(parents=True,exist_ok=True)
for f in src.glob('*.kt'):shutil.copyfile(f,dest/f.name)
root.write_text(r);gradle.write_text(g);application.write_text(j)
print('Source scaffold patched only. Final assets overlay must be merged explicitly; DO NOT use the old unchanged Test323 assembler.')
