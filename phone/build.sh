#!/usr/bin/env bash
set -e
cd "$(dirname "$0")"
SDK="${ANDROID_HOME:?ANDROID_HOME is not set}"
BT="$SDK/build-tools/$(ls "$SDK/build-tools" | sort -V | tail -1)"
JAR="$SDK/platforms/android-34/android.jar"
KEY=../debug.keystore
rm -rf out && mkdir -p out/classes
[ -f $KEY ] || keytool -genkeypair -keystore $KEY -storepass android -keypass android -alias debug -keyalg RSA -validity 10000 -dname CN=Debug
"$BT/aapt2" compile --dir res -o out/res.zip
"$BT/aapt2" link ${DEBUGGABLE:+--debug-mode} -o out/base.apk -I "$JAR" --manifest AndroidManifest.xml --rename-manifest-package com.nuwa.hatif -A assets out/res.zip
javac --release 11 -cp "$JAR" -d out/classes src/com/salem/phone/*.java
"$BT/d8" --min-api 29 --lib "$JAR" --output out $(find out/classes -name '*.class')
(cd out && zip -q base.apk classes.dex)
"$BT/zipalign" -f 4 out/base.apk out/aligned.apk
"$BT/apksigner" sign --ks $KEY --ks-pass pass:android --out out/phone.apk out/aligned.apk
"$BT/apksigner" verify out/phone.apk
ls -l out/phone.apk
