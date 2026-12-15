"""Comedy build: fast voice track (pauses squeezed, sped up), word-timed timeline with 1–3 word
caption pages, and the mix (bouncy music that cuts out on the crash + comedy SFX on words).
Usage: python build_comedy.py best.json[,more.json] script.json tempo timeline.json outdir
Scenes may set "squeak": ["word"] (+ "squeak_st": semitones) for a high-pitched word, e.g. "Genius!",
and "bleep": ["word"] to beep a swear out of the audio and star it in the captions (F***ING).
"""
import sys, json, re, subprocess, difflib
import numpy as np, soundfile as sf
from scipy.signal import resample_poly
from faster_whisper import WhisperModel

best_p, script_p, tempo, tl_p, out = sys.argv[1], sys.argv[2], float(sys.argv[3]), sys.argv[4], sys.argv[5]
SR, FPS = 48000, 30
REPO = str(__import__("pathlib").Path(__file__).resolve().parents[2])
CA = f"{REPO}/public/audio/comedy"
best = {b["id"]: b for bp in best_p.split(",") for b in json.load(open(bp, encoding="utf-8"))}
SCRIPT = json.load(open(script_p, encoding="utf-8"))
scenes = SCRIPT["scenes"]


def load(path):
    x, sr = sf.read(path, dtype="float32", always_2d=True)
    x = x.mean(axis=1)
    if sr != SR:
        g = np.gcd(sr, SR)
        x = resample_poly(x, SR // g, sr // g).astype(np.float32)
    return x


def ff(x, af):
    src, dst = f"{out}/_in.wav", f"{out}/_out.wav"
    sf.write(src, x, SR)
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", src, "-af", af, "-ar", str(SR), dst], check=True)
    return load(dst)


def trim(x, thr_db=-42, pad=0.02):
    e = np.convolve(np.abs(x), np.ones(480) / 480, mode="same")
    on = np.where(e > 10 ** (thr_db / 20))[0]
    return x if len(on) == 0 else x[max(0, on[0] - int(pad * SR)) : min(len(x), on[-1] + int(pad * SR))]


asr = WhisperModel("medium.en", device="cpu", compute_type="int8")


def nm(w):
    w = w.lower().replace("%", " percent ")
    return re.sub(r"[^a-z0-9]", "", w)


ONES = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split()
TENS = "_ _ twenty thirty forty fifty sixty seventy eighty ninety".split()
SCALES = ((10**12, "trillion"), (10**9, "billion"), (10**6, "million"), (1000, "thousand"))


def say_num(n):
    if n < 20:
        return ONES[n]
    if n < 100:
        return TENS[n // 10] + ("" if n % 10 == 0 else " " + ONES[n % 10])
    if n < 1000:
        return ONES[n // 100] + " hundred" + ("" if n % 100 == 0 else " " + say_num(n % 100))
    for v, name in SCALES:
        if n >= v:
            return say_num(n // v) + " " + name + ("" if n % v == 0 else " " + say_num(n % v))


# names the recogniser swaps for a real word; a script can add more with "hear": {"heardword": "scriptword"}
sys.path.insert(0, str(__import__("pathlib").Path(__file__).resolve().parent))
import speech  # noqa: E402  (shared pronunciation dictionary)
HEAR = {"schubert": "chewbert", "shubert": "chewbert", "chubert": "chewbert", **{k: v for k, v in speech.HEARD.items() if " " not in k}, **SCRIPT.get("hear", {})}


def spoken(heard):
    """The recogniser writes '$4', '$9 billion', '20%'; scripts spell them out. Rewrite each heard word the way the
    script says it (timings unchanged) so the character alignment can match it."""
    out, pend = [], False
    merged = []  # the recogniser sometimes splits "9,000" into "9" + ",000"
    for w, s0, e0 in heard:
        if merged and re.fullmatch(r",\d{3}[.,!?;:]*", w) and re.fullmatch(r"\$?\d[\d,]*", merged[-1][0]):
            merged[-1] = (merged[-1][0] + w, merged[-1][1], e0)
        else:
            merged.append((w, s0, e0))
    for w, s0, e0 in merged:
        m = re.fullmatch(r"(\$?)(\d[\d,]*)(?:\.(\d+))?(%?)([.,!?;:]*)", w)
        core, punct = re.fullmatch(r"(.*?)([.,!?;:]*)", w).groups()
        if m:
            dollar, num, dec, pct, punct = m.groups()
            n = int(num.replace(",", ""))
            txt = say_num(n) + (" point " + " ".join(ONES[int(d)] for d in dec) if dec else "") + (" percent" if pct else "")
            pend = False
            if dollar:
                pend = True  # "dollars" goes after a scale word ("$9 billion") or straight after the number
                txt_d = txt + (" dollar" if n == 1 and not dec else " dollars")
            out.append([txt, s0, e0, txt_d if dollar else None, punct])
            continue
        if pend and core.lower() in {"thousand", "million", "billion", "trillion"}:
            out[-1][3] = None
            out.append([core + " dollars", s0, e0, None, punct])
            pend = False
            continue
        pend = False
        alias = HEAR.get(re.sub(r"[^a-z]", "", core.lower()))
        out.append([alias if alias else core, s0, e0, None, punct])
    return [((d if d else t) + p, s0, e0) for t, s0, e0, d, p in out]


voice, words, pages, report = [], [], [], []
cues = {}
t = 0.0
for sc in scenes:
    x = trim(load(best[sc["id"]]["path"]))
    x = ff(x, f"silenceremove=stop_periods=-1:stop_duration=0.08:stop_threshold=-40dB,atempo={1.0 if sc.get('slow') else tempo}")  # "slow": true keeps a dramatic line at natural speed
    x = trim(x)
    toks = []
    for m in re.finditer(r"(\*\*[^*]+\*\*|\*[^*]+\*|[^\s*]+)", sc["text"]):
        g = m.group(0)
        emph = "crimson" if g.startswith("**") else "gold" if g.startswith("*") else None
        for w in g.strip("*").split():
            if toks and not re.search(r"[A-Za-z0-9]", w):
                toks[-1] = (toks[-1][0] + w, toks[-1][1])
            else:
                toks.append((w, emph))
    y = resample_poly(x, 1, 3).astype(np.float32)
    segs, _ = asr.transcribe(y, beam_size=5, language="en", word_timestamps=True)
    heard = spoken([(w.word.strip(), w.start, w.end) for s in segs for w in s.words])
    hs, st, en = "", [], []
    for hw, s0, e0 in heard:
        c = nm(hw)
        for j in range(len(c)):
            st.append(s0 + (e0 - s0) * j / max(1, len(c)))
            en.append(e0)
        hs += c
    ts, spans = "", []
    for w, _ in toks:
        c = nm(spoken([(w, 0, 0)])[0][0])  # script digits ("2010", "$1") are spelled the way the heard side is
        spans.append((len(ts), len(ts) + len(c)))
        ts += c
    cmap = {}
    for a, b, size in difflib.SequenceMatcher(None, ts, hs, autojunk=False).get_matching_blocks():
        for q in range(size):
            cmap[a + q] = b + q
    for hw, s0, e0 in heard:
        if nm(hw) in sc.get("squeak", []):
            a, b = max(0, int((s0 - 0.03) * SR)), min(len(x), int((e0 + 0.25) * SR))
            seg = x[a:b]
            f = 2 ** (sc.get("squeak_st", 7) / 12)
            hi = ff(seg, f"asetrate={int(SR * f)},aresample={SR},atempo={1 / f:.5f}")
            hi = np.pad(hi, (0, max(0, len(seg) - len(hi))))[: len(seg)]
            fade = np.clip(np.arange(len(seg)) / (0.012 * SR), 0, 1) * np.clip((len(seg) - np.arange(len(seg))) / (0.012 * SR), 0, 1)
            x[a:b] = seg * (1 - fade) + hi * fade * 1.05
    # "bleep": ["word"] covers a swear with a TV-style 1 kHz beep (same length, so timings hold)
    bl = sc.get("bleep", [])
    is_bleep = lambda c: c in bl or (bool(bl) and c.startswith("f") and c.endswith("ing") and len(c) <= 9)  # ASR may hear "f***ing"/"freaking"
    for hw, s0, e0 in heard:
        if is_bleep(nm(hw)):
            a, b = max(0, int((s0 - 0.02) * SR)), min(len(x), int((e0 + 0.02) * SR))
            tt = np.arange(b - a) / SR
            env = np.clip(tt / 0.006, 0, 1) * np.clip((tt[-1] - tt) / 0.006, 0, 1) if b > a else tt
            x[a:b] = (0.32 * np.sin(2 * np.pi * 1000 * tt) * env).astype(np.float32)
    # character voices from the one narrator take; every effect keeps the length so word timings hold
    FX = {
        "robot": (3, "aecho=0.8:0.6:7|13:0.35|0.22,highpass=f=180"),  # cheerful chatbot, metallic
        "nerd": (4, "highpass=f=320,lowpass=f=5200,equalizer=f=1800:t=q:w=1.2:g=7"),  # high, nasal
        "shout": (-2, "acompressor=threshold=0.08:ratio=6:makeup=3,aecho=0.8:0.5:45:0.25"),  # big, deeper, room echo
    }
    fx = "robot" if sc.get("robot") else sc.get("fx")
    if fx in FX:
        semi, chain = FX[fx]
        f = 2 ** (semi / 12)
        rb = ff(x, f"asetrate={int(SR * f)},aresample={SR},atempo={1 / f:.5f},{chain}")
        x = np.pad(rb, (0, max(0, len(x) - len(rb))))[: len(x)].astype(np.float32)
    dur = len(x) / SR
    timed, ok = [], True
    for (w, emph), (a, b) in zip(toks, spans):
        hit = [cmap[q] for q in range(a, b) if q in cmap]
        if hit:
            timed.append([w, emph, t + st[hit[0]], t + en[hit[-1]]])
        else:
            ok = False
            timed.append([w, emph, None, None])
    # fill any unaligned words by interpolation
    for i, tw in enumerate(timed):
        if tw[2] is None:
            prev = next((timed[j][3] for j in range(i - 1, -1, -1) if timed[j][3] is not None), t)
            nxt = next((timed[j][2] for j in range(i + 1, len(timed)) if timed[j][2] is not None), t + dur)
            tw[2], tw[3] = prev, (prev + nxt) / 2
    # "beat": ["Blink", 0.35] holds a short silence before that word (a pause before the punchline); timings shift with it
    bt = sc.get("beat")
    if bt:
        word, gap_b = (bt, 0.3) if isinstance(bt, str) else (bt[0], float(bt[1]))
        j = next((i for i, tw in enumerate(timed) if nm(tw[0]) == nm(word)), None)
        if j is not None and j > 0:
            cut = max(0, min(len(x), int((timed[j][2] - t - 0.02) * SR)))
            x = np.concatenate([x[:cut], np.zeros(int(gap_b * SR), dtype=np.float32), x[cut:]])
            for tw in timed[j:]:
                tw[2] += gap_b
                tw[3] += gap_b
            dur = len(x) / SR
    cues[sc["id"]] = round(t * FPS)
    for tw in timed:  # captions star out bleeped words: fucking -> F***ING
        if nm(tw[0]) in sc.get("bleep", []):
            core = re.sub(r"[^A-Za-z]", "", tw[0])
            tw[0] = core[0].upper() + "*" * 3 + core[4:].upper() + re.sub(r"[A-Za-z]", "", tw[0])
    for w, emph, s0, e0 in timed:
        words.append({"scene": sc["id"], "text": w, "start": round(s0 * FPS), "end": round(e0 * FPS), "emphasis": emph})
    # 1–3 word pages, break after punctuation, ≤14 characters
    cur = []
    for w in timed:
        if cur and (len(cur) >= 3 or sum(len(c[0]) + 1 for c in cur) + len(w[0]) > 14):
            pages.append(cur)
            cur = []
        cur.append(w)
        if re.search(r"[.?!,]$", w[0]):
            pages.append(cur)
            cur = []
    if cur:
        pages.append(cur)
    report.append({"id": sc["id"], "seconds": round(dur, 2), "aligned": ok, "heard": " ".join(h[0] for h in heard)})
    voice.append(x)
    gap = float(sc.get("pause", 0.1))
    voice.append(np.zeros(int(gap * SR), dtype=np.float32))
    t += dur + gap

v = np.concatenate(voice)
total = len(v) / SR
end = round(total * FPS)
pg = []
for k, p in enumerate(pages):
    s0 = round(p[0][2] * FPS)
    nxt = round(pages[k + 1][0][2] * FPS) if k + 1 < len(pages) else end
    pg.append({"start": 0 if k == 0 else s0, "end": min(nxt, round(p[-1][3] * FPS) + 10), "words": [{"text": w, "start": round(a * FPS), "end": round(b * FPS), "emphasis": e} for w, e, a, b in p]})
tl = {"fps": FPS, "end": end, "scenes": cues, "words": words, "pages": pg}
json.dump(tl, open(tl_p, "w"), indent=1)
sf.write(f"{out}/voice.wav", v, SR)


def word_t(scene, match, nth=0):
    ws = [w for w in words if w["scene"] == scene and re.sub(r"[^a-z0-9']", "", w["text"].lower().replace("’", "'")) == match.lower()]
    if len(ws) > nth:
        return ws[nth]["start"] / FPS
    return cues[scene] / FPS if scene in cues else total  # an unknown scene: the cue never comes (music keeps playing)


# ── mix ──
n = len(v)
# "music": "bouncy" (default) or "tension" (heartbeat bed for Blink/Breath rules: silence before the reveal, then the lunge)
MUSIC = SCRIPT.get("music", "bouncy")
music = load(f"{CA}/{MUSIC}.wav" if __import__("os").path.exists(f"{CA}/{MUSIC}.wav") else f"{CA}/bouncy.wav")
music = np.tile(music, int(np.ceil(n / len(music))) + 1)[:n]
e = np.convolve(np.abs(v), np.ones(SR // 10) / (SR // 10), mode="same")
speak = np.convolve((e > 0.01).astype(np.float32), np.ones(int(0.3 * SR)) / int(0.3 * SR), mode="same").clip(0, 1)
mvol = 0.24 - 0.1 * speak
ms = SCRIPT.get("musicStop")
mr = SCRIPT.get("musicResume")  # optional [scene, word]: the music comes back (with a short fade-in)
if MUSIC == "tension" and not ms:
    rv = next((sc for sc in scenes if sc.get("reveal") or "always the" in sc["text"].lower()), None) or next((sc for sc in scenes if sc.get("twist")), None)
    if rv:
        crash = max(0.0, word_t(rv["id"], "goat") - 0.6)  # dead silence for the last beat before the lunge
        mr = mr or [scenes[-1]["id"], ""]
    else:
        crash = total
else:
    ms = ms or ["crash", "crashes"]
    crash = word_t(ms[0], ms[1])
k = int(crash * SR)
mvol[k:] = 0  # the music dies with the market
if mr:
    r = min(n - 1, int(word_t(mr[0], mr[1]) * SR))
    ramp = np.clip(np.arange(n - r) / (0.25 * SR), 0, 1)
    mvol[r:] = (0.24 - 0.1 * speak[r:]) * ramp
fade = np.clip(np.arange(n) / (0.05 * SR), 0, 1)
mix = v + music * mvol * fade
# optional ambience beds: "ambience": [["cityamb", 0.12], ["murmur", 0.1, ["bank1", "bank2"]]] in script.json.
# A third item lists the scenes the bed plays under (a place's own background sound; 0.15 s fades at the cuts);
# without it the bed plays all through. It ducks under the voice, goes silent with the music at musicStop and
# comes back at musicResume.
_order = sorted(cues.items(), key=lambda kv: kv[1])
_span = {sid: (f0 / FPS, (_order[i + 1][1] / FPS) if i + 1 < len(_order) else total) for i, (sid, f0) in enumerate(_order)}


def _scene_gate(ids):
    g = np.zeros(n, dtype=np.float32)
    for sid in ids:
        if sid not in _span:
            continue
        a0, b0 = int(_span[sid][0] * SR), int(_span[sid][1] * SR)
        g[max(0, a0):min(n, b0)] = 1
    k_ = max(1, int(0.15 * SR))
    return np.convolve(g, np.ones(k_, dtype=np.float32) / k_, mode="same")


for amb in SCRIPT.get("ambience", []):
    import os
    amb_name, amb_vol = amb[0], amb[1]
    gate = _scene_gate(amb[2]) if len(amb) > 2 else 1.0
    ap = f"{CA}/{amb_name}.wav"
    if not os.path.exists(ap):
        print(f"ambience {amb_name}.wav not found, skipped (run tools/sfx/make_sfx.py)", file=sys.stderr)
        continue
    bed = load(ap)
    bed = np.tile(bed, int(np.ceil(n / len(bed))) + 1)[:n]
    avol = amb_vol * (1 - 0.35 * speak)
    avol[k:] = 0
    if mr:
        avol[r:] = amb_vol * (1 - 0.35 * speak[r:]) * ramp
    mix = mix + bed * avol * fade * gate


def sfx(name):
    import os
    p = f"{CA}/{name}.wav"
    return load(p if os.path.exists(p) else f"{REPO}/public/audio/sfx/{name}.wav")


EV_LOTTERY = lambda: [
    ("chaching", word_t("win", "million"), 0.75),
    ("swish", word_t("win", "you're"), 0.35),
    ("ding", word_t("win", "no"), 0.35),
    ("swish", cues["quit"] / FPS, 0.35),
    ("pop", word_t("quit", "by") - 0.05, 0.6),
    ("pop", cues["influencer"] / FPS, 0.6),
    ("zoom", word_t("influencer", "lambo") - 0.3, 0.5),
    ("ding", word_t("influencer", "gold"), 0.45),
    ("scratch", word_t("influencer", "zero"), 0.5),
    ("swish", cues["advice"] / FPS, 0.35),
    ("boing", word_t("advice", "believe"), 0.45),
    ("swish", cues["invest"] / FPS, 0.35),
    ("chaching", word_t("invest", "every") - 0.1, 0.35),
    ("ding", word_t("invest", "genius"), 0.5),
    ("scratch", crash - 0.05, 0.75),
    ("crash", crash + 0.05, 0.9),
    ("boing", word_t("crash", "ouch"), 0.4),
    ("pop", cues["refresh"] / FPS + 0.05, 0.35),
    ("pop", word_t("refresh", "forty"), 0.35),
    ("pop", word_t("refresh", "forty") + 0.12, 0.3),
    ("pop", word_t("refresh", "forty") + 0.24, 0.3),
    ("pop", word_t("refresh", "forty") + 0.36, 0.3),
    ("boing", word_t("refresh", "still"), 0.3),
    ("pop", cues["after"] / FPS, 0.6),
    ("zoom", word_t("after", "you're") + 0.15, 0.6),
    ("scratch", word_t("late", "late") - 0.05, 0.4),
    ("sadtrombone", word_t("late", "late") + 0.3, 0.6),
]
# sound effects can live in script.json: [name, scene, word|null, offset_s, volume(, nth occurrence of the word)]
EV = [(n_, (word_t(s_, w_, rest[0] if rest else 0) if w_ else cues[s_] / FPS) + off, vol) for n_, s_, w_, off, vol, *rest in SCRIPT["sfx"]] if "sfx" in SCRIPT else EV_LOTTERY()
SFX_MAX = float(SCRIPT.get("sfxMax", 1.5))
for name, at, vol in EV:
    if vol <= 0:
        continue
    s = sfx(name)
    # one-shot effects only: long recordings (crowdamb 9.5 s, tension 21 s, party 5.6 s) used to play in full and
    # roared under the voice. Cap every word-triggered effect at SFX_MAX s with a short fade; beds go in "ambience".
    cap = int(SFX_MAX * SR)
    if len(s) > cap:
        s = s[:cap].copy()
        fl = int(0.3 * SR)
        s[-fl:] *= np.linspace(1, 0, fl)
    a = int(max(0, at) * SR)
    b = min(n, a + len(s))
    if a < n:
        mix[a:b] += s[: b - a] * vol
# let the trombone finish: extend the end with the tail if needed
mix = mix / max(1.0, np.abs(mix).max() / 0.95)
sf.write(f"{out}/mix.wav", mix.astype(np.float32), SR)
print(json.dumps({"total": round(total, 2), "frames": end, "wpm": round(len(words) / (total) * 60), "cues": cues, "lines": report}, indent=1))
