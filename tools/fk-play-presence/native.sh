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
adb install -r "$T/1466.apk"
adb shell dumpsys package "$P" > evidence/new-package.txt
grep -F 'versionCode=1466' evidence/new-package.txt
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
echo 'PASS exact Play fixture upgrade same UID and initial install time; preserved data; low real drawing buffers and persisted explicit setting' | tee evidence/result.txt
