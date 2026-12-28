#!/usr/bin/env bash
set -euo pipefail
B="$ANDROID_HOME/build-tools/36.0.0"; J="$ANDROID_HOME/platforms/android-35/android.jar"
F="$RUNNER_TEMP/arena323-fixture";mkdir -p "$F"/{classes,dex,assets,src}
keytool -genkeypair -keyalg RSA -keysize 2048 -validity 2 -dname 'CN=Disposable offline ARENA 323 fixture' -alias fixture -keystore "$F/fixture.p12" -storetype PKCS12 -storepass emufixtureonly -keypass emufixtureonly >/dev/null
for kind in BaseArenaTest ArenaTest-unsigned; do
 "$B/zipalign" -f -P 16 4 "$kind.apk" "$F/$kind-aligned.apk"
 "$B/apksigner" sign --ks "$F/fixture.p12" --ks-type PKCS12 --ks-key-alias fixture --ks-pass pass:emufixtureonly --key-pass pass:emufixtureonly --out "$F/$kind.apk" "$F/$kind-aligned.apk"
done
# Keep the previous actual native fixture test logic; adapt only package version assertions.
# Run current native gamepad/Pati/Bilardo, orientation, Turkish TTS, Jigsaw and SlideKey match entry.
tests=(Pati322Instrumentation NativeGamepad321UiInstrumentation Bilardo321Instrumentation SlideKey320Instrumentation Orientation320Instrumentation TurkishVoice320Instrumentation Jigsaw318Instrumentation Match318Instrumentation Arrows317Instrumentation LevelTransitions314Instrumentation)
for t in "${tests[@]}";do
 src="tests/$t.java"
 sed -E 's/getLongVersionCode\(\)==14[0-9]{2}L?/getLongVersionCode()==1484L/g;s/"1\.0\.(2[0-9]{2}|3[0-9]{2})"\.equals\(info\.versionName\)/"1.0.323".equals(info.versionName)/g;s/"1\.0\.(2[0-9]{2}|3[0-9]{2})"\.equals\(p\.versionName\)/"1.0.323".equals(p.versionName)/g;s/"1\.0\.(2[0-9]{2}|3[0-9]{2})"\.equals\(f\.versionName\)/"1.0.323".equals(f.versionName)/g' "$src" > "$F/src/$t.java"
done
cp tools/arena-mediation323/{Mediation323Instrumentation,DataRetention323Instrumentation}.java "$F/src/"
python - "$F" <<'PY'
import sys,pathlib
f=pathlib.Path(sys.argv[1])
s='<manifest xmlns:android="http://schemas.android.com/apk/res/android" package="com.fatihkoc.arena.fixture"><uses-sdk android:minSdkVersion="24" android:targetSdkVersion="35"/><application android:label="Offline fixture" android:allowBackup="false"/>'
for t in f.glob('src/*.java'):s+=f'<instrumentation android:name=".{t.stem}" android:targetPackage="com.fatihkoc.arena.mobile.test" android:functionalTest="true"/>'
(f/'AndroidManifest.xml').write_text(s+'</manifest>')
PY
javac -source 8 -target 8 -cp "$J" -d "$F/classes" "$F"/src/*.java
jar cf "$F/testclasses.jar" -C "$F/classes" .
"$B/d8" --min-api 24 --lib "$J" --output "$F/dex" "$F/testclasses.jar"
"$B/aapt2" link -I "$J" -A "$F/assets" --manifest "$F/AndroidManifest.xml" -o "$F/fixture-unsigned.apk"
zip -q -j "$F/fixture-unsigned.apk" "$F/dex/classes.dex"
"$B/zipalign" -f 4 "$F/fixture-unsigned.apk" "$F/fixture-aligned.apk"
"$B/apksigner" sign --ks "$F/fixture.p12" --ks-type PKCS12 --ks-key-alias fixture --ks-pass pass:emufixtureonly --key-pass pass:emufixtureonly --out "$F/fixture.apk" "$F/fixture-aligned.apk"
rm -f "$F/fixture.p12"
