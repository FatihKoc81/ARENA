#!/usr/bin/env bash
set -euo pipefail
F="$RUNNER_TEMP/arena323-fixture";pkg=com.fatihkoc.arena.mobile.test
mkdir -p evidence
adb shell cmd connectivity airplane-mode enable || true
adb shell svc wifi disable
adb shell svc data disable
# Disposable CI emulator: block non-loopback traffic before installing ANY ARENA app.
for attempt in 1 2 3 4;do
 timeout 30 adb wait-for-device || true
 timeout 15 adb root || true
 sleep 3
 timeout 30 adb wait-for-device || true
 test "$(timeout 10 adb shell id -u 2>/dev/null | tr -d '\r')" = 0 && break || true
done
test "$(timeout 15 adb shell id -u | tr -d '\r')" = 0
adb shell 'iptables -I OUTPUT ! -o lo -j REJECT'
adb shell 'ip6tables -I OUTPUT ! -o lo -j REJECT'
adb shell 'iptables -C OUTPUT ! -o lo -j REJECT'
adb shell 'ip6tables -C OUTPUT ! -o lo -j REJECT'
# Disposable emulator only: prevent unrelated launcher ANR dialogs overlaying the app.
adb shell settings put global hide_error_dialogs 1
test "$(adb shell settings get global hide_error_dialogs | tr -d '\r')" = 1
adb shell am force-stop com.google.android.apps.nexuslauncher || true
adb shell settings put secure immersive_mode_confirmations confirmed
adb install --no-incremental "$F/BaseArenaTest.apk"
adb shell dumpsys package "$pkg" > evidence/old-package.txt
grep -F 'versionCode=1483' evidence/old-package.txt
adb install -t --no-incremental "$F/fixture.apk"
adb shell wm size 720x1600
adb shell wm density 320
if [[ "$TEST_GROUP" == *Bilardo321Instrumentation* ]];then
 # Compare the exact original 322 touchscreen entry route at the same physical/CSS width.
 adb shell pm clear "$pkg"
 adb shell wm size 720x1600
 timeout -k 10 240 adb shell am instrument -w -r -e width 800 com.fatihkoc.arena.fixture/.Bilardo322BaselineInstrumentation | tee evidence/Bilardo322Baseline-800.log || true
 adb shell am force-stop "$pkg"
 adb shell pm clear "$pkg"
fi
timeout -k 10 180 adb shell am instrument -w -r -e phase write com.fatihkoc.arena.fixture/.DataRetention323Instrumentation | tee evidence/retention-before.txt
grep -F 'PASS actual ARENA WebView localStorage write' evidence/retention-before.txt
grep -F 'INSTRUMENTATION_CODE: -1' evidence/retention-before.txt
adb shell am force-stop "$pkg"
adb shell "run-as $pkg find app_webview -maxdepth 4 -type f" > evidence/webview-paths-before.txt || true
timeout -k 10 180 adb shell am instrument -w -r -e phase baseline com.fatihkoc.arena.fixture/.DataRetention323Instrumentation | tee evidence/retention-baseline.txt
grep -F 'PASS actual ARENA WebView localStorage baseline' evidence/retention-baseline.txt
grep -F 'INSTRUMENTATION_CODE: -1' evidence/retention-baseline.txt
adb shell am force-stop "$pkg"
adb install -r --no-incremental "$F/ArenaTest-unsigned.apk"
adb shell "run-as $pkg find app_webview -maxdepth 4 -type f" > evidence/webview-paths-after.txt || true
timeout -k 10 180 adb shell am instrument -w -r -e phase read com.fatihkoc.arena.fixture/.DataRetention323Instrumentation | tee evidence/retention-after.txt
grep -F 'PASS actual ARENA WebView localStorage read' evidence/retention-after.txt
grep -F 'INSTRUMENTATION_CODE: -1' evidence/retention-after.txt
adb shell dumpsys package "$pkg" > evidence/new-package.txt
grep -F 'versionCode=1484' evidence/new-package.txt
for f in 'firstInstallTime=' 'userId='; do
 test "$(grep -m1 "$f" evidence/old-package.txt)" = "$(grep -m1 "$f" evidence/new-package.txt)"
done
adb shell am start -W -n "$pkg/com.fatihkoc.arena.mobile.MainActivity" | tee evidence/launch.txt
grep -F 'Status: ok' evidence/launch.txt
sleep 4
adb shell dumpsys activity activities | grep -E 'ResumedActivity|topResumedActivity' | grep -F "$pkg"
adb shell pm path com.google.android.gms
run_one(){
 t="$1";label="$2";shift 2
 adb shell am force-stop "$pkg" || true
 adb shell pm clear "$pkg"
 adb logcat -c
 timeout -k 10 360 adb shell am instrument -w -r "$@" "com.fatihkoc.arena.fixture/.$t" | tee "evidence/$label.log"
 adb exec-out screencap -p > "evidence/$label.png" || true
 adb pull "/data/data/$pkg/cache/bilardo-failed.png" "evidence/$label-failed.png" 2>/dev/null || true
 adb logcat -d -s AndroidRuntime:E ArenaMediation323:I FirebaseApp:I > "evidence/$label-logcat.txt"
 grep -F 'INSTRUMENTATION_CODE: -1' "evidence/$label.log"
 grep -F 'PASS ' "evidence/$label.log"
 ! grep -F 'FATAL EXCEPTION' "evidence/$label-logcat.txt"
}
for t in $TEST_GROUP;do
 case "$t" in
 Bilardo321Instrumentation)
  for width in 800 960;do
   adb shell wm size "$((width*9/10))x$((width*2))"
   run_one "$t" "$t-$width" -e width "$width"
  done;;
 SlideKey320Instrumentation)
  for width in 360 432;do
   adb shell wm size "$((width*2))x$((width*40/9))"
   run_one "$t" "$t-$width" -e width "$width"
  done;;
 Jigsaw318Instrumentation)
  adb shell wm size 720x1600
  run_one "$t" "$t-puzzle"
  run_one "$t" "$t-match" -e mode match;;
 LevelTransitions314Instrumentation)
  adb shell wm size 720x1520
  for mode in raf slide sudoku math;do run_one "$t" "$t-$mode" -e mode "$mode";done;;
 *)
  adb shell wm size 720x1600
  run_one "$t" "$t";;
 esac
done
echo 'PASS isolated real Android upgrade and native fixture group'
