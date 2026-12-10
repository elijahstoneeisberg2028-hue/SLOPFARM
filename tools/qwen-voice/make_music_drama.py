"""Synthesizes drama.wav (dark villain cue, 8.4 s) and violin.wav (sad sting) into public/audio/comedy/."""
import numpy as np, soundfile as sf
from scipy.signal import butter, lfilter
SR = 48000
def lp(x, f, o=4): b, a = butter(o, f / (SR / 2), 'low'); return lfilter(b, a, x)
def bp(x, lo, hi): b, a = butter(2, [lo / (SR / 2), hi / (SR / 2)], 'band'); return lfilter(b, a, x)
def saw(f, t, ph=0): return 2 * ((f * t + ph) % 1) - 1
D = 8.4; t = np.arange(int(D * SR)) / SR
rng = np.random.default_rng(7)
# sub drone (A1 + E2) swelling
drone = (np.sin(2 * np.pi * 55 * t) + 0.6 * np.sin(2 * np.pi * 82.4 * t) + 0.3 * lp(saw(55, t), 300)) * (0.5 + 0.5 * np.minimum(1, t / 3))
# choir-like pad: detuned saws on A minor, vowel formants, vibrato
pad = np.zeros_like(t)
for f in (220, 261.6, 329.6, 440):
    for d in (-0.6, 0, 0.7):
        vib = 1 + 0.004 * np.sin(2 * np.pi * 5.2 * t + f)
        pad += saw(f * (1 + d / 100) * vib, t, rng.random())
pad = bp(pad, 350, 900) + 0.7 * bp(pad, 1200, 2600)
pad *= np.minimum(1, t / 2.5) * 0.35
# low heartbeat pulse every 0.6 s, speeding up
pulse = np.zeros_like(t); k = 0.0; n = 0
while k < D - 0.3:
    i = int(k * SR); L = int(0.28 * SR); tt = np.arange(L) / SR
    pulse[i:i + L] += np.sin(2 * np.pi * (70 - 35 * tt / 0.28) * tt) * np.exp(-tt * 14) * (0.9 if n % 2 == 0 else 0.55)
    k += max(0.34, 0.62 - 0.03 * n); n += 1
# opening impact: falling sweep + noise burst
L = int(1.6 * SR); tt = np.arange(L) / SR
hit = np.sin(2 * np.pi * (150 * np.exp(-tt * 3) + 32) * tt) * np.exp(-tt * 2.6) + 0.5 * lp(rng.standard_normal(L), 900) * np.exp(-tt * 7)
imp = np.zeros_like(t); imp[:L] = hit
# riser into the end
riser = bp(rng.standard_normal(len(t)), 600, 4000) * np.clip((t - 6.4) / 1.8, 0, 1) ** 2 * 0.25
mix = 0.9 * imp + 0.6 * drone * 0.5 + pad + 0.7 * pulse + riser
mix *= np.clip((D - t) / 0.5, 0, 1)
mix /= np.abs(mix).max() * 1.05
sf.write('public/audio/comedy/drama.wav', mix.astype(np.float32), SR)
# sad violin sting: slow downward slide with vibrato
D2 = 1.5; t2 = np.arange(int(D2 * SR)) / SR
f = 880 * np.exp(-0.22 * t2 / D2 * 3) ; ph = np.cumsum(f * (1 + 0.012 * np.sin(2 * np.pi * 5.8 * t2)) / SR)
v = lp(2 * (ph % 1) - 1, 3800) * np.minimum(1, t2 / 0.12) * np.exp(-t2 * 1.6)
v = v / np.abs(v).max() * 0.8
sf.write('public/audio/comedy/violin.wav', v.astype(np.float32), SR)
print('ok')
