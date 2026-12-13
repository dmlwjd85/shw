#!/usr/bin/env bash
# 최종 AAB에서 구글 플레이가 읽는 앱 ID와 동봉된 상품의 패키지명을 직접 비교한다.
set -euo pipefail

aab=android/app/build/outputs/bundle/release/app-release.aab
tool="$RUNNER_TEMP/bundletool.jar"
curl --fail --location --silent --show-error --retry 3 \
  https://github.com/google/bundletool/releases/download/1.18.3/bundletool-all-1.18.3.jar -o "$tool"
echo "a099cfa1543f55593bc2ed16a70a7c67fe54b1747bb7301f37fdfd6d91028e29  $tool" | sha256sum --check
java -jar "$tool" validate --bundle="$aab"
java -jar "$tool" dump manifest --bundle="$aab" --module=base > "$RUNNER_TEMP/base-manifest.xml"
python3 - "$aab" "$RUNNER_TEMP/base-manifest.xml" <<'PY'
import json, sys, xml.etree.ElementTree as ET
from pathlib import Path
from zipfile import ZipFile

config = json.loads(Path('capacitor.config.json').read_text())
root = ET.parse(sys.argv[2]).getroot()
package = root.attrib['package']
android = '{http://schemas.android.com/apk/res/android}'
assert any(p.get(android+'name') == 'com.android.vending.BILLING' for p in root.findall('uses-permission'))
assert any(p.get(android+'name') == 'com.google.android.play.billingclient.version' and p.get(android+'value')
           for p in root.findall('application/meta-data'))
strings = {s.attrib['name']: s.text for s in ET.parse('android/app/src/main/res/values/strings.xml').getroot()}
assert package == config['appId'] == strings['package_name'] == strings['custom_url_scheme'], package
assert config['appName'] == strings['app_name'] == strings['title_activity_main']
with ZipFile(sys.argv[1]) as z:
    assert z.testzip() is None
    assert any(b'PlayStore' in z.read(n) for n in z.namelist()
               if n.startswith('base/assets/public/') and n.endswith('.js'))
    native = json.loads(z.read('base/assets/capacitor.config.json'))
    assert native['appId'] == package
    products = json.loads(z.read('base/assets/public/play-products.json'))
    assert products['packageName'] == package
    assert products['appName'] == config['appName']
    assert len({p['productId'] for p in products['products']}) == 6
    for f in Path('dist-app').rglob('*'):
        if f.is_file():
            assert z.read('base/assets/public/' + str(f.relative_to('dist-app'))) == f.read_bytes(), f
    print('AAB', config['appName'], package, [p['productId'] for p in products['products']])
PY

mkdir -p output
if [[ -n "${SHW_KEYSTORE_FILE:-}" ]]; then
  jarsigner -verify "$aab"
  expected=$(node -p 'require("./android/signers.json").upload')
  actual=$(keytool -printcert -rfc -jarfile "$aab" | openssl x509 -outform DER | sha256sum | cut -d' ' -f1)
  if [[ "$expected" != "$actual" ]]; then
    echo "Unexpected Play upload certificate" >&2
    exit 1
  fi
  cp "$aab" output/shw-release.aab
else
  cp "$aab" output/shw-release-unsigned.aab
fi
cp dist-app/play-products.json output/
(cd output && sha256sum *.aab > SHA256SUMS)
