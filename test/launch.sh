#!/usr/bin/env bash
# Fresh install without permissions, then as default SMS app with an incoming message.
P=com.nuwa.rasael
A=$P/com.salem.messages.MainActivity
adb install messages.apk
adb logcat -c
adb logcat > log.txt 2>&1 &
LC=$!
timeout 60 adb shell am start -W -n $A
sleep 8
echo "FRESH PID:$(timeout 20 adb shell pidof $P)"
for p in READ_SMS SEND_SMS RECEIVE_SMS READ_CONTACTS POST_NOTIFICATIONS; do adb shell pm grant $P android.permission.$p; done
adb shell cmd role add-role-holder android.app.role.SMS $P
adb shell am force-stop $P
timeout 60 adb shell am start -W -n $A
sleep 6
timeout 20 adb emu sms send STC1 hello-from-stc
sleep 3
timeout 20 adb emu sms send +966500000001 salam
sleep 4
timeout 60 adb shell am start -W -a android.intent.action.SENDTO -d smsto:+966500000001 $P
sleep 5
echo "DEFAULT PID:$(timeout 20 adb shell pidof $P)"
timeout 30 adb shell content query --uri content://sms/inbox --projection address:body:read
sleep 2; kill $LC
echo "=== ERRORS"
grep -A14 "FATAL EXCEPTION" log.txt | head -30
grep -E "CONSOLE|ANR in" log.txt | head -10
grep -E "RoleManager|PermissionPolicy|Process com.nuwa|com.nuwa.rasael.*(died|crash)|F DEBUG|lowmemorykiller" log.txt | head -30
echo "=== AROUND"; grep -B60 "app died" log.txt | grep -E "nuwa|lowmem|Kill|kill|died|crash|chromium|libc|DEBUG|webview|WebView|am_proc| E " | tail -40 | cut -c1-230
echo "=== END"
