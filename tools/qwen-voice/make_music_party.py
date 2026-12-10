"""Synthesizes party.wav (128 BPM club/premiere groove with crowd cheer) into public/audio/comedy/.
usage: make_music_party.py [length_s=6.0]"""
import sys, numpy as np, soundfile as sf
from scipy.signal import butter, lfilter
SR = 48000
L = float(sys.argv[1]) if len(sys.argv) > 1 else 6.0
t = np.arange(int(L * SR)) / SR
rng = np.random.default_rng(5)
def lp(x, f, o=3): b, a = butter(o, f / (SR / 2), 'low'); return lfilter(b, a, x)
def hp(x, f, o=2): b, a = butter(o, f / (SR / 2), 'high'); return lfilter(b, a, x)
def bp(x, lo, hi): b, a = butter(2, [lo / (SR / 2), hi / (SR / 2)], 'band'); return lfilter(b, a, x)
bpm = 128; beat = 60 / bpm
out = np.zeros_like(t)
def add(sig, at, gain=1.0):
    i = int(at * SR)
    if i >= len(out): return
    n = min(len(sig), len(out) - i); out[i:i + n] += sig[:n] * gain
# kick every beat
tk = np.arange(int(0.35 * SR)) / SR
kick = np.sin(2 * np.pi * (45 + 110 * np.exp(-tk * 30)) * tk) * np.exp(-tk * 9)
# clap on 2 and 4, hat on off-beats
tc = np.arange(int(0.18 * SR)) / SR
clap = hp(rng.standard_normal(len(tc)), 1200) * np.exp(-tc * 28)
hat = hp(rng.standard_normal(int(0.07 * SR)), 7000) * np.exp(-np.arange(int(0.07 * SR)) / SR * 70)
bars = int(L / beat) + 1
for b in range(bars):
    add(kick, b * beat, 1.0)
    if b % 2 == 1: add(clap, b * beat, 0.55)
    add(hat, b * beat + beat / 2, 0.35)
    add(hat, b * beat + beat / 4 * 3, 0.15)
# offbeat bass (A1 F1 G1 E1 per bar) pumping with the kick
roots = [55.0, 43.65, 49.0, 41.2]
bass = np.zeros_like(t)
for b in range(bars):
    f = roots[(b // 4) % 4]
    s0 = b * beat + beat / 2; n = int(beat / 2 * SR); tt = np.arange(n) / SR
    note = lp(2 * ((f * tt) % 1) - 1, 380) * np.exp(-tt * 5)
    i = int(s0 * SR)
    if i < len(bass): m = min(n, len(bass) - i); bass[i:i + m] += note[:m]
out += bass * 0.55
# catchy arp lead (A minor pentatonic), 16th notes
scale = [220, 261.6, 329.6, 392, 440, 392, 329.6, 261.6]
step = beat / 4
for k in range(int(L / step)):
    f = scale[(k * 3 + (k // 8)) % 8] * (2 if (k // 16) % 2 else 1)
    n = int(step * 0.9 * SR); tt = np.arange(n) / SR
    note = lp(2 * ((f * tt) % 1) - 1, 2600) * np.exp(-tt * 14)
    add(note, k * step, 0.16)
# chord stabs on the off-beats
for b in range(bars):
    n = int(0.22 * SR); tt = np.arange(n) / SR
    chord = sum(lp(2 * ((f * tt) % 1) - 1, 1800) for f in (220, 261.6, 329.6)) * np.exp(-tt * 12)
    add(chord, b * beat + beat / 2, 0.11)
# crowd cheer swell under everything
cheer = bp(rng.standard_normal(len(t)), 500, 3200) * (0.05 + 0.04 * np.sin(2 * np.pi * 0.7 * t)) * np.clip(t / 0.5, 0, 1)
out += cheer
out *= np.clip((L - t) / 0.35, 0, 1)
out /= np.abs(out).max() * 1.05
sf.write('public/audio/comedy/party.wav', out.astype(np.float32), SR)
print('ok', L)
