#!/usr/bin/env bash
# Real calls on the emulator: fresh install, default phone app, incoming, answer, outgoing, blocking.
P=com.nuwa.hatif
A=$P/com.salem.phone.MainActivity
mkdir -p shots
fail=0
check() { if eval "$2" >/dev/null 2>&1; then echo "OK   $1"; else echo "FAIL $1"; fail=1; fi; }
shot() { adb exec-out screencap -p > shots/$1.png; }
pid() { timeout 20 adb shell pidof $P; }
telecom() { timeout 30 adb shell dumpsys telecom; }
top() { timeout 30 adb shell dumpsys activity activities | grep -m3 -E "ResumedActivity"; }
live() { telecom | sed -n '/mCalls:/,/mCallAudioManager\|CallAudioModeStateMachine\|Historical/p' | grep -c "Call TC@"; }
adb install phone/out/phone.apk
adb logcat -c
adb logcat > log.txt 2>&1 &
LC=$!
timeout 60 adb shell am start -W -n $A; sleep 8
check "opens with no permissions" pid
shot 1-fresh
for p in CALL_PHONE READ_PHONE_STATE ANSWER_PHONE_CALLS READ_CONTACTS WRITE_CONTACTS READ_CALL_LOG WRITE_CALL_LOG POST_NOTIFICATIONS; do adb shell pm grant $P android.permission.$p; done
adb shell cmd role add-role-holder android.app.role.DIALER $P; sleep 8
adb shell cmd role get-role-holders android.app.role.DIALER
check "became default phone app" "adb shell cmd role get-role-holders android.app.role.DIALER | grep $P"
adb shell am force-stop $P
timeout 60 adb shell am start -W -n $A; sleep 7
shot 2-home

echo "--- incoming"
adb emu gsm call 0501234567; sleep 7
shot 3-incoming
check "app alive while ringing" pid
check "call screen or notification shown" "top | grep CallActivity || adb shell dumpsys notification --noredact | grep 'pkg=$P'"
timeout 60 adb shell am start -n $A >/dev/null
adb shell input keyevent KEYCODE_CALL; sleep 6
shot 4-active
check "answered call shows call screen" "top | grep CallActivity || adb shell dumpsys notification --noredact | grep 'pkg=$P'"
check "call is active" "telecom | grep -E 'ACTIVE'"
adb emu gsm cancel 0501234567; sleep 6
shot 5-after

echo "--- outgoing"
adb shell am start -a android.intent.action.CALL -d tel:0559998888; sleep 7
shot 6-outgoing
check "outgoing call opens our call screen" "top | grep $P"
adb shell input keyevent KEYCODE_ENDCALL; sleep 5

echo "--- blocking unknown numbers"
adb shell am force-stop $P
echo "<?xml version='1.0' encoding='utf-8' standalone='yes' ?><map><string name=\"bUnknown\">1</string><string name=\"welcomed\">1</string></map>" > p.xml
adb push p.xml /data/local/tmp/p.xml
adb shell run-as $P mkdir -p shared_prefs
adb shell run-as $P cp /data/local/tmp/p.xml shared_prefs/p.xml
adb shell input keyevent KEYCODE_HOME; sleep 2
adb emu gsm call 0533334444; sleep 8
shot 7-blocked
check "unknown caller was blocked and recorded" "adb shell run-as $P cat shared_prefs/p.xml | grep blockedLog"
check "blocked call not left in the call log" "! adb shell content query --uri content://call_log/calls --projection number | grep 0533334444"
adb emu gsm cancel 0533334444; sleep 4
adb shell content query --uri content://call_log/calls --projection number:type:date
check "blocked call still gone after hanging up" "! adb shell content query --uri content://call_log/calls --projection number | grep 0533334444"

echo "--- tel link"
timeout 60 adb shell am start -W -a android.intent.action.DIAL -d tel:0112223333 $P; sleep 6
shot 8-dial
check "app alive at the end" pid
sleep 2; kill $LC
echo "=== PROCESS"; grep -E "Process com.nuwa|ActivityManager.*com.nuwa|Start proc.*nuwa|lowmemorykiller|F DEBUG" log.txt | tail -40 | cut -c1-200
timeout 20 adb shell pidof $P; telecom | head -5
echo "=== ERRORS"
grep -A16 "FATAL EXCEPTION" log.txt | head -40
grep -E "CONSOLE|ANR in" log.txt | head -20
check "no crash" "! grep -E 'FATAL EXCEPTION' log.txt"
check "no script errors" "! grep -E 'CONSOLE.*(Error|Uncaught)' log.txt"
cp log.txt shots/log.txt
exit $fail
