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
adb shell settings put secure immersive_mode_confirmations confirmed
adb install --no-incremental "$F/BaseArenaTest.apk"
adb shell dumpsys package "$pkg" > evidence/old-package.txt
grep -F 'versionCode=1483' evidence/old-package.txt
adb install -t --no-incremental "$F/fixture.apk"
adb shell wm size 720x1600
adb shell wm density 320
timeout -k 10 180 adb shell am instrument -w -r -e phase write com.fatihkoc.arena.fixture/.DataRetention323Instrumentation | tee evidence/retention-before.txt
grep -F 'PASS actual ARENA WebView localStorage write' evidence/retention-before.txt
grep -F 'INSTRUMENTATION_CODE: -1' evidence/retention-before.txt
adb install -r --no-incremental "$F/ArenaTest-unsigned.apk"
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
for t in $TEST_GROUP;do
 adb shell am force-stop "$pkg" || true
 adb shell pm clear "$pkg"
 adb logcat -c
 timeout -k 10 360 adb shell am instrument -w -r "com.fatihkoc.arena.fixture/.$t" | tee "evidence/$t.log"
 adb logcat -d -s AndroidRuntime:E ArenaMediation323:I FirebaseApp:I > "evidence/$t-logcat.txt"
 grep -F 'INSTRUMENTATION_CODE: -1' "evidence/$t.log"
 grep -F 'PASS ' "evidence/$t.log"
 ! grep -F 'FATAL EXCEPTION' "evidence/$t-logcat.txt"
done
echo 'PASS isolated real Android upgrade and native fixture group'
