#!/usr/bin/env bash
set -uo pipefail
F="$RUNNER_TEMP/pati44"; pkg=com.fatihkoc.arena.mobile.test; E="$PWD/kanit"; mkdir -p "$E"
for i in 1 2 3 4;do timeout 30 adb wait-for-device; timeout 15 adb root; sleep 3; timeout 30 adb wait-for-device; test "$(adb shell id -u | tr -d '\r')" = 0 && break; done
adb shell settings put global hide_error_dialogs 1
adb shell settings put secure immersive_mode_confirmations confirmed
adb shell wm size 1080x2400; adb shell wm density 420
adb install --no-incremental out/SuperPati-44d3ee7-deneme.apk | tee "$E/kurulum.txt"
adb install -t --no-incremental "$F/fixture.apk"
adb logcat -c
timeout -k 10 480 adb shell am instrument -w -r com.fatihkoc.arena.fixture/.Pati44PlayInstrumentation | tee "$E/oynanis.log"
adb logcat -d > "$E/logcat-tam.txt"
for f in $(adb shell "ls /data/data/$pkg/cache/ | grep '^pati-'" | tr -d '\r'); do adb pull "/data/data/$pkg/cache/$f" "$E/$f"; done
# Karşılaştırma: aynı sanal telefonda eski Test326 Süper Pati (aynı dokunuş senaryosu)
adb uninstall "$pkg"; adb install --no-incremental "$F/eski.apk" && adb install -r -t --no-incremental "$F/fixture.apk"
timeout -k 10 300 adb shell am instrument -w -r -e bolumler 0,1,4,8 -e onek eski- com.fatihkoc.arena.fixture/.Pati44PlayInstrumentation | tee "$E/eski-oynanis.log"
adb logcat -d > "$E/logcat-tam2.txt"; cat "$E/logcat-tam2.txt" >> "$E/logcat-tam.txt"
grep -E 'FATAL EXCEPTION|AndroidRuntime|Uncaught|chromium.*(Error|error)|ANR in' "$E/logcat-tam.txt" > "$E/logcat-hatalar.txt" || true
grep -E 'Console|chromium' "$E/logcat-tam.txt" | tail -200 > "$E/logcat-konsol.txt" || true
adb shell dumpsys gfxinfo "$pkg" > "$E/gfxinfo.txt" || true
for f in $(adb shell "ls /data/data/$pkg/cache/ | grep '^pati-'" | tr -d '\r'); do adb pull "/data/data/$pkg/cache/$f" "$E/$f"; done
rm -f "$E/logcat-tam.txt" "$E/logcat-tam2.txt"
grep -q 'INSTRUMENTATION_CODE: -1' "$E/oynanis.log" && echo SONUC_OK || echo SONUC_FAIL
exit 0
