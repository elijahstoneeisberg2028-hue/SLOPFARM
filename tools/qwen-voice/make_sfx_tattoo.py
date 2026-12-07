"""Synthesize public/audio/comedy/buzz.wav: a tattoo-machine buzz (1.4 s, 48 kHz mono): a 115 Hz buzzy tone with a
fast mechanical flutter, soft attack and release."""
import numpy as np, soundfile as sf, pathlib
SR = 48000
t = np.arange(int(1.4 * SR)) / SR
saw = 2 * ((t * 115) % 1) - 1
tone = 0.55 * np.sign(saw) * np.abs(saw) ** 0.6 + 0.3 * np.sin(2 * np.pi * 230 * t)
flutter = 0.75 + 0.25 * np.sin(2 * np.pi * 38 * t)
env = np.clip(t / 0.04, 0, 1) * np.clip((t[-1] - t) / 0.12, 0, 1)
x = (tone * flutter * env * 0.35).astype(np.float32)
out = pathlib.Path(__file__).resolve().parents[2] / "public/audio/comedy/buzz.wav"
sf.write(out, x, SR, subtype="PCM_16")
print(out, round(len(x) / SR, 2), "s")
