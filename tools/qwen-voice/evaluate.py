"""Score voice takes: UTMOS naturalness (1-5), word error rate vs the intended text (speech recognition), pace.
Usage: python evaluate.py "<reference text>" take1.wav [take2.wav ...]   (or --json refs.json for per-file texts)
"""
import sys, json, re
import numpy as np, soundfile as sf
import onnxruntime as ort
from scipy.signal import resample_poly
from faster_whisper import WhisperModel

_mos = None


def utmos(path):
    """Same method as tools/voice_metrics.py (UTMOS22-strong ONNX, ~10 s windows averaged)."""
    global _mos
    model = __import__("pathlib").Path(__file__).resolve().parents[2] / "models/utmos/utmos22_strong.onnx"
    if not model.exists():
        return float("nan")  # optional: without the UTMOS model, takes are ranked by word accuracy only
    if _mos is None:
        _mos = ort.InferenceSession(str(__import__("pathlib").Path(__file__).resolve().parents[2] / "models/utmos/utmos22_strong.onnx"), providers=["CPUExecutionProvider"])
    x, sr = sf.read(path, dtype="float32", always_2d=True)
    x = x.mean(axis=1)
    if sr != 16000:
        g = np.gcd(sr, 16000)
        x = resample_poly(x, 16000 // g, sr // g).astype(np.float32)
    win = 16000 * 10
    scores = []
    for s in range(0, max(1, len(x) - 16000), win):
        seg = x[s : s + win]
        if len(seg) < 16000 * 1.5:
            continue
        scores.append(float(_mos.run(None, {"wave": seg[None, :]})[0][0]))
    return float(np.mean(scores)) if scores else float("nan")


_asr = None
NUM = {"10,000": "ten thousand", "10000": "ten thousand", "50": "fifty", "90": "ninety", "100": "one hundred", "27": "twenty seven", "40": "forty", "4": "four", "1": "one"}


def norm(t):
    t = t.lower().replace("%", " percent")
    for k, v in NUM.items():
        t = t.replace(k, v)
    return re.sub(r"[^a-z' ]", " ", t).replace("'", "").split()


def wer(ref, hyp):
    r, h = norm(ref), norm(hyp)
    d = [[0] * (len(h) + 1) for _ in range(len(r) + 1)]
    for i in range(len(r) + 1):
        d[i][0] = i
    for j in range(len(h) + 1):
        d[0][j] = j
    for i in range(1, len(r) + 1):
        for j in range(1, len(h) + 1):
            d[i][j] = min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (r[i - 1] != h[j - 1]))
    return d[-1][-1] / max(1, len(r))


def transcribe(path):
    global _asr
    if _asr is None:
        _asr = WhisperModel("medium.en", device="cpu", compute_type="int8")
    x, sr = sf.read(path, dtype="float32", always_2d=True)
    x = x.mean(axis=1)
    if sr != 16000:
        g = np.gcd(sr, 16000)
        x = resample_poly(x, 16000 // g, sr // g).astype(np.float32)
    segs, _ = _asr.transcribe(x, beam_size=5, language="en")
    return " ".join(s.text.strip() for s in segs)


def score(path, ref):
    hyp = transcribe(path)
    x, sr = sf.read(path)
    dur = len(x) / sr
    return {"file": path.split("/")[-1], "utmos": round(utmos(path), 3), "wer": round(wer(ref, hyp), 3), "seconds": round(dur, 2), "wpm": round(len(norm(ref)) / dur * 60), "heard": hyp}


if __name__ == "__main__":
    if sys.argv[1] == "--json":
        pairs = json.load(open(sys.argv[2]))
        for p, ref in pairs:
            print(json.dumps(score(p, ref)), flush=True)
    else:
        for p in sys.argv[2:]:
            print(json.dumps(score(p, sys.argv[1])), flush=True)
