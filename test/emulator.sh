#!/usr/bin/env bash
# Install, grant the SMS role, open the app, receive a message and fail on any crash.
set -euxo pipefail
trap 'echo "--- failed ---"; adb logcat -d 2>/dev/null | grep -E -A20 "FATAL EXCEPTION|AndroidRuntime" | tail -60' ERR
P=com.nuwa.rasael
adb install messages.apk
adb shell cmd role add-role-holder android.app.role.SMS $P || true
for x in READ_SMS SEND_SMS RECEIVE_SMS READ_CONTACTS POST_NOTIFICATIONS; do adb shell pm grant $P android.permission.$x; done
adb logcat -c
adb shell am start -W -n $P/com.salem.messages.MainActivity
sleep 20
adb emu sms send 0500000001 "test message" || true
sleep 8
adb logcat -d > log.txt
grep -E "chromium.*CONSOLE|SmsReceiver" log.txt | head -20 || true
if grep -A15 "FATAL EXCEPTION" log.txt; then echo "app crashed"; exit 1; fi
adb shell pidof $P
adb shell content query --uri content://sms/inbox --projection address:body
adb shell input keyevent BACK
sleep 3
adb shell dumpsys activity activities | grep -m2 -iE "ResumedActivity"
