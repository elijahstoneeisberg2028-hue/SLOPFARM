"""
Generate the studio's original texture and audio assets procedurally.

  textures/grain-0..5.png   film-grain tiles (overlay blend)
  textures/paper.jpg        archival paper texture
  audio/sfx/*.wav           sound-design library
  audio/music/*.wav         ambient documentary beds

Everything is synthesised from code with fixed random seeds, so the output is
deterministic and free of third-party licences.

Usage: python tools/generate_assets.py [public_dir]
"""
from __future__ import annotations

import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter
from scipy import signal
import soundfile as sf

SR = 48000
PUBLIC = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parent.parent / "public"


# ----------------------------------------------------------------- helpers
def t_axis(seconds: float) -> np.ndarray:
    return np.arange(int(seconds * SR)) / SR


def exp_decay(n: int, seconds: float) -> np.ndarray:
    return np.exp(-np.arange(n) / (seconds * SR))


def bandpass(x: np.ndarray, lo: float, hi: float, order: int = 2) -> np.ndarray:
    sos = signal.butter(order, [lo, hi], btype="band", fs=SR, output="sos")
    return signal.sosfilt(sos, x)


def lowpass(x: np.ndarray, f: float, order: int = 2) -> np.ndarray:
    sos = signal.butter(order, f, btype="low", fs=SR, output="sos")
    return signal.sosfilt(sos, x)


def highpass(x: np.ndarray, f: float, order: int = 2) -> np.ndarray:
    sos = signal.butter(order, f, btype="high", fs=SR, output="sos")
    return signal.sosfilt(sos, x)


def reverb(x: np.ndarray, seconds: float = 1.8, mix: float = 0.25, seed: int = 7) -> np.ndarray:
    rng = np.random.default_rng(seed)
    n = int(seconds * SR)
    ir = rng.standard_normal(n) * np.exp(-np.arange(n) / (seconds * SR / 6.0))
    ir = lowpass(ir, 6000)
    ir /= np.sqrt(np.sum(ir**2)) + 1e-9
    wet = np.pad(signal.fftconvolve(x, ir), (0, 1))[: len(x) + n]
    dry = np.concatenate([x, np.zeros(n)])
    return dry * (1 - mix) + wet * mix


def normalize(x: np.ndarray, peak_db: float = -1.0) -> np.ndarray:
    peak = np.max(np.abs(x)) + 1e-9
    return x / peak * (10 ** (peak_db / 20))


def fade(x: np.ndarray, fin: float = 0.005, fout: float = 0.02) -> np.ndarray:
    x = x.copy()
    a, b = int(fin * SR), int(fout * SR)
    if a:
        x[:a] *= np.linspace(0, 1, a)
    if b:
        x[-b:] *= np.linspace(1, 0, b)
    return x


def write(name: str, x: np.ndarray, folder: str = "sfx", peak_db: float = -1.0) -> None:
    out = PUBLIC / "audio" / folder / f"{name}.wav"
    out.parent.mkdir(parents=True, exist_ok=True)
    x = normalize(fade(x), peak_db)
    sf.write(out, x.astype(np.float32), SR, subtype="PCM_16")
    print("  wrote", out.relative_to(PUBLIC), f"{len(x) / SR:.2f}s")


