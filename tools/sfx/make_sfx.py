"""Synthesize the city-upgrade sound effects (no downloads, numpy only).
Writes 48 kHz mono 16-bit wavs into public/audio/comedy/ so build_comedy.py finds them by name.
Usage: python tools/sfx/make_sfx.py            (skips files that already exist; --force to rebuild)
"""
import sys, wave, pathlib
import numpy as np

SR = 48000
OUT = pathlib.Path(__file__).resolve().parents[2] / "public" / "audio" / "comedy"
rng = np.random.default_rng(7)


def t(sec):
    return np.arange(int(sec * SR)) / SR


def env(n, attack=0.002, decay=0.2):
    x = np.arange(n) / SR
    a = np.clip(x / max(attack, 1e-4), 0, 1)
    return a * np.exp(-x / decay)


def noise(sec):
    return rng.standard_normal(int(sec * SR))


def lowpass(x, cut):
    # one-pole low-pass, simple and stable
    a = np.exp(-2 * np.pi * cut / SR)
    y = np.empty_like(x)
    acc = 0.0
    for i, v in enumerate(x):
        acc = (1 - a) * v + a * acc
        y[i] = acc
    return y


def highpass(x, cut):
    return x - lowpass(x, cut)


def bandish(x, lo, hi):
    return lowpass(highpass(x, lo), hi)


def ring(freqs, sec, decay, amps=None):
    x = t(sec)
    amps = amps or [1] * len(freqs)
    return sum(a * np.sin(2 * np.pi * f * x) * np.exp(-x / (decay * (1 + 0.3 * i))) for i, (f, a) in enumerate(zip(freqs, amps)))


def place(dst, src, at, vol=1.0):
    a = int(at * SR)
    b = min(len(dst), a + len(src))
    dst[a:b] += src[: b - a] * vol
    return dst


def norm(x, peak=0.9):
    m = np.abs(x).max() or 1
    return x / m * peak


def fade(x, inn=0.01, out=0.05):
    n = len(x)
    i, o = int(inn * SR), int(out * SR)
    x = x.copy()
    if i:
        x[:i] *= np.linspace(0, 1, i)
    if o:
        x[-o:] *= np.linspace(1, 0, o)
    return x


def loopable(x, xf=0.5):
    """crossfade the tail into the head so the bed loops without a click"""
    k = int(xf * SR)
    head, tail = x[:k], x[-k:]
    w = np.linspace(0, 1, k)
    body = x[k:-k].copy()
    return np.concatenate([tail * (1 - w) + head * w, body])


def glass():
    out = np.zeros(int(1.4 * SR))
    place(out, highpass(noise(0.08), 2500) * env(int(0.08 * SR), 0.001, 0.03), 0, 1.0)
    for i in range(26):
        f = rng.uniform(2500, 7500)
        place(out, ring([f, f * 2.7], 0.5, rng.uniform(0.04, 0.15)), rng.uniform(0.0, 0.9) ** 1.6, rng.uniform(0.1, 0.35))
    return out


def carcrash():
    out = np.zeros(int(2.0 * SR))
    place(out, lowpass(noise(0.6), 600) * env(int(0.6 * SR), 0.002, 0.18), 0, 1.0)
    place(out, ring([55, 82], 0.8, 0.25), 0, 0.8)
    for i in range(18):
        f = rng.uniform(400, 2400)
        place(out, ring([f, f * 1.47, f * 2.3], 0.6, rng.uniform(0.05, 0.2)), rng.uniform(0.0, 0.6), rng.uniform(0.1, 0.3))
    place(out, glass()[: int(1.2 * SR)], 0.05, 0.5)
    return out


def coinhit():
    return ring([3150, 4720, 6900, 8800], 0.5, 0.09, [1, 0.6, 0.4, 0.2]) * env(int(0.5 * SR), 0.0005, 0.5)


def coinpour():
    out = np.zeros(int(2.2 * SR))
    c = coinhit()
    for i in range(140):
        at = rng.uniform(0, 1.9) ** 0.9
        place(out, c * rng.uniform(0.6, 1.4) ** 0, at, rng.uniform(0.05, 0.25))
    return out


def metalhit():
    out = ring([420, 1130, 1870, 2730], 1.2, 0.35, [1, 0.7, 0.5, 0.3])
    return place(out, highpass(noise(0.03), 2000) * env(int(0.03 * SR), 0.0005, 0.01), 0)


def woodhit():
    x = ring([190, 520, 980], 0.35, 0.05, [1, 0.6, 0.3])
    return place(x, lowpass(noise(0.35), 1500) * env(int(0.35 * SR), 0.0005, 0.02), 0, 0.6)


