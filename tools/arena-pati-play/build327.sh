#!/usr/bin/env bash
set +x
set -euo pipefail
B="$ANDROID_HOME/build-tools/36.0.0"; J="$ANDROID_HOME/platforms/android-35/android.jar"
O="$PWD/out"; F="$RUNNER_TEMP/p327"; mkdir -p "$O" "$F"/{classes,dex,src}
(cd baseline && sha256sum -c SHA256SUMS)
"$B/apksigner" verify --print-certs baseline/ArenaTest.apk | grep -F 'Signer #1 certificate SHA-256 digest: f57f3e80c7c41984ce49e205df6c9ef882dc4e73cc992db420378ba65c54e4bd'
python3 tools/arena-pati-play/package327.py baseline/ArenaTest.apk "$F/u.apk" "${TEST_VC:-1488}" "${TEST_VN:-1.0.327}" | tee "$O/paket.txt"
"$B/zipalign" -f -P 16 4 "$F/u.apk" "$F/a.apk"
# 1) ARENA Test kimliği (telefona kurulacak olan)
test -n "$KEYSTORE_PASS"; umask 077
key="$RUNNER_TEMP/arena-test.keystore"; trap 'rm -f "$key" "$F/d.p12"' EXIT
openssl enc -d -aes-256-cbc -pbkdf2 -iter 200000 -pass env:KEYSTORE_PASS -in test.keystore.enc -out "$key"
"$B/apksigner" sign --ks "$key" --ks-type PKCS12 --ks-pass env:KEYSTORE_PASS --key-pass env:KEYSTORE_PASS --ks-key-alias arenatest --out "$O/ArenaTest-SuperPati-${TEST_VN:-1.0.327}.apk" "$F/a.apk"
rm -f "$key"; umask 022
"$B/apksigner" verify --print-certs "$O/ArenaTest-SuperPati-${TEST_VN:-1.0.327}.apk" | grep -F 'Signer #1 certificate SHA-256 digest: f57f3e80c7c41984ce49e205df6c9ef882dc4e73cc992db420378ba65c54e4bd'
"$B/aapt" dump badging "$O/ArenaTest-SuperPati-${TEST_VN:-1.0.327}.apk" | grep -F "package: name='com.fatihkoc.arena.mobile.test' versionCode='${TEST_VC:-1488}' versionName='${TEST_VN:-1.0.327}'" | tee "$O/badging.txt"
# 2) Aynı imzasız paketin tek kullanımlık imzalı kopyası + test aracı (yalnız sanal telefon ölçümü)
keytool -genkeypair -keyalg RSA -keysize 2048 -validity 2 -dname 'CN=Tek kullanimlik Pati 327 deneme' -alias d -keystore "$F/d.p12" -storetype PKCS12 -storepass denemeyalniz -keypass denemeyalniz >/dev/null
S=(--ks "$F/d.p12" --ks-type PKCS12 --ks-key-alias d --ks-pass pass:denemeyalniz --key-pass pass:denemeyalniz)
"$B/apksigner" sign "${S[@]}" --out "$F/deneme.apk" "$F/a.apk"
cp tools/arena-pati-play/Pati327DownInstrumentation.java tools/arena-pati-play/PatiRotateInstrumentation.java tools/arena-pati-play/Pati328DragInstrumentation.java tools/arena-pati-play/Pati329FeatureInstrumentation.java "$F/src/"
cat > "$F/AndroidManifest.xml" <<'X'
<manifest xmlns:android="http://schemas.android.com/apk/res/android" package="com.fatihkoc.arena.fixture"><uses-sdk android:minSdkVersion="24" android:targetSdkVersion="35"/><application android:label="Pati fixture" android:allowBackup="false"/><instrumentation android:name=".Pati327DownInstrumentation" android:targetPackage="com.fatihkoc.arena.mobile.test" android:functionalTest="true"/><instrumentation android:name=".Pati329FeatureInstrumentation" android:targetPackage="com.fatihkoc.arena.mobile.test" android:functionalTest="true"/><instrumentation android:name=".Pati328DragInstrumentation" android:targetPackage="com.fatihkoc.arena.mobile.test" android:functionalTest="true"/><instrumentation android:name=".PatiRotateInstrumentation" android:targetPackage="com.fatihkoc.arena.mobile.test" android:functionalTest="true"/></manifest>
X
javac -source 8 -target 8 -cp "$J" -d "$F/classes" "$F"/src/*.java
jar cf "$F/t.jar" -C "$F/classes" .
"$B/d8" --min-api 24 --lib "$J" --output "$F/dex" "$F/t.jar"
"$B/aapt2" link -I "$J" --manifest "$F/AndroidManifest.xml" -o "$F/fx-u.apk"
zip -q -j "$F/fx-u.apk" "$F/dex/classes.dex"
"$B/zipalign" -f 4 "$F/fx-u.apk" "$F/fx-a.apk"
"$B/apksigner" sign "${S[@]}" --out "$F/fixture.apk" "$F/fx-a.apk"
mkdir -p "$PWD/emu"; cp "$F/deneme.apk" "$F/fixture.apk" "$PWD/emu/"
(cd "$O" && sha256sum ArenaTest-SuperPati-${TEST_VN:-1.0.327}.apk > SHA256SUMS && stat --printf='APK_BYTES %s\n' ArenaTest-SuperPati-${TEST_VN:-1.0.327}.apk | tee -a paket.txt)
