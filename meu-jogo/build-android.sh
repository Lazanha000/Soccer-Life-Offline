#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"

if ! command -v node >/dev/null 2>&1 || ! command -v npm >/dev/null 2>&1; then
  echo "Node.js (LTS) and npm are required." >&2; exit 1
fi
npm install
if [ ! -d android ]; then npx cap add android; fi
npx cap sync android
python3 apply-offline-android.py
cd android
./gradlew --no-daemon assembleDebug
printf '\nAPK: %s\n' "$PWD/app/build/outputs/apk/debug/app-debug.apk"
