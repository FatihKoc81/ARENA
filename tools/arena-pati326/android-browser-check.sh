#!/usr/bin/env bash
set -euo pipefail
ROOT="$PWD"; TEST="$RUNNER_TEMP/pati/current"; EVIDENCE="$RUNNER_TEMP/android-evidence"
mkdir -p "$EVIDENCE"
cd "$TEST"
cp "$ROOT/tools/arena-pati326/webview-check.html" .
adb shell input keyevent 82 || true
adb shell settings put system accelerometer_rotation 0
adb shell settings put system user_rotation 1
adb shell wm size 1080x2400
adb shell wm density 420
adb reverse tcp:8413 tcp:8413
URL=http://127.0.0.1:8413/webview-check.html
adb shell cmd package resolve-activity --brief -a android.intent.action.VIEW -d "$URL" | tee "$EVIDENCE/browser-resolver.txt"
if grep -qi 'No activity found' "$EVIDENCE/browser-resolver.txt"; then
  echo 'Android emulator booted, but no installed browser for local WebView test.' >&2; exit 1
fi
python3 -u "$ROOT/tools/arena-pati326/webview-check.py" > "$EVIDENCE/android-metrics.txt" 2>&1 & server=$!
trap 'kill "$server" 2>/dev/null || true' EXIT
sleep 2
adb shell am start -W -a android.intent.action.VIEW -d "$URL" | tee "$EVIDENCE/activity.txt"
sleep 8
adb exec-out screencap -p > "$EVIDENCE/android-game.png"
adb shell dumpsys window | grep -E 'mCurrentFocus' | tee "$EVIDENCE/focus.txt" || true
wait "$server"
cat "$EVIDENCE/android-metrics.txt"