# ----------------------------------------------------------------- sfx
def sfx() -> None:
    rng = np.random.default_rng(1)

    # whoosh: band-passed noise whose centre sweeps up then down
    def whoosh(seconds: float, lo: float, hi: float, seed: int) -> np.ndarray:
        r = np.random.default_rng(seed)
        n = int(seconds * SR)
        noise = r.standard_normal(n)
        out = np.zeros(n)
        blocks = 48
        for i in range(blocks):
            a, b = i * n // blocks, (i + 1) * n // blocks
            pos = i / blocks
            c = lo + (hi - lo) * np.sin(np.pi * pos) ** 1.5
            seg = bandpass(noise[max(0, a - 2048) : b], c * 0.6, min(c * 1.6, SR / 2 - 100))
            out[a:b] = seg[-(b - a) :]
        e = np.sin(np.pi * np.linspace(0, 1, n)) ** 2.2
        return reverb(out * e, 1.2, 0.3)

    write("whoosh", whoosh(0.75, 300, 4200, 2))
    write("whooshSoft", lowpass(whoosh(0.7, 200, 1800, 3), 2500))

    # impact: pitch-dropping boom + transient + tail
    def boom(seconds: float, f0: float, f1: float, click: float, seed: int) -> np.ndarray:
        t = t_axis(seconds)
        f = f1 + (f0 - f1) * np.exp(-t * 9)
        phase = 2 * np.pi * np.cumsum(f) / SR
        body = np.sin(phase) * exp_decay(len(t), seconds / 3.2)
        r = np.random.default_rng(seed)
        tr = highpass(r.standard_normal(len(t)), 800) * exp_decay(len(t), 0.012) * click
        sub = np.sin(2 * np.pi * 32 * t) * exp_decay(len(t), seconds / 2.5) * 0.5
        return reverb(body + tr + sub, 2.2, 0.28)

    write("impact", boom(2.2, 110, 38, 0.9, 4))
    write("impactLow", lowpass(boom(1.8, 70, 30, 0.35, 5), 900))

    # stamp: thud + paper slap
    t = t_axis(0.5)
    thud = np.sin(2 * np.pi * (90 * np.exp(-t * 12) + 50) * t) * exp_decay(len(t), 0.06)
    slap = bandpass(rng.standard_normal(len(t)), 900, 5000) * exp_decay(len(t), 0.025)
    write("stamp", reverb(thud + slap * 0.8, 0.6, 0.15))

    # tick: soft clock ticks
    n = int(1.4 * SR)
    x = np.zeros(n)
    for i in range(7):
        pos = int((0.05 + i * 0.18) * SR)
        m = int(0.03 * SR)
        click = highpass(rng.standard_normal(m), 2000) * exp_decay(m, 0.004)
        ping = np.sin(2 * np.pi * (2400 if i % 2 else 1800) * np.arange(m) / SR) * exp_decay(m, 0.008) * 0.4
        x[pos : pos + m] += (click + ping) * (0.6 + 0.4 * (i / 7))
    write("tick", reverb(x, 0.4, 0.12))

    # typewriter: key clacks at irregular intervals
    n = int(1.8 * SR)
    x = np.zeros(n)
    pos = int(0.02 * SR)
    while pos < n - int(0.06 * SR):
        m = int(0.05 * SR)
        k = bandpass(rng.standard_normal(m), 1500 + rng.uniform(-300, 600), 4200) * exp_decay(m, 0.006)
        thump = np.sin(2 * np.pi * 140 * np.arange(m) / SR) * exp_decay(m, 0.01) * 0.5
        x[pos : pos + m] += (k + thump) * rng.uniform(0.6, 1.0)
        pos += int(rng.uniform(0.06, 0.13) * SR)
    write("typewriter", reverb(x, 0.3, 0.1), peak_db=-3)

    # paper rustle
    n = int(0.9 * SR)
    noise = bandpass(rng.standard_normal(n), 1200, 7000)
    am = np.abs(lowpass(rng.standard_normal(n), 30)) * 6
    write("paper", noise * np.clip(am, 0, 1) * np.sin(np.pi * np.linspace(0, 1, n)) ** 0.7, peak_db=-4)

    # riser: rising filtered noise + tone
    t = t_axis(2.2)
    f = 120 * (2 ** (t * 2.2))
    tone = np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.25
    nz = np.zeros(len(t))
    noise = rng.standard_normal(len(t))
    for i in range(30):
        a, b = i * len(t) // 30, (i + 1) * len(t) // 30
        c = 300 + 5000 * (i / 30) ** 2
        nz[a:b] = bandpass(noise[max(0, a - 2048) : b], c * 0.7, min(c * 1.5, 20000))[-(b - a) :]
    e = (t / t[-1]) ** 2.5
    e[-int(0.04 * SR) :] *= np.linspace(1, 0, int(0.04 * SR))
    write("riser", (tone + nz * 0.6) * e, peak_db=-3)

    # bell: inharmonic partials
    t = t_axis(3.0)
    partials = [(1.0, 1.0, 1.6), (2.76, 0.45, 0.9), (5.4, 0.25, 0.5), (8.93, 0.12, 0.3)]
    x = sum(a * np.sin(2 * np.pi * 523.25 * r * t) * exp_decay(len(t), d) for r, a, d in partials)
    write("bell", reverb(x, 2.5, 0.35), peak_db=-4)

    # pulse: heartbeat lub-dub
    n = int(1.3 * SR)
    x = np.zeros(n)
    for start, amp in [(0.02, 1.0), (0.28, 0.7)]:
        tt = t_axis(0.25)
        beat = np.sin(2 * np.pi * (60 * np.exp(-tt * 10) + 40) * tt) * exp_decay(len(tt), 0.05) * amp
        s = int(start * SR)
        x[s : s + len(beat)] += beat
    write("pulse", lowpass(x, 400))

    # glitch: stuttering square bursts
    n = int(0.45 * SR)
    x = np.zeros(n)
    for i in range(9):
        s = int(i * 0.045 * SR)
        m = int(rng.uniform(0.01, 0.035) * SR)
        f0 = rng.uniform(200, 1400)
        x[s : s + m] += signal.square(2 * np.pi * f0 * np.arange(m) / SR) * 0.4
    write("glitch", bandpass(x, 150, 6000), peak_db=-6)


