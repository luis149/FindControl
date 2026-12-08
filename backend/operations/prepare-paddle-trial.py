"""Preparación DEC-107: solo metadatos y pesos oficiales, nunca imágenes."""
import concurrent.futures
import hashlib
import json
from pathlib import Path
import re
import sys
import urllib.request

ROOT = Path(__file__).resolve().parents[1]
TRIAL = ROOT / "storage/paddle-ocr-trial"
if (TRIAL / ".fincontrol-trial-owner").read_text() != "FinControl PaddleOCR isolated trial DEC-107":
    raise RuntimeError("TRIAL_OWNER_REQUIRED")

MODELS = [
    ("PP-OCRv5_mobile_det", "0d63e78e2b680928f6b1747d76a08db6e645efb7", [
        ("inference.json", 229777, "git", "6cd678f39460a27372f8fe570e4e12e7a383418f"),
        ("inference.yml", 903, "git", "579d10695d2dd6e85c5ecba02d151ae5c077aa49"),
        ("inference.pdiparams", 4692937, "sha256", "afa1820cb16c1fd0dad589d0f8b389139061c1ef6d68019685fd07be997dda5b"),
    ]),
    ("latin_PP-OCRv5_mobile_rec", "ab2cd5cc5fa6309be2e5acdfe66eca2c2c127d57", [
        ("inference.json", 217712, "git", "c3e40e467fb1cba73ac21a844bdcd03137392ff4"),
        ("inference.yml", 6817, "git", "89550cda19e4cebea8807bbbc632a8980bbc8880"),
        ("inference.pdiparams", 7965915, "sha256", "53cdc8b481a7394bb108f96d0fb3432b0a8f392e22c7d18f06dbb2d42b8b25f9"),
    ]),
]


def get(url, limit):
    if not url.startswith(("https://pypi.org/", "https://huggingface.co/PaddlePaddle/")):
        raise RuntimeError("SOURCE_NOT_ALLOWED")
    with urllib.request.urlopen(url, timeout=60) as response:
        data = response.read(limit + 1)
    if len(data) > limit:
        raise RuntimeError("DOWNLOAD_TOO_LARGE")
    return data


def inspect_package(item):
    name, version = item
    data = json.loads(get(f"https://pypi.org/pypi/{name}/{version}/json", 3000000))
    wheels = [f for f in data["urls"] if f["filename"].endswith(".whl")
              and ("win_amd64" in f["filename"] or "none-any" in f["filename"])]
    return {"name": name, "version": version,
            "license": data["info"].get("license_expression") or data["info"].get("license"),
            "classifiers": [x for x in data["info"].get("classifiers", []) if x.startswith("License")],
            "windowsOrUniversalWheelMaxBytes": max((x["size"] for x in wheels), default=0),
            "wheels": [{"name": f["filename"], "bytes": f["size"], "sha256": f["digests"]["sha256"]}
                       for f in wheels]}


if sys.argv[1:] == ["--inspect-locked-packages"]:
    lock = (ROOT / "operations/paddle-ocr-trial.lock").read_text()
    packages = re.findall(r"^([\w-]+)==([^\s\\]+)", lock, re.M)
    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
        rows = list(pool.map(inspect_package, packages))
    report = {"packages": rows,
              "conservativeWheelBytes": sum(x["windowsOrUniversalWheelMaxBytes"] for x in rows)}
    (TRIAL / "package-provenance.json").write_text(json.dumps(report, indent=2), encoding="utf-8")
    print(json.dumps({"count": len(rows), "conservativeWheelBytes": report["conservativeWheelBytes"],
                      "licenses": [{"name": x["name"], "license": (x["license"] or "")[:140],
                                    "classifiers": x["classifiers"]} for x in rows]}, indent=2))
elif sys.argv[1:] == ["--download-fixed-models"]:
    manifest = []
    for model, revision, files in MODELS:
        directory = TRIAL / "models" / model
        directory.mkdir(parents=True, exist_ok=False)
        for name, size, kind, expected in files:
            url = f"https://huggingface.co/PaddlePaddle/{model}/resolve/{revision}/{name}"
            data = get(url, size)
            actual = (hashlib.sha256(data).hexdigest() if kind == "sha256"
                      else hashlib.sha1(f"blob {len(data)}\0".encode() + data).hexdigest())
            if len(data) != size or actual != expected:
                raise RuntimeError("MODEL_INTEGRITY_FAILED")
            with (directory / name).open("xb") as output:
                output.write(data)
            manifest.append({"model": model, "revision": revision, "file": name,
                             "url": url, "bytes": size, "sha256": hashlib.sha256(data).hexdigest(),
                             "sourceHashKind": kind, "sourceHash": expected,
                             "modelCardLicense": "apache-2.0"})
    with (TRIAL / "models-manifest.json").open("x", encoding="utf-8") as output:
        json.dump(manifest, output, indent=2)
    print(json.dumps({"modelFiles": len(manifest), "bytes": sum(x["bytes"] for x in manifest)}))
else:
    raise RuntimeError("EXPLICIT_PREPARATION_FLAG_REQUIRED")
