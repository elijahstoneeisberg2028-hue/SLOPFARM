"""Turn the best narration takes into: one voice track, shot cue frames, word-synced caption pages,
and a final mix (voice + ducked music + sfx).
Usage: python build_ponzi.py best.json script.json tempo outdir
"""
import sys, json, re, subprocess
import numpy as np, soundfile as sf
from scipy.signal import resample_poly
from faster_whisper import WhisperModel

best_p, script_p, tempo, out = sys.argv[1], sys.argv[2], float(sys.argv[3]), sys.argv[4]
REPO = str(__import__("pathlib").Path(__file__).resolve().parents[2])
SR = 48000
FPS = 30
best = {b["id"]: b for b in json.load(open(best_p))}
scenes = json.load(open(script_p))["scenes"]
# pause AFTER each line (seconds): dramatic beats before the collapse and before the sting
PAUSE = {"hook": 0.12, "pitch": 0.22, "operator": 0.18, "flow": 0.16, "profit": 0.2, "rehook": 0.14, "slows": 0.32, "collapse": 0.55, "sting": 0.55}


def load(path):
    x, sr = sf.read(path, dtype="float32", always_2d=True)
    x = x.mean(axis=1)
    if sr != SR:
        g = np.gcd(sr, SR)
        x = resample_poly(x, SR // g, sr // g).astype(np.float32)
    return x


def trim(x, thr_db=-42, pad=0.04):
    env = np.convolve(np.abs(x), np.ones(480) / 480, mode="same")
    on = np.where(env > 10 ** (thr_db / 20))[0]
    if len(on) == 0:
        return x
    a, b = max(0, on[0] - int(pad * SR)), min(len(x), on[-1] + int(pad * SR))
    return x[a:b]


def stretch(x, t):
    if abs(t - 1) < 1e-3:
        return x
    src, dst = f"{out}/_in.wav", f"{out}/_out.wav"
    sf.write(src, x, SR)
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", src, "-filter:a", f"atempo={t}", dst], check=True)
    return load(dst)


asr = WhisperModel("medium.en", device="cpu", compute_type="int8")


def words_of(x, n_expected):
    y = resample_poly(x, 1, 3).astype(np.float32)  # 48k → 16k
    segs, _ = asr.transcribe(y, beam_size=5, language="en", word_timestamps=True)
    ws = [(w.word.strip(), w.start, w.end) for s in segs for w in s.words]
    return ws


voice = []
t = 0.0
cues, pages, report = {}, [], []
for i, sc in enumerate(scenes):
    x = trim(load(best[sc["id"]]["path"]))
    x = stretch(x, tempo)
    # script words with emphasis from *gold* / **crimson** markup
    toks = []
    for m in re.finditer(r"(\*\*[^*]+\*\*|\*[^*]+\*|[^\s*]+)", sc["text"]):
        g = m.group(0)
        emph = "crimson" if g.startswith("**") else "gold" if g.startswith("*") else None
        for w in g.strip("*").split():
            if toks and not re.search(r"[A-Za-z0-9]", w):  # punctuation after *markup* joins the word before
                toks[-1] = (toks[-1][0] + w, toks[-1][1])
            else:
                toks.append((w, emph))
    heard = words_of(x, len(toks))
    # character-level alignment (robust to "50 %" vs "fifty percent", split contractions, etc.)
    def nm(w):
        w = w.lower().replace("%", " percent ")
        for a, b in (("50", "fifty"), ("90", "ninety")):
            w = w.replace(a, b)
        return re.sub(r"[^a-z]", "", w)
    hs, hmap = "", []
    for hw, s0, e0 in heard:
        c = nm(hw)
        for j, _ in enumerate(c):
            hs += _
            hmap.append(s0 + (e0 - s0) * j / max(1, len(c)) if j < len(c) else e0)
        if c:
            hmap[-1] = hmap[-1]
    ends = []
    for hw, s0, e0 in heard:
        ends += [e0] * len(nm(hw))
    ts, tspan = "", []
    for w, _ in toks:
        c = nm(w)
        tspan.append((len(ts), len(ts) + len(c)))
        ts += c
    import difflib
    sm = difflib.SequenceMatcher(None, ts, hs, autojunk=False)
    cmap = {}
    for a, b, size in sm.get_matching_blocks():
        for q in range(size):
            cmap[a + q] = b + q
    ok = len(cmap) >= 0.9 * len(ts)
    timed = []
    for (w, emph), (a, b) in zip(toks, tspan):
        hit = [cmap[q] for q in range(a, b) if q in cmap]
        if not hit:
            ok = False
            break
        timed.append((w, emph, t + hmap[hit[0]], t + ends[hit[-1]]))
    heard_ok = ok
    if ok:
        pass
    else:  # fall back: spread words over the line proportionally to length
        dur = len(x) / SR
        L = sum(len(w) + 1 for w, _ in toks)
        acc, timed = 0.0, []
        for w, emph in toks:
            d = dur * (len(w) + 1) / L
            timed.append((w, emph, t + acc, t + acc + d * 0.92))
            acc += d
    report.append({"id": sc["id"], "start": round(t, 2), "seconds": round(len(x) / SR, 2), "aligned": heard_ok, "heard": " ".join(h[0] for h in heard)})
    cues[sc["id"]] = 0 if i == 0 else max(0, round((t - 0.08) * FPS))
    # caption pages: split each sentence into balanced pages of ≤4 words / ≤24 chars (no one-word orphans)
    sents, cur = [], []
    for w in timed:
        cur.append(w)
        if re.search(r"[.?!]$", w[0]):
            sents.append(cur)
            cur = []
    if cur:
        sents.append(cur)
    for sent in sents:
        k = -(-len(sent) // 4)
        while True:
            size = len(sent) / k
            chunks = [sent[round(j * size): round((j + 1) * size)] for j in range(k)]
            if all(sum(len(c[0]) + 1 for c in ch) - 1 <= 24 for ch in chunks) or k >= len(sent):
                break
            k += 1
        for ch in chunks:
            pages.append({"sceneId": sc["id"], "words": [{"text": w, "start": round(s0, 3), "end": round(e0, 3), "emphasis": em} for w, em, s0, e0 in ch]})
    voice.append(x)
    gap = PAUSE.get(sc["id"], 0.15)
    voice.append(np.zeros(int(gap * SR), dtype=np.float32))
    t += len(x) / SR + gap

total = t
end_frame = round(total * FPS)
cues["end"] = end_frame
for k, p in enumerate(pages):
    p["start"] = -0.2 if k == 0 else p["words"][0]["start"]
    nxt = pages[k + 1]["words"][0]["start"] if k + 1 < len(pages) else total
    p["end"] = round(min(nxt, p["words"][-1]["end"] + 0.6), 3)
    p["position"] = "lower"
    p["start"] = round(p["start"], 3)
json.dump({"cues": cues, "pages": pages}, open(f"{REPO}/samples/ponzi-story/timeline.json", "w"), indent=1)
v = np.concatenate(voice)
sf.write(f"{out}/voice.wav", v, SR)

# ── mix: music ducked under the voice + sfx ──
def sfx(name):
    return load(f"{REPO}/public/audio/sfx/{name}.wav")

n = len(v)
music = load(f"{REPO}/public/audio/music/tension.wav")
music = np.tile(music, int(np.ceil(n / len(music))))[:n]
env = np.convolve(np.abs(v), np.ones(SR // 10) / (SR // 10), mode="same")
speaking = (env > 0.01).astype(np.float32)
speaking = np.convolve(speaking, np.ones(int(0.4 * SR)) / int(0.4 * SR), mode="same").clip(0, 1)
mvol = 0.30 - 0.17 * speaking
mvol *= np.clip(np.arange(n) / (0.15 * SR), 0, 1)  # tiny fade-in so frame 0 isn't a click; no fade-out (loops)
mix = v * 1.0 + music * mvol
c = lambda k: cues[k] / FPS
events = [("whooshSoft", c(k), 0.35) for k in ["pitch", "operator", "flow", "rehook", "slows"]]
events += [("pulse", 0.0, 0.5), ("paper", c("flow") + 0.3, 0.6), ("bell", c("profit") + 0.25, 0.35),
           ("riser", max(0, c("collapse") - 2.2), 0.55), ("impactLow", c("collapse"), 1.0), ("glitch", c("collapse") + 0.05, 0.5),
           ("stamp", c("collapse") + 20 / FPS, 0.8), ("whoosh", c("sting") - 0.05, 0.5), ("impact", c("sting") + 18 / FPS, 0.55)]
for name, at, vol in events:
    s = sfx(name)
    a = int(at * SR)
    b = min(n, a + len(s))
    if a < n:
        mix[a:b] += s[: b - a] * vol
peak = np.abs(mix).max()
mix = mix / max(1.0, peak / 0.95)
sf.write(f"{out}/mix.wav", mix.astype(np.float32), SR)
print(json.dumps({"total": round(total, 2), "frames": end_frame, "cues": cues, "lines": report}, indent=1))
