#!/usr/bin/env bash
# 시험용 앱을 에뮬레이터에 설치해 실행하고, 죽지 않는지 확인한 뒤 표지 화면을 찍는다.
set -euo pipefail

apk=android/app/build/outputs/apk/debug/app-debug.apk
pkg=io.github.dmlwjd85.shw
out=smoke
mkdir -p "$out"

adb install -r "$apk"
adb logcat -c
adb shell am start -W -n "$pkg/.MainActivity"
# 화면이 뜨고 시험 광고를 불러올 시간을 준다.
sleep 45
adb exec-out screencap -p > "$out/cover.png"
adb logcat -d > "$out/logcat.txt"

# 확인한 내용을 실행 기록에 남긴다.
banner=$(grep -oE "bannerAd(Loaded|FailedToLoad)" "$out/logcat.txt" | sort | uniq -c | tr '\n' ' ' || true)
errors=$(grep -cE "Capacitor/Console.*(E|Error)[ :]" "$out/logcat.txt" || true)
echo "::notice title=smoke::banner events: ${banner:-none} / console errors: ${errors}"

if ! adb shell pidof "$pkg" > /dev/null; then
  echo "::error title=smoke::앱이 실행 중이 아닙니다."
  exit 1
fi
if grep -A4 "FATAL EXCEPTION" "$out/logcat.txt" | grep -q "$pkg"; then
  echo "::error title=smoke::앱이 실행 중에 멈췄습니다."
  grep -A20 "FATAL EXCEPTION" "$out/logcat.txt" | head -60
  exit 1
fi
