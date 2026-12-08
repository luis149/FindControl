"""Ensayo ciego DEC-107. Texto solo por pipe privado al parser, nunca a disco."""
import contextlib
import hashlib
import io
import json
import os
from pathlib import Path
import socket
import sys
import time
import traceback

START = time.perf_counter()
ROOT = Path(__file__).resolve().parents[1]
TRIAL = ROOT / "storage/paddle-ocr-trial"
if sys.argv[1:] != ["--confirm-fixed-local-trial"]:
    raise RuntimeError("EXPLICIT_TRIAL_FLAG_REQUIRED")
if (TRIAL / ".fincontrol-trial-owner").read_text() != "FinControl PaddleOCR isolated trial DEC-107":
    raise RuntimeError("TRIAL_OWNER_REQUIRED")

for key in ("HOME", "USERPROFILE", "HF_HOME", "MODELSCOPE_CACHE", "PADDLE_HOME",
            "PADDLE_PDX_CACHE_HOME", "XDG_CACHE_HOME"):
    os.environ[key] = str(TRIAL / "runtime-cache" / key.lower())
    Path(os.environ[key]).mkdir(parents=True, exist_ok=True)
os.environ.update({
    "PADDLE_PDX_DISABLE_MODEL_SOURCE_CHECK": "True", "HF_HUB_OFFLINE": "1",
    "HF_HUB_DISABLE_TELEMETRY": "1", "OMP_NUM_THREADS": "2", "MKL_NUM_THREADS": "2",
    "AISTUDIO_LOG": "critical",
})
blocked = []


def audit(event, args):
    if event in ("socket.connect", "socket.getaddrinfo", "socket.sendto"):
        blocked.append(event)
        raise RuntimeError("TRIAL_NETWORK_FORBIDDEN")


sys.addaudithook(audit)
# Verificar el bloqueo ANTES de leer fotos o importar bibliotecas de inferencia.
try:
    socket.getaddrinfo("example.invalid", 443)
    raise RuntimeError("NETWORK_GUARD_FAILED")
except RuntimeError as error:
    if str(error) != "TRIAL_NETWORK_FORBIDDEN":
        raise
blocked.clear()
report = {"status": "running", "rows": [], "rawTextSaved": False,
          "networkGuard": "python-audit-hook-not-OS-sandbox"}
logs = io.StringIO()
originals = [
    ("handwritten", ROOT / "storage/receipt-fixtures/WhatsApp Image 2026-12-07 at 19.06.22.jpeg",
     "93b525e2064408fa242998229c3b73807566891ab9b5d9af2b3ba6f3dbcbc7c3"),
    ("printed", ROOT / "storage/receipt-fixtures/FinControl-OCR-VALIDADA-bea8d9f4.jpg",
     "719650f62a54a8c345f9d6fc3ef2d804165da9648408f2eaee5b5155e3197dfb"),
]


def grouped_text(result):
    # Agrupación geométrica genérica: no consulta campos ni respuestas esperadas.
    lines = []
    for text, box in zip(result["rec_texts"], result["rec_boxes"]):
        left, top, right, bottom = [float(x) for x in box]
        center, height = (top + bottom) / 2, max(1, bottom - top)
        match = next((row for row in lines
                      if abs(row["center"] - center) <= min(row["height"], height) * 0.5), None)
        if match is None:
            match = {"center": center, "height": height, "parts": []}
            lines.append(match)
        match["parts"].append((left, text))
    return "\n".join(" ".join(text for _, text in sorted(row["parts"]))
                     for row in sorted(lines, key=lambda row: row["center"]))


