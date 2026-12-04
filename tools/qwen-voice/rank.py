"""Rank voice auditions: naturalness (UTMOS), accuracy (WER), pace (wpm) and liveliness
(pitch range in semitones, 10th–90th percentile of the voiced pitch track).
Usage: python rank.py "<text>" a.wav b.wav ...
"""
import sys, json
import numpy as np, librosa

sys.path.insert(0, str(__import__("pathlib").Path(__file__).resolve().parent))
from evaluate import score  # noqa: E402

text = sys.argv[1]
rows = []
for p in sys.argv[2:]:
    s = score(p, text)
    y, sr = librosa.load(p, sr=16000)
    f0, voiced, _ = librosa.pyin(y, fmin=60, fmax=400, sr=sr, frame_length=1024)
    f0 = f0[voiced & ~np.isnan(f0)]
    semis = 12 * np.log2(np.percentile(f0, 90) / np.percentile(f0, 10)) if len(f0) > 10 else 0
    s["range_st"] = round(float(semis), 1)
    s["median_hz"] = round(float(np.median(f0)), 0) if len(f0) else 0
    rows.append(s)
    print(json.dumps({k: s[k] for k in ("file", "utmos", "wer", "seconds", "wpm", "range_st", "median_hz")}), flush=True)
