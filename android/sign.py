"""Sign a trusted build outside CI. This command never generates or replaces keys."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import shutil
import subprocess
import tempfile
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parent
WORK = ROOT.parent.parent / "work"
PINS = json.loads((ROOT / "signers.json").read_text())
KEYS = Path(os.environ.get("SHW_SIGNING_DIR", WORK / "shw-signing")).resolve()
JAR = ["jarsigner"] if shutil.which("jarsigner") else [
    "java", "-m", "jdk.jartool/sun.security.tools.jarsigner.Main"]
APK = ["apksigner"] if shutil.which("apksigner") else [
    "java", "-jar", os.environ.get("APKSIGNER_JAR", WORK / "signing-tools/usr/share/java/apksigner.jar")]


def require(condition, message):
    if not condition:
        raise SystemExit(message)


def sha(data):
    return hashlib.sha256(data).hexdigest()


def run(*args):
    return subprocess.check_output(args)


def credentials(role):
    store, password = KEYS / (role + ".p12"), KEYS / (role + ".pass")
    for path in (store, password):
        require(path.is_file() and not path.is_symlink(), f"Missing {role} credentials. Restore the original files.")
        require(not path.stat().st_mode & 0o077, f"Restrict permissions on {path.name} to the owner.")
    args = ["-keystore", store, "-storepass:file", password]
    cert = run("keytool", "-exportcert", "-alias", role, *args)
    require(sha(cert) == PINS[role], f"Unexpected {role} certificate. Signing stopped.")
    return args


def sign(aab, apk, dest):
    require(not dest.exists(), "Choose a new output directory.")
    require(not KEYS.is_relative_to(ROOT.parent), "Keep signing credentials outside the repository.")
    # Both builds must belong to the app and the preview must be its separate variant.
    with ZipFile(aab) as release, ZipFile(apk) as preview:
        for z, prefix in [(release, "base/"), (preview, "")]:
            config = json.loads(z.read(prefix + "assets/capacitor.config.json"))
            require(config["appId"] == "com.jjaem.shw", "Wrong app ID.")
        billing = "com.android.vending.BILLING"
        require(billing.encode() in release.read("base/manifest/AndroidManifest.xml"),
                "Missing Play Billing permission.")
        require(all(billing.encode(enc) not in preview.read("AndroidManifest.xml")
                    for enc in ("utf-8", "utf-16le")), "Billing must be absent from preview.")
        products = release.read("base/assets/public/play-products.json")
        require(json.loads(products)["packageName"] == "com.jjaem.shw", "Wrong Play catalog.")
        require("assets/public/play-products.json" not in preview.namelist() and
                "com.jjaem.shw.preview".encode("utf-16le") in preview.read("AndroidManifest.xml"),
                "Expected a preview APK.")
        require(not any(n.startswith("META-INF/") and n.endswith(".SF") for n in release.namelist()),
                "Use the unsigned AAB.")
    run(*APK, "verify", apk)
    upload = credentials("upload")
    credentials("preview")
    dest.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=dest.parent) as work:
        folder = Path(work) / "signed"
        folder.mkdir()
        bundle = folder / "shw-release.aab"
        test = folder / "shw-preview.apk"
        run(*JAR, *upload, "-digestalg", "SHA-256", "-sigalg", "SHA256withRSA",
            "-signedjar", bundle, aab, "upload")
        run(*JAR, "-verify", "-strict", *upload, bundle, "upload")
        run(*APK, "sign", "--ks", KEYS / "preview.p12", "--ks-key-alias", "preview",
            "--ks-pass", "file:" + str(KEYS / "preview.pass"), "--v4-signing-enabled", "false",
            "--out", test, apk)
        info = run(*APK, "verify", "--print-certs", test).decode().splitlines()
        signers = [line.split(": ")[-1] for line in info if "certificate SHA-256 digest:" in line]
        require(signers == [PINS["preview"]], "Preview signing verification failed.")
        (folder / "play-products.json").write_bytes(products)
        sums = [f"{sha(f.read_bytes())}  {f.name}\n" for f in sorted(folder.iterdir())]
        (folder / "SHA256SUMS.txt").write_text("".join(sums))
        folder.rename(dest)
        print("Verified upload and preview signatures:", dest)


if __name__ == "__main__":
    os.umask(0o077)
    parser = argparse.ArgumentParser(description=__doc__)
    for name in ("unsigned_aab", "preview_apk", "output"):
        parser.add_argument(name, type=Path)
    args = parser.parse_args()
    sign(args.unsigned_aab.resolve(), args.preview_apk.resolve(), args.output.resolve())
