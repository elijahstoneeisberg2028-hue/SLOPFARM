"""
Scene narration synthesis with word-level timings.

Input job (JSON):
{
  "modelDir": ".../models/kokoro",
  "voice": "bm_george", "speed": 0.94, "lang": "en-gb",
  "sentencePause": 0.3,
  "dictionaries": ["pronunciation/global.json", "episodes/x/pronunciation.json"],
  "cacheDir": "episodes/x/audio/cache",
  "scenes": [{"id": "cold-open", "text": "plain narration", "out": ".../cold-open.wav"},
             {"id": "s2", "text": "...", "importAudio": ".../s2.wav", "out": "..."}]
}
Output (JSON): {"scenes": [{"id", "duration", "timing", "words": [{"text","start","end","charStart","charEnd"}]}]}
"""
from __future__ import annotations

import hashlib
import json
import re
import sys
from dataclasses import dataclass, field
from pathlib import Path

# Bump when synthesis/trimming changes so per-sentence caches are invalidated.
SYNTH_VERSION = 2

import numpy as np
import soundfile as sf

from .engine import PUNCT, SAMPLE_RATE, KokoroEngine
from .normalize import split_core
from .pronounce import Dictionary
from .text import PAUSE_RE, Sentence, Tok, Unit, WordOut, build_units, display_tokens, emit, split_sentences

FUNCTION_WORDS = {"a": "ɐ", "an": "ən", "the": "ðə", "of": "əv", "and": "ənd", "to": "tə", "for": "fɔː", "at": "ət"}


