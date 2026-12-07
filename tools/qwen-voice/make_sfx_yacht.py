"""Synthesise the extra comedy sounds for Money Mistakes #10 (horn, chopper, splash, siren) into public/audio/comedy/.
Pure numpy (no samples), 48 kHz mono. Run: tools/qwen-voice/.venv/Scripts/python.exe tools/qwen-voice/make_sfx_yacht.py
"""
import numpy as np
import soundfile as sf

SR = 48000
OUT = 'public/audio/comedy'
rng = np.random.default_rng(7)


def env(n, a=0.01, r=0.15):
    e = np.ones(n)
    na, nr = int(a * SR), int(r * SR)
    e[:na] = np.linspace(0, 1, na)
    e[-nr:] *= np.linspace(1, 0, nr)
    return e


def norm(x, peak=0.9):
    return x / (np.abs(x).max() + 1e-9) * peak


def lowpass(x, k):
    return np.convolve(x, np.ones(k) / k, mode='same')


# ship horn: two detuned low saw-ish tones, ~1.1 s
t = np.arange(int(1.1 * SR)) / SR
h = sum(np.sin(2 * np.pi * f * t * m) / m for f in (110, 138.6) for m in (1, 2, 3, 4))
h = lowpass(h, 6) * env(len(t), 0.05, 0.35)
sf.write(f'{OUT}/horn.wav', norm(h), SR)

# helicopter chop: noise bursts at ~11 Hz, ~1.4 s, fading in
t = np.arange(int(1.4 * SR)) / SR
n = lowpass(rng.standard_normal(len(t)), 40)
chop = (0.5 + 0.5 * np.sin(2 * np.pi * 11 * t)) ** 6
c = n * chop * np.linspace(0.4, 1, len(t)) * env(len(t), 0.02, 0.4)
sf.write(f'{OUT}/chopper.wav', norm(c), SR)

# splash: bright noise burst with a fast decay + a low thump
t = np.arange(int(0.9 * SR)) / SR
n = rng.standard_normal(len(t))
bright = n - lowpass(n, 8)
s = bright * np.exp(-t * 6) + 0.6 * np.sin(2 * np.pi * 70 * t) * np.exp(-t * 14)
s += 0.3 * lowpass(rng.standard_normal(len(t)), 3) * np.exp(-((t - 0.25) ** 2) / 0.01)
sf.write(f'{OUT}/splash.wav', norm(s * env(len(t), 0.003, 0.2)), SR)

# siren: two-tone wee-woo, ~1.6 s
t = np.arange(int(1.6 * SR)) / SR
f = np.where((t * 2.5) % 1 < 0.5, 960, 770)
ph = 2 * np.pi * np.cumsum(f) / SR
si = np.sin(ph) + 0.3 * np.sin(2 * ph)
sf.write(f'{OUT}/siren.wav', norm(si * env(len(t), 0.02, 0.3), 0.7), SR)
print('ok')
