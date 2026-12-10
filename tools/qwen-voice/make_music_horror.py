"""Synthesizes horror.wav (low creeping dread -> dead-quiet dropout -> stab) into public/audio/comedy/.
usage: make_music_horror.py [length_s=8.0] [stab_s=7.4]"""
import sys, numpy as np, soundfile as sf
from scipy.signal import butter, lfilter
SR = 48000
L = float(sys.argv[1]) if len(sys.argv) > 1 else 8.0
S = float(sys.argv[2]) if len(sys.argv) > 2 else 7.4
t = np.arange(int(L * SR)) / SR
rng = np.random.default_rng(13)
def lp(x, f, o=3): b, a = butter(o, f / (SR / 2), 'low'); return lfilter(b, a, x)
def bp(x, lo, hi): b, a = butter(2, [lo / (SR / 2), hi / (SR / 2)], 'band'); return lfilter(b, a, x)
saw = lambda f, ph=0: 2 * ((f * t + ph) % 1) - 1
prog = np.clip(t / S, 0, 1)                    # 0 -> 1 up to the stab
drop = (S - 0.5); gate = np.where((t > drop) & (t < S), 0.0, 1.0)  # dead-quiet beat before the stab
gate = lp(gate, 90, 2)
# sub drone with slow beating (36.7 + 38.2 Hz), swelling
drone = (np.sin(2 * np.pi * 36.7 * t) + np.sin(2 * np.pi * 38.4 * t)) * (0.35 + 0.5 * prog)
# creeping dissonant cluster (minor 2nds), tremolo speeding up
trem = 0.5 + 0.5 * np.sin(2 * np.pi * (3 + 9 * prog) * t)
cluster = sum(lp(saw(f * (1 + d)), 900) for f in (110, 116.5, 164.8, 174.6) for d in (-0.004, 0.004))
cluster = cluster * 0.05 * (0.2 + 0.8 * prog) * (0.6 + 0.4 * trem)
# thin high strings sliding upward (shepard-ish, quiet to loud)
ph = np.cumsum((500 + 1500 * prog ** 2) / SR); screech = lp(np.sin(2 * np.pi * ph) + 0.4 * np.sin(4 * np.pi * ph * 1.01), 4000) * (prog ** 3) * 0.13
# heartbeat that accelerates (every 0.95 s -> 0.34 s)
beat = np.zeros_like(t); k = 0.3; n = 0
while k < S - 0.55:
    i = int(k * SR); m = int(0.3 * SR); tt = np.arange(m) / SR
    th = np.sin(2 * np.pi * (80 - 40 * tt / 0.3) * tt) * np.exp(-tt * 13)
    beat[i:i + m] += th * (0.9 if n % 2 == 0 else 0.6) * (0.5 + 0.7 * prog[i]); k += 0.95 - 0.6 * (k / S); n += 1
# low airy breath
air = bp(rng.standard_normal(len(t)), 120, 700) * 0.06 * (0.3 + prog)
bed = (drone * 0.55 + cluster + screech + beat * 0.7 + air) * gate
# the stab at S: noise slam + dissonant orchestra hit + sub boom
st = np.zeros_like(t); i = int(S * SR); m = len(t) - i; tt = np.arange(m) / SR
hit = bp(rng.standard_normal(m), 200, 6000) * np.exp(-tt * 5)
hit += sum(lp(2 * ((f * tt) % 1) - 1, 2500) for f in (233, 246.9, 349.2, 370, 554)) * 0.18 * np.exp(-tt * 3.2)
hit += np.sin(2 * np.pi * (60 * np.exp(-tt * 3) + 28) * tt) * 1.2 * np.exp(-tt * 2.2)
st[i:] = hit[:m]
mix = bed + st * 0.9
mix *= np.clip(t / 0.4, 0, 1)
mix /= np.abs(mix).max() * 1.05
sf.write('public/audio/comedy/' + (sys.argv[3] if len(sys.argv) > 3 else 'horror') + '.wav', mix.astype(np.float32), SR)
print('ok', L, S)
