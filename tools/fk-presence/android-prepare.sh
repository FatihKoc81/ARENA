#!/usr/bin/env bash
set -euo pipefail
ROOT="$GITHUB_WORKSPACE"
P="$RUNNER_TEMP/arena327-project"
mkdir -p "$P/www"
cp "$ROOT/package.json" "$P/"
cp "$ROOT/capacitor.config.json" "$P/"
printf '%s\n' '<html><body>ARENA</body></html>' > "$P/www/index.html"
cd "$P"
npm install --no-audit --no-fund --retry=3 --fetch-timeout=120000
npm install --save-exact @capacitor-community/admob@6.0.0 --no-audit --no-fund
npx cap add android
python "$ROOT/tools/fk-presence/rebuild.py" extract "$ROOT/BaseArenaTest.apk" "$P"
npx cap sync android
node "$ROOT/tools/fk-presence/prepare.cjs" "$P"
python "$ROOT/tools/fk-presence/patch_generated_android.py" "$P"
python "$ROOT/tools/fk-metrics-config.py" "$P/android/app/src/main/assets/fk-presence-test.json" arena com.fatihkoc.arena.mobile.test
unset FK_METRICS_CONFIG
# Existing, independently verified ARENA Test Firebase configuration. Never print the client config.
node "$ROOT/tools/arena-test-firebase.cjs" com.fatihkoc.arena.mobile.test
# Reproduce app icon background color and maintain app theme/splash.
python - <<'PY'
from pathlib import Path
r=Path('android/app/src/main/res/values')
for f in r.glob('*.xml'):
 s=f.read_text();import re
 s=re.sub(r'(<color name="ic_launcher_background">)[^<]*(</color>)',r'\g<1>#04102c\g<2>',s)
 f.write_text(s)
PY
# Ensure Google Services plugin applied only once, generated template normally applies if file exists.
grep -F "applicationId \"com.fatihkoc.arena.mobile.test\"" android/app/build.gradle
gradle -p android --no-daemon :app:assembleDebug
gradle -p android --no-daemon :app:dependencies --configuration debugRuntimeClasspath > "$ROOT/dependencies327.txt"
grep -F 'com.google.android.gms:play-services-ads:25.6.0' "$ROOT/dependencies327.txt"
grep -F 'com.google.ads.mediation:unity:4.22.0.0' "$ROOT/dependencies327.txt"
grep -F 'com.unity3d.ads:unity-ads:4.22.0' "$ROOT/dependencies327.txt"
cd "$ROOT"
python tools/fk-presence/rebuild.py assemble BaseArenaTest.apk "$P/android/app/build/outputs/apk/debug/app-debug.apk" ArenaTest-unsigned.apk
B="$ANDROID_HOME/build-tools/36.0.0"
"$B/aapt" dump badging ArenaTest-unsigned.apk > candidate-badging.txt
grep -F "package: name='com.fatihkoc.arena.mobile.test' versionCode='1488' versionName='1.0.327'" candidate-badging.txt
grep -F "application-label:'ARENA Test'" candidate-badging.txt
grep -F "sdkVersion:'24'" candidate-badging.txt
grep -F "targetSdkVersion:'36'" candidate-badging.txt
"$B/aapt" dump xmltree ArenaTest-unsigned.apk AndroidManifest.xml > candidate-manifest.txt
grep -F 'ca-app-pub-3940256099942544~3347511713' candidate-manifest.txt
grep -F 'com.fatihkoc.arena.mobile.ArenaUnityTestApplication' candidate-manifest.txt
grep -F 'com.fatihkoc.arena.mobile.MainActivity' candidate-manifest.txt
! grep -F 'ca-app-pub-8747781588851121' candidate-manifest.txt
! grep -F 'com.unity3d.services.core.configuration.AdsSdkInitializer' candidate-manifest.txt
# Check test identity values without emitting credentials.
"$B/aapt" dump --values resources ArenaTest-unsigned.apk | grep -A1 -F 'string/google_app_id: t=' > "$RUNNER_TEMP/arena327-appid.txt"
grep -qF '1:869287234944:android:fbb8b29033b1caeb7ac565' "$RUNNER_TEMP/arena327-appid.txt"
sha256sum ArenaTest-unsigned.apk > UNSIGNED-SHA256SUMS
echo 'PASS full SDK resource merge with exact Test326 web/native source, official sample IDs and dedicated test Firebase identity'