def dominoes():
    out = np.zeros(int(2.0 * SR))
    w = woodhit()[: int(0.15 * SR)] * 0.4
    at = 0.0
    gap = 0.14
    while at < 1.8:
        place(out, w, at, rng.uniform(0.6, 1.0))
        at += gap
        gap = max(0.05, gap * 0.95)
    return out


def cartoonfall():
    x = t(1.1)
    f = 1400 * np.exp(-x * 2.2) + 180
    ph = 2 * np.pi * np.cumsum(f) / SR
    slide = np.sin(ph) * np.clip(1 - x / 1.0, 0, 1) * 0.6
    out = np.zeros(int(1.5 * SR))
    place(out, slide, 0)
    thud = lowpass(noise(0.3), 300) * env(int(0.3 * SR), 0.001, 0.08) + ring([70], 0.3, 0.1)
    place(out, thud, 1.0, 1.2)
    return out


def honk():
    x = t(0.55)
    sq = np.sign(np.sin(2 * np.pi * 415 * x)) * 0.5 + np.sign(np.sin(2 * np.pi * 523 * x)) * 0.5
    return lowpass(sq, 2400) * np.clip(x / 0.01, 0, 1) * np.clip((0.55 - x) / 0.03, 0, 1)


def bark():
    out = np.zeros(int(0.9 * SR))
    for k, at in enumerate([0.0, 0.32]):
        x = t(0.18)
        f = 520 + 200 * np.sin(np.pi * x / 0.18)
        ph = 2 * np.pi * np.cumsum(f) / SR
        voice = (np.sin(ph) + 0.5 * np.sin(2 * ph) + 0.3 * np.sin(3 * ph)) * env(len(x), 0.004, 0.07)
        voice += bandish(noise(0.18), 300, 2500) * env(len(x), 0.002, 0.04) * 0.8
        place(out, voice, at, 1.0 - 0.15 * k)
    return out


def pigeons():
    out = np.zeros(int(1.8 * SR))
    for i in range(40):  # wing flaps burst
        flap = bandish(noise(0.05), 400, 3000) * env(int(0.05 * SR), 0.003, 0.015)
        place(out, flap, rng.uniform(0, 1.2) ** 1.3, rng.uniform(0.3, 0.8))
    for i in range(3):  # coos
        x = t(0.35)
        f = 330 + 40 * np.sin(2 * np.pi * 6 * x)
        coo = np.sin(2 * np.pi * np.cumsum(f) / SR) * env(len(x), 0.05, 0.2)
        place(out, lowpass(coo, 900), rng.uniform(0, 1.3), 0.25)
    return out


def rain(sec=12):
    bed = bandish(noise(sec), 800, 7000) * 0.25
    out = bed.copy()
    for i in range(int(sec * 60)):  # drops
        d = highpass(noise(0.01), 3000) * env(int(0.01 * SR), 0.0005, 0.003)
        place(out, d, rng.uniform(0, sec - 0.02), rng.uniform(0.05, 0.3))
    return loopable(out)


def wind(sec=12):
    n = noise(sec)
    gust = 0.5 + 0.5 * np.sin(2 * np.pi * t(sec) * 0.13) * np.sin(2 * np.pi * t(sec) * 0.07 + 1)
    return loopable(lowpass(n, 500) * (0.4 + 0.6 * gust))


def cityamb(sec=16):
    x = t(sec)
    hum = lowpass(noise(sec), 220) * 0.9  # traffic rumble
    out = hum + bandish(noise(sec), 300, 1800) * 0.08  # distant crowd hiss
    for i in range(10):  # cars passing (filtered noise swells)
        c = rng.uniform(0, sec - 3)
        d = rng.uniform(1.5, 3.0)
        sw = lowpass(noise(d), rng.uniform(300, 700)) * np.sin(np.pi * np.arange(int(d * SR)) / (d * SR)) ** 2
        place(out, sw, c, 0.8)
    for i in range(3):  # far honks
        place(out, lowpass(honk(), 800), rng.uniform(1, sec - 1), 0.05)
    for i in range(5):  # birds chirps
        ch = np.sin(2 * np.pi * np.cumsum(3000 + 1500 * np.sin(2 * np.pi * 25 * t(0.08))) / SR) * env(int(0.08 * SR), 0.005, 0.03)
        place(out, ch, rng.uniform(0, sec - 0.2), 0.04)
    return loopable(out)


# ---- engine upgrades (Dec 11): an impact for every hit, and a background bed for each kind of place ----
def impact():
    """a short punchy hit: low thump + a snap on top"""
    out = np.zeros(int(0.6 * SR))
    x = t(0.5)
    thump = np.sin(2 * np.pi * (90 * np.exp(-x * 9) + 45) * x) * np.exp(-x / 0.12)
    place(out, thump, 0, 1.0)
    place(out, highpass(noise(0.03), 1800) * env(int(0.03 * SR), 0.0005, 0.008), 0, 0.5)
    return out


