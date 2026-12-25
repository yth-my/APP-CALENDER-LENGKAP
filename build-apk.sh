#!/bin/bash
# Build APK tanpa Gradle (aapt2 + javac + d8 + zipalign + apksigner),
# untuk mesin yang daemon Gradle-nya tidak bisa jalan. Proyek Gradle
# tetap jalur utama (./gradlew assembleRelease / GitHub Actions).
# Butuh: JAVA_HOME (JDK 21), ANDROID_HOME (SDK dengan build-tools 36.0.0
# dan platforms/android-36.1). Signing: keystore.jks + .keystore-pass di
# folder proyek (keduanya TIDAK masuk repo), atau env
# KALENDER_LENGKAP_KEYSTORE / _KEYSTORE_PASSWORD / _KEY_ALIAS / _KEY_PASSWORD.
set -euo pipefail
cd "$(dirname "$0")"
: "${JAVA_HOME:?set JAVA_HOME ke JDK 21}"
: "${ANDROID_HOME:?set ANDROID_HOME ke Android SDK}"
export PATH="$JAVA_HOME/bin:$PATH"
BT="$ANDROID_HOME/build-tools/36.0.0"
ANDROID_JAR="$ANDROID_HOME/platforms/android-36.1/android.jar"
OUT="$PWD/build/manual"
rm -rf "$OUT"; mkdir -p "$OUT/classes" "$OUT/dex" "$OUT/compiled"
# aapt2 manual butuh atribut package; manifest Gradle tidak memakainya,
# jadi buat salinan sementara ber-package untuk build manual ini saja.
sed 's|<manifest |<manifest package="id.edunusa.kalenderlengkap" |' \
  app/src/main/AndroidManifest.xml > "$OUT/AndroidManifest.xml"
"$BT/aapt2" compile --dir app/src/main/res -o "$OUT/compiled/res.zip"
"$BT/aapt2" link -o "$OUT/unsigned.apk" -I "$ANDROID_JAR" \
  --manifest "$OUT/AndroidManifest.xml" -A app/src/main/assets \
  "$OUT/compiled/res.zip" \
  --min-sdk-version 24 --target-sdk-version 36 \
  --version-code 1 --version-name 1.0
javac -source 8 -target 8 -bootclasspath "$ANDROID_JAR" \
  -d "$OUT/classes" app/src/main/java/id/edunusa/kalenderlengkap/MainActivity.java
"$BT/d8" --lib "$ANDROID_JAR" --min-api 24 --output "$OUT/dex" \
  $(find "$OUT/classes" -name '*.class')
(cd "$OUT/dex" && zip -q ../unsigned.apk classes.dex)
"$BT/zipalign" -f 4 "$OUT/unsigned.apk" "$OUT/aligned.apk"
KS="${KALENDER_LENGKAP_KEYSTORE:-$PWD/keystore.jks}"
ALIAS="${KALENDER_LENGKAP_KEY_ALIAS:-kalenderlengkap}"
PASS="${KALENDER_LENGKAP_KEYSTORE_PASSWORD:-$(cat .keystore-pass)}"
KEYPASS="${KALENDER_LENGKAP_KEY_PASSWORD:-$PASS}"
"$BT/apksigner" sign --ks "$KS" --ks-key-alias "$ALIAS" \
  --ks-pass "pass:$PASS" --key-pass "pass:$KEYPASS" \
  --out "$OUT/kalender-lengkap.apk" "$OUT/aligned.apk"
"$BT/apksigner" verify --verbose "$OUT/kalender-lengkap.apk" | head -5
ls -la "$OUT/kalender-lengkap.apk"
