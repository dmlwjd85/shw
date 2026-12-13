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

# 느린 에뮬레이터가 띄우는 "응답 없음" 창을 닫고, 지금 화면의 글자를 돌려준다.
settled() {
  local texts=""
  for _ in 1 2 3 4 5 6; do
    texts=$(screen "$1")
    case "$texts" in
      *"isn't responding"*) tap "$1" "Wait" || true; sleep 6 ;;
      *) break ;;
    esac
  done
  echo "$texts"
}

adb install -r "$apk"
settled boot > /dev/null
adb logcat -c
adb shell am start -W -n "$pkg/.MainActivity"
# 화면이 뜨고 시험 광고를 불러올 시간을 준다.
sleep 45
settled cover > /dev/null
sleep 3
adb exec-out screencap -p > "$out/cover.png"
settled cover | note "cover screen"

# 화면 아래쪽에 무엇이 어디에 놓였는지(배너와 버튼이 겹치지 않는지) 남긴다.
{
  adb shell wm size
  python3 - "$out/cover.xml" <<'PY'
import re, sys
xml = open(sys.argv[1], encoding="utf-8", errors="replace").read()
nodes = []
for node in re.findall(r"<node [^>]*>", xml):
    get = lambda k: (re.search(k + r'="([^"]*)"', node) or [None, ""])[1]
    b = re.search(r'bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"', node)
    if b:
        nodes.append((list(map(int, b.groups())), get("class").split(".")[-1], get("text") or get("content-desc")))
height = max(n[0][3] for n in nodes) if nodes else 0
for bounds, cls, label in nodes:
    if bounds[3] > height * 0.72 and bounds[1] > height * 0.3:
        print(bounds, cls, label[:30])
PY
} 2>&1 | head -40 | note "cover layout"

# 작품집으로 갔다가 뒤로 가기로 돌아오고, 시리즈 책장을 연다.
if tap cover "내 작품집 · 0"; then
  sleep 4
  settled album | note "album screen"
  adb shell input keyevent 4
  sleep 3
  settled back | note "after back"
fi
if tap cover "시리즈"; then
  sleep 5
  adb exec-out screencap -p > "$out/shelf.png"
  settled shelf | note "series screen"
else
  echo "(시리즈 버튼을 찾지 못함)" | note "series screen"
fi

# 에뮬레이터에서 광고 서버에 닿는지 본다. 닿지 않으면 시험 광고가 뜨지 않는 것이 당연하다.
{ adb shell 'echo | nc -w 6 pagead2.googlesyndication.com 443 > /dev/null 2>&1 && echo reachable || echo unreachable' || true; } | note "ad server"

adb logcat -d > "$out/logcat.txt"
{ grep -oE "bannerAd(Loaded|FailedToLoad|SizeChanged)" "$out/logcat.txt" | sort | uniq -c || true; } | note "banner events"
{ grep -E "pluginId: (AdMob|NativePurchases)|Capacitor: (App|Loading)|bannerAd" "$out/logcat.txt" | cut -c1-200 | head -30 || true; } | note "plugin calls"
{ grep -E "GMA Debug CONTENT" "$out/logcat.txt" | grep -E "mads/gma|\"code\":4|RequestError" | cut -c1-1500 | head -4 || true; } | note "ads log"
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
