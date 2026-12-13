"""Two new generated comedy sounds for Money Mistakes #55 (no samples, all synthesised):
  goatyell.wav  a loud cartoon goat "MEEEH!" (sawtooth voice, goat-bleat flutter, "eh" vowel formants, breath)
  snore.wav     one cartoon snore: a rattly inhale, then a soft whistling exhale
Usage: python tools/sfx/make_sleep_sounds.py public/audio/comedy"""
import sys, os
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt

SR = 48000
out = sys.argv[1]
os.makedirs(out, exist_ok=True)
rng = np.random.default_rng(55)


def bp(x, lo, hi, o=2):
    return sosfilt(butter(o, [lo, hi], 'band', fs=SR, output='sos'), x)


def lp(x, f, o=2):
    return sosfilt(butter(o, f, 'low', fs=SR, output='sos'), x)


def saw(freq):
    ph = np.cumsum(freq) / SR
    return 2 * (ph % 1) - 1


def norm(x, peak=0.9):
    return (x / (np.abs(x).max() + 1e-9) * peak).astype(np.float32)


def fade(n, a, r):
    e = np.ones(n)
    a, r = int(a * SR), int(r * SR)
    e[:a] = np.linspace(0, 1, a) ** 0.7
    e[n - r:] *= np.linspace(1, 0, r) ** 1.6
    return e


# goat yell: pitch jumps up, wobbles at ~22 Hz (the goat flutter), slides down at the end
n = int(0.8 * SR)
tt = np.arange(n) / SR
f0 = 430 + 70 * np.exp(-tt / 0.06) - 90 * np.clip((tt - 0.45) / 0.35, 0, 1) ** 1.5
f0 *= 1 + 0.035 * np.sin(2 * np.pi * 22 * tt)
src = saw(f0) * (0.75 + 0.25 * np.sin(2 * np.pi * 22 * tt + 1.0))
voice = 1.0 * bp(src, 520, 760) + 0.8 * bp(src, 1650, 2050) + 0.45 * bp(src, 2500, 2900) + 0.15 * src
breath = bp(rng.standard_normal(n), 1800, 6000) * 0.08
yell = (voice + breath) * fade(n, 0.025, 0.22)
sf.write(f'{out}/goatyell.wav', norm(yell), SR)

# snore: inhale rattle (low saw with irregular 28 Hz flutter + filtered noise), short gap, whistly exhale
ni, ne = int(0.85 * SR), int(0.55 * SR)
ti = np.arange(ni) / SR
f1 = 85 + 15 * np.sin(2 * np.pi * 0.8 * ti)
rattle = (0.6 + 0.4 * np.sign(np.sin(2 * np.pi * (28 + 4 * np.sin(2 * np.pi * 3 * ti)) * ti)))
inhale = (lp(saw(f1), 700) * 0.9 + lp(rng.standard_normal(ni), 900) * 0.35) * rattle * fade(ni, 0.25, 0.15)
te = np.arange(ne) / SR
whistle = np.sin(2 * np.pi * np.cumsum(1400 - 500 * te / te[-1]) / SR) * 0.12 + bp(rng.standard_normal(ne), 900, 3000) * 0.25
exhale = whistle * fade(ne, 0.05, 0.3)
snore = np.concatenate([inhale, np.zeros(int(0.08 * SR)), exhale])
sf.write(f'{out}/snore.wav', norm(snore, 0.8), SR)
print('wrote goatyell.wav and snore.wav to', out)
