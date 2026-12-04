"""Synthesise comedy sound effects and a bouncy music loop (no samples, all generated).
Usage: python make_comedy_sounds.py public/audio/comedy"""
import sys, os
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt

SR = 48000
out = sys.argv[1]
os.makedirs(out, exist_ok=True)
rng = np.random.default_rng(7)


def t(sec):
    return np.arange(int(sec * SR)) / SR


def env(n, a=0.005, d=0.2):
    x = np.arange(n) / SR
    return np.minimum(1, x / max(a, 1e-4)) * np.exp(-x / d)


def lp(x, f, o=2):
    return sosfilt(butter(o, f, "low", fs=SR, output="sos"), x)


def hp(x, f, o=2):
    return sosfilt(butter(o, f, "high", fs=SR, output="sos"), x)


def bp(x, lo, hi, o=2):
    return sosfilt(butter(o, [lo, hi], "band", fs=SR, output="sos"), x)


def norm(x, peak=0.9):
    return (x / (np.abs(x).max() + 1e-9) * peak).astype(np.float32)


def write(name, x):
    sf.write(f"{out}/{name}.wav", norm(x), SR)


def saw(f, n):
    ph = np.cumsum(np.full(n, f) if np.isscalar(f) else f) / SR
    return 2 * (ph % 1) - 1


def sine(f, n):
    ph = np.cumsum(np.full(n, f) if np.isscalar(f) else f) / SR
    return np.sin(2 * np.pi * ph)


# cha-ching: drawer rattle + two bright bell strikes
n = int(0.9 * SR)
x = np.zeros(n)
r = bp(rng.standard_normal(int(0.12 * SR)), 1500, 6000) * env(int(0.12 * SR), 0.001, 0.04)
x[: len(r)] += r * 0.6
for at, f in ((0.1, 2093), (0.22, 2637)):
    k = int(at * SR)
    m = n - k
    b = (sine(f, m) + 0.5 * sine(f * 2.76, m) + 0.25 * sine(f * 5.4, m)) * env(m, 0.001, 0.35)
    x[k:] += b
write("chaching", x)

# boing: springy falling pitch with wobble
n = int(0.6 * SR)
tt = t(0.6)
f = 180 + 420 * np.exp(-tt * 7) + 25 * np.sin(2 * np.pi * 18 * tt) * np.exp(-tt * 3)
write("boing", sine(f, n) * env(n, 0.003, 0.25))

# pop: short blip up
n = int(0.12 * SR)
tt = t(0.12)
write("pop", sine(500 + 2200 * tt / 0.12, n) * env(n, 0.001, 0.03) + 0.3 * hp(rng.standard_normal(n), 3000) * env(n, 0.0005, 0.01))

# sad trombone: wah wah wah waaaah
notes = [(0.0, 0.42, 311), (0.45, 0.42, 294), (0.9, 0.42, 277), (1.35, 1.3, 262)]
n = int(2.8 * SR)
x = np.zeros(n)
for at, dur, f0 in notes:
    m = int(dur * SR)
    tt = t(dur)
    vib = 1 + (0.03 * np.sin(2 * np.pi * 6 * tt) * np.clip((tt - 0.3) / 0.3, 0, 1) if dur > 1 else 0)
    bend = 1 - 0.03 * (tt / dur)
    tone = saw(f0 * vib * bend, m)
    tone = lp(tone, 1400) * np.minimum(1, tt / 0.06) * np.minimum(1, (dur - tt) / 0.12)
    wah = 0.6 + 0.4 * np.sin(np.pi * np.clip(tt / 0.35, 0, 1))
    k = int(at * SR)
    x[k : k + m] += tone * wah
write("sadtrombone", x)

# record scratch
n = int(0.45 * SR)
tt = t(0.45)
noise = rng.standard_normal(n)
sweep = 0.5 + 0.5 * np.sin(2 * np.pi * (3 + 9 * tt) * tt)
x = bp(noise, 400, 3000) * sweep * env(n, 0.002, 0.25)
write("scratch", x)

# zoom past: engine buzz with doppler + air
n = int(1.4 * SR)
tt = t(1.4)
c = 0.7
dop = 1 + 0.25 * np.tanh((c - tt) * 6)
amp = np.exp(-((tt - c) ** 2) / 0.08)
x = lp(saw(95 * dop, n) + 0.5 * saw(190 * dop, n), 1800) * amp + 0.4 * bp(rng.standard_normal(n), 600, 4000) * amp
write("zoom", x)

# crash: boom + glass-ish clatter
n = int(1.6 * SR)
tt = t(1.6)
boom = sine(55 * np.exp(-tt * 1.5) + 30, n) * env(n, 0.002, 0.5)
clat = hp(rng.standard_normal(n), 2500) * env(n, 0.001, 0.18)
write("crash", boom + 0.5 * clat + 0.4 * lp(rng.standard_normal(n), 400) * env(n, 0.001, 0.3))

# ding (idea) and whoosh
n = int(0.8 * SR)
write("ding", (sine(1568, n) + 0.4 * sine(3136, n)) * env(n, 0.001, 0.3))
n = int(0.4 * SR)
tt = t(0.4)
write("swish", bp(rng.standard_normal(n), 800, 5000) * np.sin(np.pi * tt / 0.4) ** 2)

# ── music: bouncy 132 bpm loop, I–V–vi–IV in C, plucky bass + marimba + light drums ──
BPM = 132
beat = 60 / BPM
bars = 8
L = int(bars * 4 * beat * SR)
mus = np.zeros(L)
chords = [(48, [60, 64, 67]), (43, [59, 62, 67]), (45, [57, 60, 64]), (41, [57, 60, 65])] * 2
hz = lambda m: 440 * 2 ** ((m - 69) / 12)


def place(sig, at):
    k = int(at * SR)
    e = min(L, k + len(sig))
    mus[k:e] += sig[: e - k]


for b, (root, tri) in enumerate(chords):
    t0 = b * 4 * beat
    for q in range(8):  # bass on eighths: root / octave bounce
        m = int(0.22 * SR)
        f = hp_ = hz(root + (12 if q % 2 else 0))
        place(lp(saw(f, m), 900) * env(m, 0.002, 0.09) * 0.55, t0 + q * beat / 2)
    for q in range(8):  # marimba arpeggio
        m = int(0.3 * SR)
        f = hz(tri[[0, 1, 2, 1, 0, 2, 1, 2][q]] + 12)
        place((sine(f, m) + 0.3 * sine(f * 4, m)) * env(m, 0.001, 0.12) * 0.35, t0 + q * beat / 2)
    for q in range(4):  # kick on beats, snap on 2 and 4, hats on offbeats
        m = int(0.25 * SR)
        tt = t(0.25)
        place(sine(50 + 90 * np.exp(-tt * 30), m) * env(m, 0.001, 0.12) * 0.8, t0 + q * beat)
        if q % 2:
            s = int(0.15 * SR)
            place(bp(rng.standard_normal(s), 1200, 6000) * env(s, 0.001, 0.05) * 0.35, t0 + q * beat)
        h = int(0.05 * SR)
        place(hp(rng.standard_normal(h), 7000) * env(h, 0.0005, 0.015) * 0.18, t0 + q * beat + beat / 2)
write("bouncy", mus)
print("ok", round(L / SR, 2), "s loop")
