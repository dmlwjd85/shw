#!/usr/bin/env bash
# 시험용 앱을 에뮬레이터에 설치해 실행하고, 죽지 않는지 확인한 뒤 표지 화면을 찍는다.
# 화면에 보이는 글자와 광고 기록도 실행 기록(notice)에 남긴다.
set -euo pipefail

apk=android/app/build/outputs/apk/debug/app-debug.apk
pkg=io.github.dmlwjd85.shw
out=smoke
mkdir -p "$out"

# 실행 기록에 한 줄짜리 알림을 남긴다. 줄바꿈은 GitHub 형식으로 바꾼다.
note() {
  python3 -c 'import sys; print("::notice title=smoke " + sys.argv[1] + "::" + sys.stdin.read().strip()[:1800].replace("%", "%25").replace("\r", "").replace("\n", "%0A"))' "$1"
}

# 지금 화면에 보이는 글자를 파일로 남긴다.
screen() {
  adb shell uiautomator dump /sdcard/ui.xml > /dev/null 2>&1 || true
  adb exec-out cat /sdcard/ui.xml > "$out/$1.xml" 2> /dev/null || true
  python3 - "$out/$1.xml" <<'PY'
import re, sys
try:
    xml = open(sys.argv[1], encoding="utf-8", errors="replace").read()
except OSError:
    xml = ""
seen = []
for text, desc in re.findall(r'text="([^"]*)"[^>]*?content-desc="([^"]*)"', xml):
    for s in (text, desc):
        if s and s not in seen:
            seen.append(s)
print(" | ".join(seen) or "(화면 글자를 읽지 못함)")
PY
}

# 글자가 적힌 곳을 누른다. 못 찾으면 1을 돌려준다.
tap() {
  python3 - "$out/$1.xml" "$2" <<'PY' | { read -r x y && adb shell input tap "$x" "$y"; }
import re, sys
xml = open(sys.argv[1], encoding="utf-8", errors="replace").read()
for node in re.findall(r"<node [^>]*>", xml):
    if re.search(r'(text|content-desc)="' + re.escape(sys.argv[2]) + '"', node):
        x1, y1, x2, y2 = map(int, re.search(r'bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"', node).groups())
        print((x1 + x2) // 2, (y1 + y2) // 2)
        break
PY
}

adb install -r "$apk"
adb logcat -c
adb shell am start -W -n "$pkg/.MainActivity"
# 화면이 뜨고 시험 광고를 불러올 시간을 준다.
sleep 45
adb exec-out screencap -p > "$out/cover.png"
screen cover > /dev/null
sleep 3
screen cover | note "cover screen"

if tap cover "시리즈"; then
  sleep 4
  adb exec-out screencap -p > "$out/shelf.png"
  screen shelf | note "series screen"
else
  echo "(시리즈 버튼을 찾지 못함)" | note "series screen"
fi

adb logcat -d > "$out/logcat.txt"
{ grep -oE "bannerAd(Loaded|FailedToLoad|SizeChanged)" "$out/logcat.txt" | sort | uniq -c || true; } | note "banner events"
{ grep -iE "bannerAdFailedToLoad|failed to load|No fill|Ads *:|AdMob|MobileAds" "$out/logcat.txt" | cut -c1-260 | tail -12 || true; } | note "ads log"
{ grep -E "Capacitor/Console" "$out/logcat.txt" | grep -iE "error|uncaught|unhandled" | cut -c1-260 | tail -8 || true; } | note "console errors"

if ! adb shell pidof "$pkg" > /dev/null; then
  echo "::error title=smoke::앱이 실행 중이 아닙니다."
  exit 1
fi
if grep -A4 "FATAL EXCEPTION" "$out/logcat.txt" | grep -q "$pkg"; then
  echo "::error title=smoke::앱이 실행 중에 멈췄습니다."
  grep -A20 "FATAL EXCEPTION" "$out/logcat.txt" | head -60
  exit 1
fi
