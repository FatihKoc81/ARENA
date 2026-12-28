#!/usr/bin/env bash
set -euo pipefail
pkg=com.fatihkoc.arena.mobile.test
mkdir -p evidence
adb shell cmd connectivity airplane-mode enable || true
adb shell svc wifi disable
adb shell svc data disable
for attempt in 1 2 3 4;do
 timeout 30 adb wait-for-device || true;timeout 15 adb root || true;sleep 3;timeout 30 adb wait-for-device || true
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
adb install --no-incremental BaseArenaTest.apk
adb shell dumpsys package "$pkg" > evidence/old-package.txt
grep -F 'versionCode=1483' evidence/old-package.txt
adb shell "run-as $pkg sh -c 'echo test323-retained > files_probe323'"
adb install -r --no-incremental ArenaTest.apk
adb shell dumpsys package "$pkg" > evidence/new-package.txt
grep -F 'versionCode=1484' evidence/new-package.txt
for f in 'firstInstallTime=' 'userId=';do test "$(grep -m1 "$f" evidence/old-package.txt)" = "$(grep -m1 "$f" evidence/new-package.txt)";done
adb shell "run-as $pkg cat files_probe323" | grep -F 'test323-retained'
adb logcat -c
adb shell am start -W -n "$pkg/com.fatihkoc.arena.mobile.MainActivity" | tee evidence/launch.txt
grep -F 'Status: ok' evidence/launch.txt
sleep 7
adb shell dumpsys activity activities | grep -E 'ResumedActivity|topResumedActivity' | grep -F "$pkg"
adb logcat -d -s ArenaMediation323:I FirebaseApp:I FirebaseInitProvider:I AndroidRuntime:E > evidence/native-logcat.txt
grep -F 'Unity test mode=true' evidence/native-logcat.txt
! grep -E 'FATAL EXCEPTION|Default FirebaseApp failed to initialize|Default FirebaseApp is not initialized' evidence/native-logcat.txt
adb exec-out screencap -p > evidence/exact-signed-home.png
echo 'PASS exact original Test322 signer -> 323 same package, UID, install timestamp, local file retained; actual app entry and test mode; offline only'
