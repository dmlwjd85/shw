#!/usr/bin/env bash
# 시험용 앱을 에뮬레이터에 설치해 실행하고, 죽지 않는지 확인한 뒤 표지 화면을 찍는다.
set -euo pipefail

apk=apk/app-debug.apk
app_id=$(node -p 'require("./capacitor.config.json").appId')
pkg="$app_id.preview"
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
adb shell am start -W -n "$pkg/$app_id.MainActivity"
sleep 25
expect_screen() {
  for attempt in {1..6}; do
    text=$(settled "$1")
    adb exec-out screencap -p > "$out/$1.png"
    if [[ "$text" == *"$2"* ]]; then
      echo "$text" | note "$1"
      return 0
    fi
    sleep 3
  done
  echo "$text" | note "$1"
  exit 1
}
expect_screen cover "확장팩"
tap cover "확장팩"
expect_screen packs "130종"
tap packs "모두 켜기"
expect_screen all "293종"
adb shell input keyevent 4
expect_screen back "새로 꾸미기"
tap back "아이돌 무대"
expect_screen editor "완성"
adb shell pidof "$pkg"
# 편집 화면에서 가로로 전환해도 편집이 유지되는지 검사한다.
adb shell settings put system accelerometer_rotation 0
adb shell settings put system user_rotation 1
sleep 5
expect_screen landscape "완성"
python3 - "$out/landscape.png" <<'PY'
import struct,sys
with open(sys.argv[1],"rb") as image:
    width,height = struct.unpack(">II",image.read(24)[16:24])
assert width>height, (width,height)
PY
adb shell settings put system user_rotation 0
sleep 4
expect_screen portrait "완성"