# ----------------------------------------------------------------- music
NOTE = {"C": 0, "C#": 1, "D": 2, "D#": 3, "E": 4, "F": 5, "F#": 6, "G": 7, "G#": 8, "A": 9, "A#": 10, "B": 11}


def hz(name: str) -> float:
    letter = name[:-1]
    octave = int(name[-1])
    midi = 12 * (octave + 1) + NOTE[letter]
    return 440.0 * 2 ** ((midi - 69) / 12)


def pad_voice(f: float, seconds: float, seed: int, bright: float = 0.5) -> np.ndarray:
    t = t_axis(seconds)
    r = np.random.default_rng(seed)
    out = np.zeros(len(t))
    for det in (-0.12, 0.0, 0.11):
        ff = f * 2 ** (det / 12)
        ph = r.uniform(0, 2 * np.pi)
        for h in range(1, 9):
            amp = (1 / h) * (bright ** (h - 1))
            out += amp * np.sin(2 * np.pi * ff * h * t + ph * h)
    lfo = 0.75 + 0.25 * np.sin(2 * np.pi * 0.07 * t + r.uniform(0, 6))
    return out * lfo


def music_tension(seconds: float = 96.0) -> np.ndarray:
    bpm = 72
    beat = 60 / bpm
    chords = [["D2", "A2", "D3", "F3"], ["A#1", "F2", "D3", "F3"], ["G1", "D2", "A#2", "D3"], ["A1", "E2", "C#3", "E3"]]
    bar = beat * 4 * 2  # two bars per chord
    n = int(seconds * SR)
    pad = np.zeros(n)
    xf = int(1.2 * SR)
    k = 0
    pos = 0
    while pos < n:
        ch = chords[k % len(chords)]
        seg_len = int(bar * SR)
        seg = sum(pad_voice(hz(nm), bar + 1.2, 10 + k * 7 + i, 0.42) for i, nm in enumerate(ch))
        e = np.ones(len(seg))
        e[:xf] = np.linspace(0, 1, xf)
        e[-xf:] = np.linspace(1, 0, xf)
        end = min(n, pos + len(seg))
        pad[pos:end] += (seg * e)[: end - pos]
        pos += seg_len
        k += 1
    pad = lowpass(pad, 1400, 2)
    # sub heartbeat on beats 1 and 3
    pulse = np.zeros(n)
    tt = t_axis(0.35)
    thump = np.sin(2 * np.pi * (55 * np.exp(-tt * 8) + 38) * tt) * exp_decay(len(tt), 0.09)
    b = 0
    while True:
        s = int(b * beat * SR)
        if s + len(thump) >= n:
            break
        if b % 2 == 0:
            pulse[s : s + len(thump)] += thump * (0.9 if b % 4 == 0 else 0.55)
        b += 1
    # clock tick (very soft, high)
    rng = np.random.default_rng(3)
    tick = np.zeros(n)
    m = int(0.02 * SR)
    for i in range(int(seconds / (beat / 2))):
        s = int(i * beat / 2 * SR)
        if s + m < n:
            tick[s : s + m] += highpass(rng.standard_normal(m), 3000) * exp_decay(m, 0.003) * (0.5 if i % 2 else 0.3)
    mix = pad / (np.max(np.abs(pad)) + 1e-9) * 0.75 + pulse * 0.35 + tick * 0.1
    mix = reverb(mix, 3.0, 0.3)[:n]
    # stereo widening via short delay
    left = mix
    right = np.concatenate([np.zeros(int(0.011 * SR)), mix])[:n]
    st = np.stack([left, right], axis=1)
    fl = int(3 * SR)
    st[:fl] *= np.linspace(0, 1, fl)[:, None]
    st[-fl:] *= np.linspace(1, 0, fl)[:, None]
    return st


