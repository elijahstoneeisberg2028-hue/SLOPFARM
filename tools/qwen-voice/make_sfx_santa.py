"""Synthesise the extra comedy sound for Money Mistakes #11 (cricket chirps) into public/audio/comedy/.
Pure numpy (no samples), 48 kHz mono. Run: tools/qwen-voice/.venv/Scripts/python.exe tools/qwen-voice/make_sfx_santa.py
"""
import numpy as np
import soundfile as sf

SR = 48000
out = np.zeros(int(1.6 * SR))
# a cricket chirp = a burst of 3-4 short 4.4 kHz pulses; two chirps with a gap (awkward silence)
for c0 in (0.0, 0.75):
    for k in range(4):
        t0 = c0 + k * 0.032
        n = int(0.022 * SR)
        t = np.arange(n) / SR
        pulse = np.sin(2 * np.pi * 4400 * t) * np.sin(np.pi * t / t[-1]) ** 2
        i = int(t0 * SR)
        out[i:i + n] += pulse * (0.9 if k < 3 else 0.6)
out = out / np.abs(out).max() * 0.7
sf.write('public/audio/comedy/cricket.wav', out.astype(np.float32), SR)
print('cricket.wav', len(out) / SR, 's')