def phonemize_words(engine: KokoroEngine, words: list[tuple[str, bool, str]], lang: str) -> list[str]:
    """Return one phoneme group per word. words: (word, is_ipa, punct)."""
    groups: list[str] = []
    run: list[tuple[str, str]] = []

    def try_chunk(chunk: list[tuple[str, str]]) -> list[str]:
        text = " ".join(w + p for w, p in chunk)
        ph = engine.clean(engine.phonemize(text, lang))
        gs = [g for g in ph.split(" ") if g]
        if len(gs) == len(chunk):
            return gs
        if len(chunk) > 1:
            # Retry on smaller pieces split at punctuation, then halves.
            cuts = [i + 1 for i, (_, p) in enumerate(chunk[:-1]) if p]
            mid = cuts[len(cuts) // 2] if cuts else len(chunk) // 2
            return try_chunk(chunk[:mid]) + try_chunk(chunk[mid:])
        w, p = chunk[0]
        g = FUNCTION_WORDS.get(w.lower()) or engine.clean(engine.phonemize(w + p, lang)).replace(" ", "")
        return [(g + p if g in FUNCTION_WORDS.values() and p else g) or "ə"]

    def flush_run() -> None:
        if not run:
            return
        groups.extend(try_chunk(list(run)))
        run.clear()

    for w, is_ipa, p in words:
        if is_ipa:
            flush_run()
            groups.append(engine.clean(w + p) or "ə")
        else:
            run.append((w, p))
    flush_run()
    return groups


def loudness_match(x: np.ndarray, target_db: float = -19.0) -> np.ndarray:
    if not len(x):
        return x
    frame = 480
    n = len(x) // frame
    if n == 0:
        return x
    e = np.sqrt(np.mean(x[: n * frame].reshape(n, frame) ** 2, axis=1) + 1e-12)
    active = e[e > np.max(e) * 0.1]
    rms = float(np.sqrt(np.mean(active**2))) if len(active) else float(np.max(e))
    gain = 10 ** (target_db / 20) / (rms + 1e-9)
    y = x * gain
    peak = float(np.max(np.abs(y)))
    if peak > 0.95:
        y *= 0.95 / peak
    return y


def synth_sentence(engine: KokoroEngine, sent: Sentence, dictionary: Dictionary, voice_spec: str, voice: np.ndarray, speed: float, lang: str, cache_dir: Path | None) -> tuple[np.ndarray, list[WordOut]]:
    units = build_units(sent, dictionary)
    flat: list[tuple[int, str, bool, str]] = []
    for ui, u in enumerate(units):
        for j, w in enumerate(u.words):
            flat.append((ui, w, u.ipa[j] if j < len(u.ipa) else False, u.punct if j == len(u.words) - 1 else ""))
    if not flat:
        return np.zeros(0, dtype=np.float32), []
    groups = phonemize_words(engine, [(w, ipa, p) for _, w, ipa, p in flat], lang)
    phonemes = " ".join(groups)

    key = hashlib.sha1(json.dumps([SYNTH_VERSION, engine.model_id, voice_spec, round(speed, 3), lang, phonemes]).encode()).hexdigest()[:20]
    cached = None
    if cache_dir:
        wav_p, json_p = cache_dir / f"{key}.wav", cache_dir / f"{key}.json"
        if wav_p.exists() and json_p.exists():
            audio, _ = sf.read(wav_p, dtype="float32")
            cached = (audio, json.loads(json_p.read_text())["times"])

    if cached:
        audio, times = cached
    else:
        wav, bounds = engine.synth(phonemes, voice, speed)
        times = []
        a = 0
        for g in groups:
            last = a + len(g) - 1
            while last > a and g[last - a] in PUNCT:
                last -= 1
            times.append([float(bounds[a + 1]), float(bounds[last + 2])])
            a += len(g) + 1
        start_cut = max(0, int(times[0][0] - 0.035 * SAMPLE_RATE))
        end_cut = min(len(wav), int(times[-1][1] + 0.13 * SAMPLE_RATE))
        audio = wav[start_cut:end_cut].copy()
        fi, fo = int(0.008 * SAMPLE_RATE), int(0.03 * SAMPLE_RATE)
        audio[:fi] *= np.linspace(0, 1, fi)
        audio[-fo:] *= np.linspace(1, 0, fo)
        audio = loudness_match(audio).astype(np.float32)
        times = [[(s - start_cut) / SAMPLE_RATE, (e - start_cut) / SAMPLE_RATE] for s, e in times]
        if cache_dir:
            cache_dir.mkdir(parents=True, exist_ok=True)
            sf.write(cache_dir / f"{key}.wav", audio, SAMPLE_RATE, subtype="FLOAT")
            (cache_dir / f"{key}.json").write_text(json.dumps({"phonemes": phonemes, "times": times}))

    # Word times -> unit times -> display tokens.
    out: list[WordOut] = []
    unit_times: dict[int, list[float]] = {}
    for (ui, *_), (s, e) in zip(flat, times):
        if ui in unit_times:
            unit_times[ui][0] = min(unit_times[ui][0], s)
            unit_times[ui][1] = max(unit_times[ui][1], e)
        else:
            unit_times[ui] = [s, e]
    for ui, u in enumerate(units):
        if ui not in unit_times:
            # Pure punctuation (an em dash): keep it as a zero-length marker so captions can break there.
            if out:
                for t in u.toks:
                    out.append(WordOut(t.text, out[-1].end, out[-1].end, t.start, t.end))
            continue
        s, e = unit_times[ui]
        weights = [max(1, len(split_core(t.text)[1])) for t in u.toks]
        total = sum(weights)
        acc = s
        for t, w in zip(u.toks, weights):
            span = (e - s) * w / total
            out.append(WordOut(t.text, round(acc, 4), round(acc + span, 4), t.start, t.end))
            acc += span
    return audio, out


def phoneme_weights(engine_tok, words: list[str], lang: str) -> list[int]:
    out = []
    for w in words:
        try:
            out.append(max(1, len(engine_tok.phonemize(w, lang).replace(" ", ""))))
        except Exception:
            out.append(max(1, len(w)))
    return out


def align_import(path: Path, text: str, lang: str) -> tuple[float, list[WordOut]]:
    """Estimate word timings for imported narration using voiced-energy mapping."""
    from kokoro_onnx.tokenizer import Tokenizer

    audio, sr = sf.read(path, dtype="float32", always_2d=True)
    mono = audio.mean(axis=1)
    hop = int(sr * 0.01)
    n = len(mono) // hop
    env = np.sqrt(np.mean(mono[: n * hop].reshape(n, hop) ** 2, axis=1) + 1e-12)
    thr = np.max(env) * 10 ** (-32 / 20)
    voiced = env > thr
    # close small gaps (< 120 ms) so words are not split by stop consonants
    gap = 0
    for i in range(n):
        if voiced[i]:
            if 0 < gap < 12:
                voiced[i - gap : i] = True
            gap = 0
        else:
            gap += 1
    idx = np.nonzero(voiced)[0]
    toks = [t for t in display_tokens(text) if not PAUSE_RE.fullmatch(t.text)]
    words = [t for t in toks if split_core(t.text)[1]]
    if not len(idx) or not words:
        return len(mono) / sr, []
    tok = Tokenizer()
    weights = phoneme_weights(tok, [split_core(t.text)[1] for t in words], lang)
    total = sum(weights)
    out = []
    acc = 0
    for t, w in zip(words, weights):
        a = idx[min(len(idx) - 1, int(acc / total * len(idx)))]
        acc += w
        b = idx[min(len(idx) - 1, max(0, int(acc / total * len(idx)) - 1))]
        out.append(WordOut(t.text, round(a * 0.01, 4), round((b + 1) * 0.01, 4), t.start, t.end))
    return len(mono) / sr, out


def run_job(job: dict) -> dict:
    dictionary = Dictionary.load(job.get("dictionaries", []))
    lang = job.get("lang", "en-gb")
    cache_dir = Path(job["cacheDir"]) if job.get("cacheDir") else None
    results = []
    engine: KokoroEngine | None = None
    voice = None
    scenes = job["scenes"]
    for si, sc in enumerate(scenes):
        emit({"event": "scene", "id": sc["id"], "index": si, "total": len(scenes)})
        out_path = Path(sc["out"])
        out_path.parent.mkdir(parents=True, exist_ok=True)
        if sc.get("importAudio"):
            dur, words = align_import(Path(sc["importAudio"]), sc["text"], lang)
            results.append({"id": sc["id"], "duration": dur, "timing": "estimated", "words": [w.__dict__ for w in words]})
            continue
        text = sc["text"].strip()
        if not text:
            results.append({"id": sc["id"], "duration": 0, "timing": "none", "words": []})
            continue
        if engine is None:
            engine = KokoroEngine(job["modelDir"])
            voice = engine.voice(job["voice"])
        sentences = split_sentences(display_tokens(text))
        chunks: list[np.ndarray] = []
        words: list[WordOut] = []
        t = 0.0
        for k, sent in enumerate(sentences):
            audio, ws = synth_sentence(engine, sent, dictionary, job["voice"], voice, float(job.get("speed", 1.0)), lang, cache_dir)
            for w in ws:
                words.append(WordOut(w.text, round(w.start + t, 4), round(w.end + t, 4), w.charStart, w.charEnd))
            chunks.append(audio)
            t += len(audio) / SAMPLE_RATE
            if k < len(sentences) - 1:
                last = sent.toks[-1].text.rstrip("\"”’)]")
                pause = sent.pause_after if sent.pause_after is not None else float(job.get("sentencePause", 0.3)) + (0.08 if last.endswith("?") else 0)
                chunks.append(np.zeros(int(pause * SAMPLE_RATE), dtype=np.float32))
                t += pause
        full = np.concatenate(chunks) if chunks else np.zeros(1, dtype=np.float32)
        sf.write(out_path, full, SAMPLE_RATE, subtype="PCM_16")
        results.append({"id": sc["id"], "duration": round(len(full) / SAMPLE_RATE, 4), "timing": "model" if engine.timed else "estimated", "words": [w.__dict__ for w in words]})
    return {"scenes": results}


def explain(text: str, job: dict) -> list[dict]:
    """Debug helper: show normalisation and phonemes per word."""
    engine = KokoroEngine(job["modelDir"])
    dictionary = Dictionary.load(job.get("dictionaries", []))
    lang = job.get("lang", "en-gb")
    rows = []
    for sent in split_sentences(display_tokens(text)):
        units = build_units(sent, dictionary)
        flat = [(w, u.ipa[j] if j < len(u.ipa) else False, u.punct if j == len(u.words) - 1 else "") for u in units for j, w in enumerate(u.words)]
        groups = phonemize_words(engine, flat, lang) if flat else []
        gi = 0
        for u in units:
            ph = groups[gi : gi + len(u.words)]
            gi += len(u.words)
            rows.append({"display": " ".join(t.text for t in u.toks), "spoken": " ".join(u.words), "phonemes": " ".join(ph)})
    return rows


if __name__ == "__main__":
    print(json.dumps(run_job(json.loads(Path(sys.argv[1]).read_text()))))
