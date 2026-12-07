"""Synthesise a door knock (three knuckle raps on wood) -> public/audio/comedy/knock.wav. No samples used."""
import numpy as np, soundfile as sf
from pathlib import Path

SR = 48000
rng = np.random.default_rng(7)


def rap(dur=0.09):
    t = np.arange(int(dur * SR)) / SR
    env = np.exp(-t * 55)
    body = np.sin(2 * np.pi * 140 * t) * 0.9 + np.sin(2 * np.pi * 310 * t) * 0.45 + np.sin(2 * np.pi * 620 * t) * 0.15
    click = rng.standard_normal(len(t)) * np.exp(-t * 600) * 0.5
    return (body * env + click).astype(np.float32)


out = np.zeros(int(0.55 * SR), dtype=np.float32)
for k, at in enumerate([0.0, 0.17, 0.34]):
    r = rap() * (1.0 if k < 2 else 1.1)
    a = int(at * SR)
    out[a : a + len(r)] += r
out = out / np.abs(out).max() * 0.9
dst = Path(__file__).resolve().parents[2] / "public/audio/comedy/knock.wav"
sf.write(dst, out, SR)
print(dst)
