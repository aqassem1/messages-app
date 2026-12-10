#!/usr/bin/env bash
# Fresh install with no permissions, as on a real phone: previous build first, then the new one.
set -x
run() {
  adb uninstall com.nuwa.rasael >/dev/null 2>&1
  adb install "$1"
  adb logcat -c
  timeout 60 adb shell am start -W -n com.nuwa.rasael/com.salem.messages.MainActivity
  sleep 7
  timeout 30 adb logcat -d > log.txt
  echo "=== RESULT $1"
  grep -A14 "FATAL EXCEPTION" log.txt | head -24
  grep -E "CONSOLE|ANR in" log.txt | head -8
  echo "PID:$(timeout 20 adb shell pidof com.nuwa.rasael)"
  echo "=== END $1"
}
run old.apk
run messages.apk
