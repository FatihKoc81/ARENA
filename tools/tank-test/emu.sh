#!/bin/bash
# Sanal telefon (API 31): kur, aç, tank oyununu DevTools ile başlat, ateş et; ekran görüntüsü ve kısa video al.
OUT=cikti/sanal-telefon; mkdir -p $OUT
PKG=com.fatihkoc.arena.mobile.tanktest
adb install -r ArenaTankTest.apk 2>&1 | tee $OUT/kurulum.txt
adb shell pm grant $PKG android.permission.POST_NOTIFICATIONS 2>/dev/null
adb logcat -c
adb shell monkey -p $PKG -c android.intent.category.LAUNCHER 1
sleep 20
adb exec-out screencap -p > $OUT/01-acilis.png
SOCK=""
for i in $(seq 1 10); do SOCK=$(adb shell cat /proc/net/unix | grep -o "webview_devtools_remote_[0-9]*" | head -1); [ -n "$SOCK" ] && break; sleep 3; done
echo "soket: $SOCK" | tee -a $OUT/kurulum.txt
adb forward tcp:9222 localabstract:$SOCK
timeout 40 adb shell screenrecord --time-limit 25 --bit-rate 6000000 /sdcard/tank.mp4 &
REC=$!
timeout 150 node tools/tank-test/cdp.mjs $OUT; echo "cdp cikis: $?" | tee -a $OUT/kurulum.txt
adb exec-out screencap -p > $OUT/06-son.png
timeout 45 tail --pid=$REC -f /dev/null; sleep 2
adb pull /sdcard/tank.mp4 $OUT/tank-atis.mp4 || true
adb shell pidof $PKG > $OUT/surec.txt || echo "SUREC YOK" >> $OUT/surec.txt
adb logcat -d | grep -iE "AndroidRuntime|FATAL|chromium.*(Uncaught|Error)|Capacitor/Console" | tail -150 > $OUT/logcat.txt
true
