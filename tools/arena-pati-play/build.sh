#!/usr/bin/env bash
# 44d3ee7 Süper Pati'yi Test326 tabanına koyar, tek kullanımlık anahtarla imzalar (yalnız sanal telefon/deneme).
set -euo pipefail
B="$ANDROID_HOME/build-tools/36.0.0"; J="$ANDROID_HOME/platforms/android-35/android.jar"
O="$PWD/out"; F="$RUNNER_TEMP/pati44"; mkdir -p "$O" "$F"/{classes,dex,src}
(cd baseline && sha256sum -c SHA256SUMS)
"$B/apksigner" verify --print-certs baseline/ArenaTest.apk | grep -F 'f57f3e80c7c41984ce49e205df6c9ef882dc4e73cc992db420378ba65c54e4bd'
python3 tools/arena-pati326/package-realistic.py baseline/ArenaTest.apk "$F/u.apk" | tee "$O/paket.txt"
"$B/zipalign" -P 16 -f 4 "$F/u.apk" "$F/a.apk"
keytool -genkeypair -keyalg RSA -keysize 2048 -validity 30 -dname 'CN=Tek kullanimlik Super Pati deneme' -alias d -keystore "$F/d.p12" -storetype PKCS12 -storepass denemeyalniz -keypass denemeyalniz >/dev/null
S=(--ks "$F/d.p12" --ks-type PKCS12 --ks-key-alias d --ks-pass pass:denemeyalniz --key-pass pass:denemeyalniz)
"$B/apksigner" sign "${S[@]}" --out "$O/SuperPati-44d3ee7-deneme.apk" "$F/a.apk"
cp baseline/ArenaTest.apk "$F/eski-u.apk"; zip -q -d "$F/eski-u.apk" "META-INF/*.SF" "META-INF/*.RSA" "META-INF/*.EC" "META-INF/*.DSA" "META-INF/MANIFEST.MF" || true; "$B/zipalign" -P 16 -f 4 "$F/eski-u.apk" "$F/eski-a.apk"; "$B/apksigner" sign "${S[@]}" --out "$F/eski.apk" "$F/eski-a.apk"
"$B/aapt" dump badging "$O/SuperPati-44d3ee7-deneme.apk" | grep -E "^package:" | tee "$O/badging.txt"
cp tools/arena-pati-play/Pati44PlayInstrumentation.java "$F/src/"
cat > "$F/AndroidManifest.xml" <<'X'
<manifest xmlns:android="http://schemas.android.com/apk/res/android" package="com.fatihkoc.arena.fixture"><uses-sdk android:minSdkVersion="24" android:targetSdkVersion="35"/><application android:label="Pati fixture" android:allowBackup="false"/><instrumentation android:name=".Pati44PlayInstrumentation" android:targetPackage="com.fatihkoc.arena.mobile.test" android:functionalTest="true"/></manifest>
X
javac -source 8 -target 8 -cp "$J" -d "$F/classes" "$F"/src/*.java
jar cf "$F/t.jar" -C "$F/classes" .
"$B/d8" --min-api 24 --lib "$J" --output "$F/dex" "$F/t.jar"
"$B/aapt2" link -I "$J" --manifest "$F/AndroidManifest.xml" -o "$F/fx-u.apk"
zip -q -j "$F/fx-u.apk" "$F/dex/classes.dex"
"$B/zipalign" -f 4 "$F/fx-u.apk" "$F/fx-a.apk"
"$B/apksigner" sign "${S[@]}" --out "$F/fixture.apk" "$F/fx-a.apk"
rm -f "$F/d.p12"
(cd "$O" && sha256sum SuperPati-44d3ee7-deneme.apk > SHA256SUMS; stat --printf='APK_BYTES %s\n' SuperPati-44d3ee7-deneme.apk | tee -a paket.txt)
