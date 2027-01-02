#!/usr/bin/env bash
set -euo pipefail
adb shell cmd connectivity airplane-mode enable || true
adb shell svc wifi disable || true
adb shell svc data disable || true
adb shell input keyevent KEYCODE_WAKEUP || true
adb shell wm dismiss-keyguard || true
adb shell wm size 1080x2400
adb shell wm density 420
adb shell am force-stop com.google.android.apps.nexuslauncher || true
mkdir -p evidence
T="$RUNNER_TEMP/emutest";P=com.fatihkoc.arena.mobile;F=com.fatihkoc.arena.fixture/.Render1463Instrumentation
adb install "$T/1463.apk";adb install "$T/fixture.apk"
adb shell am instrument -w -e mode seed "$F" | tee evidence/seed.txt
grep -F 'PASS old actual package seeded' evidence/seed.txt
sleep 8
adb shell am force-stop "$P"
adb shell am instrument -w -e mode old-persist "$F" | tee evidence/old-persist.txt
grep -F 'PASS baseline actually retained' evidence/old-persist.txt
sleep 5
adb shell dumpsys package "$P" > evidence/old-package.txt
grep -F 'versionCode=1463' evidence/old-package.txt
uid=$(grep -m1 -E '^[[:space:]]*(userId|appId)=' evidence/old-package.txt | tr -d ' \r')
installed=$(grep -m1 -E '^[[:space:]]*firstInstallTime=' evidence/old-package.txt | tr -d '\r')
test -n "$uid" && test -n "$installed"
adb install -r "$T/1468.apk"
adb shell dumpsys package "$P" > evidence/new-package.txt
grep -F 'versionCode=1468' evidence/new-package.txt
test "$uid" = "$(grep -m1 -E '^[[:space:]]*(userId|appId)=' evidence/new-package.txt | tr -d ' \r')"
test "$installed" = "$(grep -m1 -E '^[[:space:]]*firstInstallTime=' evidence/new-package.txt | tr -d '\r')"
adb shell am instrument -w -e mode verify "$F" | tee evidence/render.txt
grep -F 'PASS low/high real' evidence/render.txt
adb shell am force-stop "$P"
adb shell am instrument -w -e mode persist "$F" | tee evidence/persist.txt
grep -F 'PASS explicit high' evidence/persist.txt
adb shell pm clear "$P"
adb shell am instrument -w -e mode fresh-default "$F" | tee evidence/fresh.txt
grep -F 'PASS clean first launch shows low' evidence/fresh.txt
adb exec-out screencap -p > evidence/quality-fresh.png
# Yeni Süper Pati (dokunmatik ▼, çekerek koşu, kask/diken/kol A-X, ters yatay döndürme)
set +e
# Android'in bir kezlik 'Viewing full screen / Got it' ipucu sanal telefonda dokunuşları örtüyor; kullanıcı bunu bir kez kapatır.
adb shell settings put secure immersive_mode_confirmations confirmed
adb logcat -c
for t in Pati327DownInstrumentation Pati328DragInstrumentation Pati329FeatureInstrumentation; do adb shell am force-stop "$P"
 (timeout -k 10 300 adb shell am instrument -w -r com.fatihkoc.arena.fixture/.$t > evidence/$t.log 2>&1) & ip=$!
 if [ "$t" = Pati327DownInstrumentation ]; then for k in 1 2 3 4 5 6 7 8; do sleep 4; adb exec-out screencap -p > evidence/pati-ekran-$k.png; adb shell dumpsys window displays | grep -E 'mCurrentRotation|mRotation=|cur=' | head -4 > evidence/pati-ekran-$k.txt; adb shell dumpsys activity activities | grep -E 'mCurrentConfig|screenOrientation|mRequestedOrientation|orientation=' | head -6 >> evidence/pati-ekran-$k.txt; done; fi
 wait $ip; cat evidence/$t.log; done
adb logcat -d -b crash > evidence/logcat-crash.txt || true
adb shell settings put system accelerometer_rotation 1
adb shell am force-stop "$P"; adb shell rm -f /data/data/$P/cache/hazir-pati
adb emu sensor set acceleration 9.81:0:0
(timeout -k 5 120 adb shell am instrument -w -r -e bolumler pati -e onek pati com.fatihkoc.arena.fixture/.PatiRotateInstrumentation > evidence/donme.log 2>&1) &
ip=$!
for k in $(seq 1 60); do adb shell ls /data/data/$P/cache/hazir-pati >/dev/null 2>&1 && break; sleep 1; done
n=0; for acc in 9.81:0:0 -9.81:0:0 0:9.81:0 9.81:0:0; do n=$((n+1)); adb emu sensor set acceleration $acc; sleep 6; echo "ADIM $n sensor=$acc $(adb shell dumpsys window displays | grep -m1 -oE 'mRotation=[0-9]+')" >> evidence/donme-adimlar.txt; done
wait $ip
for f in $(adb shell "ls /data/data/$P/cache/ | grep '^pati-'" | tr -d '\r'); do adb pull "/data/data/$P/cache/$f" "evidence/$f"; done
adb logcat -d | grep -E -A12 'FATAL EXCEPTION|ANR in' > evidence/logcat-hatalar.txt
set -e
echo 'PASS exact Play fixture upgrade same UID and initial install time; preserved data; low real drawing buffers and persisted explicit setting' | tee evidence/result.txt