def _voices(sec, n, lo, hi, vol):
    """many far-off voices: band-passed noise with slow syllable-rate swells"""
    out = np.zeros(int(sec * SR))
    for i in range(n):
        d = rng.uniform(0.8, 2.5)
        k = int(d * SR)
        syl = 0.5 + 0.5 * np.sin(2 * np.pi * rng.uniform(3, 6) * np.arange(k) / SR + rng.uniform(0, 6)) ** 2
        v = bandish(noise(d), lo, hi) * syl * np.sin(np.pi * np.arange(k) / k) ** 2
        place(out, v, rng.uniform(0, sec - d), vol * rng.uniform(0.5, 1))
    return out


def murmur(sec=10):
    """indoor chatter (bank, shop, office, museum): voices plus a soft room hum and a few clicks"""
    out = _voices(sec, 40, 250, 1400, 0.5) + lowpass(noise(sec), 120) * 0.3
    for i in range(6):
        place(out, highpass(noise(0.01), 2500) * env(int(0.01 * SR), 0.0005, 0.004), rng.uniform(0, sec - 0.1), 0.15)
    return loopable(out)


def crowdamb(sec=10):
    """a stadium full of people: a wide roar with swells"""
    roar = bandish(noise(sec), 200, 2500)
    swell = 0.6 + 0.4 * np.sin(2 * np.pi * t(sec) * 0.11) ** 2
    return loopable(roar * swell + _voices(sec, 30, 300, 1800, 0.6))


def waves(sec=12):
    """sea waves rolling in every few seconds"""
    out = lowpass(noise(sec), 400) * 0.25
    c = 0.0
    while c < sec - 3:
        d = rng.uniform(2.5, 4.0)
        k = int(d * SR)
        shape = np.sin(np.pi * np.arange(k) / k) ** 3
        place(out, bandish(noise(d), 300, 3000) * shape, c, rng.uniform(0.6, 1.0))
        c += rng.uniform(2.5, 4.0)
    return loopable(out)


def washer(sec=10):
    """laundromat: machines humming and sloshing"""
    x = t(sec)
    hum = np.sin(2 * np.pi * 58 * x) * 0.4 + np.sin(2 * np.pi * 116 * x) * 0.15
    slosh = lowpass(noise(sec), 300) * (0.5 + 0.5 * np.sin(2 * np.pi * 0.8 * x) ** 2)
    return loopable(hum + slosh * 0.8)


def roomtone(sec=10):
    """a quiet room: low air and a fridge-like hum"""
    x = t(sec)
    return loopable(lowpass(noise(sec), 180) * 0.6 + np.sin(2 * np.pi * 60 * x) * 0.05)


def birds(sec=12):
    """a suburb: soft air with bird chirps"""
    out = lowpass(noise(sec), 300) * 0.2
    for i in range(18):
        ch = np.sin(2 * np.pi * np.cumsum(2800 + 1400 * np.sin(2 * np.pi * rng.uniform(15, 30) * t(0.1))) / SR) * env(int(0.1 * SR), 0.005, 0.04)
        place(out, ch, rng.uniform(0, sec - 0.2), rng.uniform(0.05, 0.15))
    return loopable(out)


MAKERS = {
    "glass": glass, "carcrash": carcrash, "coinpour": coinpour, "cartoonfall": cartoonfall, "honk": honk,
    "bark": bark, "pigeons": pigeons, "metalhit": metalhit, "woodhit": woodhit, "coinhit": coinhit,
    "cityamb": cityamb, "rain": rain, "wind": wind, "dominoes": dominoes,
    "impact": impact, "murmur": murmur, "crowdamb": crowdamb, "waves": waves, "washer": washer, "roomtone": roomtone, "birds": birds,
}
BEDS = {"cityamb", "rain", "wind", "murmur", "crowdamb", "waves", "washer", "roomtone", "birds"}


def write(path, x):
    x = norm(x, 0.5 if path.stem in BEDS else 0.9)
    if path.stem not in BEDS:
        x = fade(x, 0, 0.03)
    pcm = (np.clip(x, -1, 1) * 32767).astype("<i2")
    with wave.open(str(path), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())


if __name__ == "__main__":
    force = "--force" in sys.argv
    OUT.mkdir(parents=True, exist_ok=True)
    for name, make in MAKERS.items():
        p = OUT / f"{name}.wav"
        if p.exists() and not force:
            print("keep", p.name)
            continue
        write(p, make())
        print("made", p.name)
