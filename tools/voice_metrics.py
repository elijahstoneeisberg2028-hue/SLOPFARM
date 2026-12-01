"""
Objective voice-quality metrics (no listening required):
  UTMOS22-strong  — predicted Mean Opinion Score (1–5) of naturalness (VoiceMOS 2022 winner)
Usage: python tools/voice_metrics.py file1.wav [file2.wav ...]
"""
import sys
from pathlib import Path

import numpy as np
import onnxruntime as ort
import soundfile as sf
from scipy.signal import resample_poly

ROOT = Path(__file__).resolve().parent.parent
_sess = None


def utmos(path: str) -> float:
    global _sess
    if _sess is None:
        _sess = ort.InferenceSession(str(ROOT / "models" / "utmos" / "utmos22_strong.onnx"), providers=["CPUExecutionProvider"])
    x, sr = sf.read(path, dtype="float32", always_2d=True)
    x = x.mean(axis=1)
    if sr != 16000:
        g = np.gcd(sr, 16000)
        x = resample_poly(x, 16000 // g, sr // g).astype(np.float32)
    # Score in ~10 s windows and average (the model was verified on clips up to 10 s).
    win = 16000 * 10
    scores = []
    for s in range(0, max(1, len(x) - 16000), win):
        seg = x[s : s + win]
        if len(seg) < 16000 * 1.5:
            continue
        scores.append(float(_sess.run(None, {"wave": seg[None, :]})[0][0]))
    return float(np.mean(scores)) if scores else float("nan")


if __name__ == "__main__":
    for p in sys.argv[1:]:
        print(f"{utmos(p):.3f}  {p}")
