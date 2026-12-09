#!/usr/bin/env bash
# Builds the APK with the Android SDK command line tools only (no Gradle, no downloads).
set -euo pipefail
cd "$(dirname "$0")"
SDK="${ANDROID_HOME:?set ANDROID_HOME to your Android SDK}"
BT="$(ls -d "$SDK"/build-tools/* | sort -V | tail -1)"
JAR="$SDK/platforms/android-34/android.jar"
rm -rf out && mkdir -p out/classes out/dex
[ -f debug.keystore ] || keytool -genkeypair -keystore debug.keystore -storepass android -keypass android -alias debug -keyalg RSA -keysize 2048 -validity 10000 -dname CN=Debug
"$BT/aapt2" compile --dir res -o out/res.zip
"$BT/aapt2" link -o out/base.apk -I "$JAR" --manifest AndroidManifest.xml --rename-manifest-package com.nuwa.rasael -A assets out/res.zip
javac -encoding UTF-8 --release 11 -cp "$JAR" -d out/classes src/com/salem/messages/*.java
"$BT/d8" --min-api 26 --lib "$JAR" --output out/dex $(find out/classes -name '*.class')
(cd out/dex && zip -q ../base.apk classes.dex)
"$BT/zipalign" -f 4 out/base.apk out/aligned.apk
"$BT/apksigner" sign --ks debug.keystore --ks-pass pass:android --out out/messages.apk out/aligned.apk
"$BT/apksigner" verify --verbose --print-certs out/messages.apk
echo "APK: out/messages.apk"