def music_investigation(seconds: float = 96.0) -> np.ndarray:
    bpm = 84
    beat = 60 / bpm
    n = int(seconds * SR)
    arp = ["D3", "F3", "A3", "D4", "A3", "F3", "E3", "A3"]
    out = np.zeros(n)
    i = 0
    while True:
        s = int(i * beat / 2 * SR)
        if s >= n:
            break
        f = hz(arp[i % len(arp)]) * (0.5 if (i // 32) % 2 else 1.0)
        tt = t_axis(1.2)
        note = (np.sin(2 * np.pi * f * tt) + 0.35 * np.sin(2 * np.pi * 2 * f * tt) + 0.12 * np.sin(2 * np.pi * 3 * f * tt)) * exp_decay(len(tt), 0.35)
        end = min(n, s + len(note))
        out[s:end] += note[: end - s] * (0.8 if i % 4 == 0 else 0.5)
        i += 1
    drone = pad_voice(hz("D2"), seconds, 4, 0.35)[:n] * 0.25
    mix = reverb(lowpass(out, 3000) * 0.5 + drone, 2.4, 0.35)[:n]
    st = np.stack([mix, np.concatenate([np.zeros(int(0.013 * SR)), mix])[:n]], axis=1)
    fl = int(2 * SR)
    st[:fl] *= np.linspace(0, 1, fl)[:, None]
    st[-fl:] *= np.linspace(1, 0, fl)[:, None]
    return st


def music_elegy(seconds: float = 96.0) -> np.ndarray:
    n = int(seconds * SR)
    chords = [["D3", "F3", "A3"], ["A#2", "D3", "F3"], ["F2", "A2", "C3"], ["A2", "C#3", "E3"]]
    out = np.zeros(n)
    step = 4.0
    k = 0
    while True:
        s = int(k * step * SR)
        if s >= n:
            break
        for j, nm in enumerate(chords[k % 4]):
            f = hz(nm)
            tt = t_axis(5.0)
            tone = sum((1 / h) * np.sin(2 * np.pi * f * h * tt) * exp_decay(len(tt), 2.2 / h) for h in range(1, 6))
            off = s + int(j * 0.08 * SR)
            end = min(n, off + len(tone))
            if off < n:
                out[off:end] += tone[: end - off] * 0.5
        k += 1
    mix = reverb(lowpass(out, 2500), 3.2, 0.4)[:n]
    st = np.stack([mix, np.concatenate([np.zeros(int(0.009 * SR)), mix])[:n]], axis=1)
    return st


def write_music(name: str, x: np.ndarray) -> None:
    out = PUBLIC / "audio" / "music" / f"{name}.wav"
    out.parent.mkdir(parents=True, exist_ok=True)
    x = x / (np.max(np.abs(x)) + 1e-9) * 10 ** (-3 / 20)
    sf.write(out, x.astype(np.float32), SR, subtype="PCM_16")
    print("  wrote", out.relative_to(PUBLIC), f"{len(x) / SR:.1f}s")


# ----------------------------------------------------------------- textures
def textures() -> None:
    folder = PUBLIC / "textures"
    folder.mkdir(parents=True, exist_ok=True)
    rng = np.random.default_rng(11)
    for i in range(6):
        g = rng.normal(128, 46, (512, 512))
        g = np.clip(g, 0, 255).astype(np.uint8)
        img = Image.fromarray(g, "L").filter(ImageFilter.GaussianBlur(0.6))
        img.save(folder / f"grain-{i}.png", optimize=True)
    # paper: low-frequency mottling + fibres + specks
    w, h = 1080, 1920
    base = rng.normal(0, 1, (h // 8, w // 8))
    mottle = np.array(Image.fromarray(((base - base.min()) / (np.ptp(base)) * 255).astype(np.uint8)).resize((w, h), Image.BICUBIC).filter(ImageFilter.GaussianBlur(18)), dtype=np.float32)
    paper = 175 + (mottle - 128) * 0.35
    fib = Image.new("L", (w, h), 0)
    px = fib.load()
    for _ in range(2600):
        x0, y0 = rng.integers(0, w), rng.integers(0, h)
        ang = rng.uniform(0, np.pi)
        length = rng.integers(10, 60)
        for s in range(length):
            x = int(x0 + np.cos(ang) * s)
            y = int(y0 + np.sin(ang) * s)
            if 0 <= x < w and 0 <= y < h:
                px[x, y] = 90
    fib = np.array(fib.filter(ImageFilter.GaussianBlur(0.8)), dtype=np.float32)
    paper = paper - fib * 0.25 + rng.normal(0, 6, (h, w))
    specks = (rng.random((h, w)) > 0.9993) * 70.0
    paper = np.clip(paper - specks, 0, 255)
    rgb = np.stack([paper * 1.0, paper * 0.93, paper * 0.80], axis=2).clip(0, 255).astype(np.uint8)
    Image.fromarray(rgb, "RGB").save(folder / "paper.jpg", quality=86)
    print("  wrote textures (grain x6, paper)")


if __name__ == "__main__":
    print("Generating assets into", PUBLIC)
    textures()
    sfx()
    write_music("tension", music_tension())
    write_music("investigation", music_investigation())
    write_music("elegy", music_elegy())
    print("done")
