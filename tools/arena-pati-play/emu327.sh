#!/usr/bin/env bash
set -uo pipefail
p=com.fatihkoc.arena.mobile.test; E="$PWD/kanit"; mkdir -p "$E"
for i in 1 2 3 4;do timeout 30 adb wait-for-device; timeout 15 adb root; sleep 3; timeout 30 adb wait-for-device; test "$(adb shell id -u | tr -d '\r')" = 0 && break; done
adb shell settings put global hide_error_dialogs 1
adb shell settings put secure immersive_mode_confirmations confirmed
adb shell wm size 1080x2400; adb shell wm density 420
# A) ARENA Test 326 üstüne 327 (aynı imza, veri korunur)
adb install --no-incremental baseline/ArenaTest.apk > "$E/ustune.txt" 2>&1
adb shell dumpsys package $p | grep -m1 firstInstallTime > "$E/once.txt"
adb install -r --no-incremental out/ArenaTest-SuperPati-${TEST_VN:-1.0.327}.apk >> "$E/ustune.txt" 2>&1
adb shell dumpsys package $p | grep -m1 firstInstallTime > "$E/sonra.txt"
adb shell dumpsys package $p | grep -m1 versionCode >> "$E/ustune.txt"
if grep -q Success "$E/ustune.txt" && [ "$(grep -c Success "$E/ustune.txt")" = 2 ] && cmp -s "$E/once.txt" "$E/sonra.txt" && grep -q "versionCode=${TEST_VC:-1488}" "$E/ustune.txt"; then echo 'PASS 326 ustune yeni surum, ilk kurulum zamani ayni' >> "$E/ustune.txt"; fi
adb shell am start -W -n $p/com.fatihkoc.arena.mobile.MainActivity >> "$E/ustune.txt" 2>&1; sleep 6; adb exec-out screencap -p > "$E/ustune-acilis.png"
cat "$E/ustune.txt"
# B) Aşağı tuşu testi (aynı paketin tek kullanımlık imzalı kopyası)
adb uninstall $p
adb install --no-incremental emu/deneme.apk && adb install -t --no-incremental emu/fixture.apk
adb logcat -c
timeout -k 10 300 adb shell am instrument -w -r com.fatihkoc.arena.fixture/.Pati327DownInstrumentation | tee "$E/asagi.log"
adb logcat -d | grep -E 'FATAL EXCEPTION|ANR in|Uncaught' > "$E/logcat-hatalar.txt" || true
for f in $(adb shell "ls /data/data/$p/cache/ | grep '^pati-'" | tr -d '\r'); do adb pull "/data/data/$p/cache/$f" "$E/$f"; done
timeout -k 10 240 adb shell am instrument -w -r com.fatihkoc.arena.fixture/.Pati328DragInstrumentation | tee "$E/cekme.log"
for f in $(adb shell "ls /data/data/$p/cache/ | grep '^pati-'" | tr -d '\r'); do adb pull "/data/data/$p/cache/$f" "$E/$f"; done
timeout -k 10 240 adb shell am instrument -w -r com.fatihkoc.arena.fixture/.Pati329FeatureInstrumentation | tee "$E/ozellik.log"
for f in $(adb shell "ls /data/data/$p/cache/ | grep '^pati-'" | tr -d '\r'); do adb pull "/data/data/$p/cache/$f" "$E/$f"; done
# C) Ekran döndürme: Süper Pati ve Tank Savaşı, aynı sensör sırası
adb shell settings put system accelerometer_rotation 1
for oyun in pati tank; do
 adb shell am force-stop $p; adb shell rm -f /data/data/$p/cache/hazir-$oyun
 adb emu sensor set acceleration 9.81:0:0
 (timeout -k 5 120 adb shell am instrument -w -r -e bolumler $oyun -e onek $oyun com.fatihkoc.arena.fixture/.PatiRotateInstrumentation > "$E/donme-$oyun.log" 2>&1) &
 ip=$!
 for k in $(seq 1 60); do adb shell ls /data/data/$p/cache/hazir-$oyun >/dev/null 2>&1 && break; sleep 1; done
 n=0
 for acc in 9.81:0:0 -9.81:0:0 0:9.81:0 9.81:0:0 0:-9.81:0 -9.81:0:0; do
  n=$((n+1)); adb emu sensor set acceleration $acc; sleep 6
  echo "ADIM $n sensor=$acc $(adb shell dumpsys window displays | grep -m1 -oE 'mRotation=[0-9]+|mCurrentRotation=[0-9A-Z_]+' | head -1)" >> "$E/donme-$oyun-adimlar.txt"
  adb exec-out screencap -p > "$E/donme-$oyun-$n.png"
 done
 wait $ip
done
adb shell dumpsys activity activities | grep -iE 'orientation' | head -20 > "$E/donme-activity.txt" || true
exit 0
