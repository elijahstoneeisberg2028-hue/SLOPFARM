"""Hear each take the way build_comedy does (trim, squeeze pauses, speed up, trim), then ASR, to pick takes whose words survive the tempo.
Usage: python hear_fast.py tempo scratchdir take.wav... ("Chewbert" often blurs into "Schubert" at 1.2x; record more takes or respell "Chew-bert")"""
import sys, json, subprocess
import numpy as np, soundfile as sf
from scipy.signal import resample_poly
from faster_whisper import WhisperModel
SR = 48000
tempo, out, files = float(sys.argv[1]), sys.argv[2], sys.argv[3:]
def load(p):
    x, sr = sf.read(p, dtype="float32", always_2d=True); x = x.mean(axis=1)
    if sr != SR:
        g = np.gcd(sr, SR); x = resample_poly(x, SR // g, sr // g).astype(np.float32)
    return x
def ff(x, af):
    sf.write(f"{out}/_i.wav", x, SR)
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", f"{out}/_i.wav", "-af", af, "-ar", str(SR), f"{out}/_o.wav"], check=True)
    return load(f"{out}/_o.wav")
PAD = float(__import__("os").environ.get("TRIM_PAD", "0.02"))
def trim(x, thr_db=-42, pad=None):
    pad = PAD if pad is None else pad
    e = np.convolve(np.abs(x), np.ones(480) / 480, mode="same"); on = np.where(e > 10 ** (thr_db / 20))[0]
    return x if len(on) == 0 else x[max(0, on[0] - int(pad * SR)): min(len(x), on[-1] + int(pad * SR))]
asr = WhisperModel("medium.en", device="cpu", compute_type="int8")
for f in files:
    x = trim(ff(trim(load(f)), f"silenceremove=stop_periods=-1:stop_duration=0.08:stop_threshold=-40dB,atempo={tempo}"))
    y = resample_poly(x, 1, 3).astype(np.float32)
    segs, _ = asr.transcribe(y, beam_size=5, language="en", word_timestamps=True)
    print(json.dumps({"file": f.split("/")[-2] + "/" + f.split("/")[-1], "sec": round(len(x) / SR, 2), "heard": " ".join(w.word.strip() for s in segs for w in s.words)}), flush=True)