try:
    with contextlib.redirect_stdout(logs), contextlib.redirect_stderr(logs):
        for model in json.loads((TRIAL / "models-manifest.json").read_text()):
            data = (TRIAL / "models" / model["model"] / model["file"]).read_bytes()
            if hashlib.sha256(data).hexdigest() != model["sha256"]:
                raise RuntimeError("MODEL_HASH_CHANGED")
        for _, path, expected in originals:
            if hashlib.sha256(path.read_bytes()).hexdigest() != expected:
                raise RuntimeError("FIXTURE_HASH_CHANGED")
        import numpy as np
        from PIL import Image, ImageDraw, ImageFont, ImageOps
        import psutil
        from paddleocr import PaddleOCR

        process = psutil.Process()
        imported = time.perf_counter()
        ocr = PaddleOCR(
            text_detection_model_name="PP-OCRv5_mobile_det",
            text_detection_model_dir=str(TRIAL / "models/PP-OCRv5_mobile_det"),
            text_recognition_model_name="latin_PP-OCRv5_mobile_rec",
            text_recognition_model_dir=str(TRIAL / "models/latin_PP-OCRv5_mobile_rec"),
            use_doc_orientation_classify=False, use_doc_unwarping=False,
            use_textline_orientation=False, device="cpu", enable_mkldnn=False,
            cpu_threads=2,
        )
        report["importMs"] = round((imported - START) * 1000)
        report["initializeMs"] = round((time.perf_counter() - imported) * 1000)
        font = ImageFont.truetype(str(Path(os.environ["WINDIR"]) / "Fonts/arial.ttf"), 40)

        def synthetic(lines):
            image = Image.new("RGB", (1400, 700), "white")
            draw = ImageDraw.Draw(image)
            for index, text in enumerate(lines):
                draw.text((80, 80 + index * 85), text, font=font, fill="black")
            return np.asarray(image)[:, :, ::-1].copy()

        cases = [(name, path) for name, path, _ in originals]
        cases.insert(1, ("handwritten-warm", originals[0][1]))
        cases.extend([
            ("blank", synthetic([])),
            ("ambiguous-total", synthetic(["COMERCIO: LOCAL BETA", "FECHA: 2026-12-05",
                                          "TOTAL: USD 21.05", "TOTAL: USD 25.70"])),
            ("subtotal-only", synthetic(["COMERCIO: LOCAL GAMMA", "FECHA: 2026-12-06",
                                        "SUBTOTAL: USD 18.00"])),
            ("subtotal-and-total", synthetic(["COMERCIO: LOCAL DELTA", "FECHA: 2026-12-06",
                                             "SUBTOTAL: USD 18.00", "TOTAL: USD 20.05"])),
        ])
        for name, source in cases:
            if isinstance(source, Path):
                with Image.open(source) as raw:
                    image = ImageOps.exif_transpose(raw).convert("RGB")
                    image.thumbnail((2048, 2048))
                    source = np.asarray(image)[:, :, ::-1].copy()
            began = time.perf_counter()
            results = ocr.predict(source)
            elapsed = round((time.perf_counter() - began) * 1000)
            if len(results) != 1:
                raise RuntimeError("UNEXPECTED_RESULT_COUNT")
            result = results[0]
            raw_text = "\n".join(result["rec_texts"])
            report["rows"].append({
                "name": name, "elapsedMs": elapsed,
                "processPeakWorkingSetBytes": process.memory_info().peak_wset,
                "recognizedCharacters": len(raw_text.strip()),
                "rawText": raw_text, "groupedText": grouped_text(result),
                "recognizedLines": len(result["rec_texts"]),
                "scores": [round(float(x), 3) for x in result["rec_scores"]],
            })
        report["originalsUnchanged"] = all(
            hashlib.sha256(path.read_bytes()).hexdigest() == expected
            for _, path, expected in originals)
        report["status"] = "completed"
except Exception as error:
    report.update(status="failed", errorType=type(error).__name__,
                  errorMessage=str(error)[:400],
                  stack=[{"file": Path(x.filename).name, "line": x.lineno, "function": x.name}
                         for x in traceback.extract_tb(error.__traceback__)])
finally:
    report["blockedNetworkAttempts"] = len(blocked)
    report["totalProcessMs"] = round((time.perf_counter() - START) * 1000)
    # El padre no imprime ni persiste rawText/groupedText: solo parsea y descarta.
    print("FINCONTROL_TRIAL_RESULT=" + json.dumps(report, ensure_ascii=True))
