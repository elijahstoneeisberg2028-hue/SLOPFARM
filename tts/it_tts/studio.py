"""
Studio narration engine: Chatterbox (Resemble AI, MIT) for natural, expressive
speech, with wav2vec2 CTC forced alignment for exact word timings and
automatic speech-recognition verification of every sentence.

Runs in the separate `.venv-studio` environment (PyTorch). Same job/result
contract as the Kokoro engine (see synth.py), plus:
  "model": "turbo" | "standard", "reference": "/abs/path/voice.wav",
  "exaggeration": 0.5, "cfgWeight": 0.5, "temperature": 0.8, "seed": 7,
  "verify": true, "maxAttempts": 3, "speed": 1.0
"""
from __future__ import annotations

import hashlib
import json
import os
import re
import subprocess
import sys
import tempfile
from pathlib import Path

import numpy as np
import soundfile as sf

from .normalize import split_core
from .pronounce import Dictionary
from .text import Sentence, WordOut, build_units, display_tokens, emit, split_sentences

# Bump when generation, trimming or alignment changes, to invalidate caches.
STUDIO_VERSION = 2
ROOT = Path(__file__).resolve().parents[2]
SR = 24000


def _quiet() -> None:
    os.environ.setdefault("TQDM_DISABLE", "1")
    os.environ.setdefault("TRANSFORMERS_VERBOSITY", "error")
    import warnings

    warnings.filterwarnings("ignore")


def _device():
    import torch

    if torch.cuda.is_available():
        return "cuda"
    if getattr(torch.backends, "mps", None) and torch.backends.mps.is_available():
        return "mps"
    torch.set_num_threads(max(1, os.cpu_count() or 1))
    return "cpu"


# ---------------------------------------------------------------- alignment / verification
class Aligner:
    """wav2vec2-base-960h CTC model: greedy transcription and forced alignment."""

    def __init__(self, model_dir: Path, device: str):
        import torch
        from transformers import Wav2Vec2ForCTC, Wav2Vec2Processor

        self.torch = torch
        self.proc = Wav2Vec2Processor.from_pretrained(str(model_dir))
        self.model = Wav2Vec2ForCTC.from_pretrained(str(model_dir)).to(device).eval()
        self.device = device
        self.vocab = self.proc.tokenizer.get_vocab()
        self.blank = self.vocab.get("<pad>", 0)
        self.sep = self.vocab.get("|")

    def _emissions(self, wav16: np.ndarray):
        t = self.torch
        with t.inference_mode():
            inp = self.proc(wav16, sampling_rate=16000, return_tensors="pt").input_values.to(self.device)
            logits = self.model(inp).logits
        return t.log_softmax(logits, dim=-1).cpu()

    def transcribe(self, wav16: np.ndarray) -> str:
        em = self._emissions(wav16)
        return self.proc.batch_decode(em.argmax(-1))[0].lower()

    @staticmethod
    def letters(word: str) -> str:
        return re.sub(r"[^A-Z']", "", word.upper().replace("-", ""))

    def align(self, wav16: np.ndarray, words: list[str]) -> list[tuple[float, float]] | None:
        """Return (start, end) seconds for each word, or None if alignment fails."""
        import torchaudio.functional as F

        t = self.torch
        cleaned = [self.letters(w) for w in words]
        if not any(cleaned):
            return None
        em = self._emissions(wav16)
        targets: list[int] = []
        owner: list[int] = []  # which word each target token belongs to (-1 = separator)
        for wi, w in enumerate(cleaned):
            if not w:
                continue
            if targets:
                targets.append(self.sep)
                owner.append(-1)
            for ch in w:
                if ch in self.vocab:
                    targets.append(self.vocab[ch])
                    owner.append(wi)
        if em.shape[1] < len(targets):
            return None
        try:
            ali, scores = F.forced_align(em, t.tensor([targets], dtype=t.int32), blank=self.blank)
        except Exception:
            return None
        spans = F.merge_tokens(ali[0], scores[0].exp())
        frame = (len(wav16) / 16000) / em.shape[1]
        times: dict[int, list[float]] = {}
        for sp, wi in zip(spans, owner):
            if wi < 0:
                continue
            s, e = sp.start * frame, sp.end * frame
            if wi in times:
                times[wi][1] = e
            else:
                times[wi] = [s, e]
        out: list[tuple[float, float]] = []
        last = 0.0
        for wi in range(len(words)):
            if wi in times:
                out.append((times[wi][0], times[wi][1]))
                last = times[wi][1]
            else:  # a word with no letters (rare): zero-length at the previous end
                out.append((last, last))
        return out


def cer(expected: str, heard: str) -> float:
    a = re.sub(r"[^a-z]", "", expected.lower())
    b = re.sub(r"[^a-z]", "", heard.lower())
    if not a:
        return 0.0
    prev = list(range(len(b) + 1))
    for i in range(1, len(a) + 1):
        cur = [i] + [0] * len(b)
        for j in range(1, len(b) + 1):
            cur[j] = min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] != b[j - 1]))
        prev = cur
    return prev[-1] / len(a)


def resample(x: np.ndarray, sr_in: int, sr_out: int) -> np.ndarray:
    import librosa

    return librosa.resample(x.astype(np.float32), orig_sr=sr_in, target_sr=sr_out)


def loudness_match(x: np.ndarray, target_db: float = -19.0) -> np.ndarray:
    frame = 480
    n = len(x) // frame
    if n == 0:
        return x
    e = np.sqrt(np.mean(x[: n * frame].reshape(n, frame) ** 2, axis=1) + 1e-12)
    active = e[e > np.max(e) * 0.1]
    rms = float(np.sqrt(np.mean(active**2))) if len(active) else float(np.max(e))
    y = x * (10 ** (target_db / 20) / (rms + 1e-9))
    peak = float(np.max(np.abs(y)))
    return y * (0.95 / peak) if peak > 0.95 else y


def time_stretch(x: np.ndarray, speed: float) -> np.ndarray:
    """Tempo change without pitch shift (ffmpeg atempo, WSOLA)."""
    if abs(speed - 1.0) < 1e-3:
        return x
    with tempfile.TemporaryDirectory() as d:
        a, b = Path(d) / "a.wav", Path(d) / "b.wav"
        sf.write(a, x, SR, subtype="FLOAT")
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(a), "-filter:a", f"atempo={speed:.4f}", str(b)], check=True)
        y, _ = sf.read(b, dtype="float32")
    return y


# ---------------------------------------------------------------- engine
class StudioEngine:
    def __init__(self, model: str, device: str):
        _quiet()
        import torch

        self.torch = torch
        self.kind = "turbo" if model == "turbo" else "standard"
        self.device = device
        if self.kind == "turbo":
            from chatterbox.tts_turbo import ChatterboxTurboTTS

            self.tts = ChatterboxTurboTTS.from_local(ROOT / "models" / "chatterbox-turbo", device)
        else:
            from chatterbox.tts import ChatterboxTTS

            self.tts = ChatterboxTTS.from_local(ROOT / "models" / "chatterbox", device)
        self.sr = self.tts.sr

    def set_voice(self, reference: str | None, exaggeration: float) -> None:
        if reference:
            self.tts.prepare_conditionals(reference, exaggeration=exaggeration)

    def generate(self, text: str, seed: int, p: dict) -> np.ndarray:
        self.torch.manual_seed(seed)
        np.random.seed(seed % (2**32))
        if self.kind == "turbo":
            wav = self.tts.generate(text, temperature=float(p.get("temperature", 0.8)), repetition_penalty=1.2, top_p=0.95, top_k=1000)
        else:
            wav = self.tts.generate(
                text,
                exaggeration=float(p.get("exaggeration", 0.5)),
                cfg_weight=float(p.get("cfgWeight", 0.5)),
                temperature=float(p.get("temperature", 0.8)),
            )
        y = wav.squeeze(0).detach().cpu().numpy().astype(np.float32)
        return resample(y, self.sr, SR) if self.sr != SR else y


def sentence_text(words: list[str], puncts: list[str]) -> str:
    parts = [w + p for w, p in zip(words, puncts)]
    text = " ".join(parts).strip()
    if text and text[0].isalpha():
        text = text[0].upper() + text[1:]
    if text and text[-1] not in ".!?…":
        text += "."
    return text


def synth_sentence(engine: StudioEngine, aligner: Aligner, sent: Sentence, dictionary: Dictionary, job: dict, voice_key: str, cache_dir: Path | None, log: list) -> tuple[np.ndarray, list[WordOut]]:
    units = build_units(sent, dictionary)
    flat: list[tuple[int, str, str]] = []  # (unit index, text word, punct)
    for ui, u in enumerate(units):
        tw = u.text_words()
        for j, w in enumerate(tw):
            flat.append((ui, w, u.punct if j == len(tw) - 1 else ""))
    if not flat:
        return np.zeros(0, dtype=np.float32), []
    text = sentence_text([w for _, w, _ in flat], [p for _, _, p in flat])
    speed = float(job.get("speed", 1.0))
    params = {k: job.get(k) for k in ("model", "temperature", "exaggeration", "cfgWeight", "seed")}
    key = hashlib.sha1(json.dumps([STUDIO_VERSION, voice_key, params, speed, text]).encode()).hexdigest()[:20]

    audio = None
    times = None
    if cache_dir and (cache_dir / f"{key}.wav").exists() and (cache_dir / f"{key}.json").exists():
        audio, _ = sf.read(cache_dir / f"{key}.wav", dtype="float32")
        meta = json.loads((cache_dir / f"{key}.json").read_text())
        times = meta["times"]
        log.append({"text": text, "cached": True, "cer": meta.get("cer"), "attempts": meta.get("attempts")})

    if audio is None:
        expected_letters = len(re.sub(r"[^a-z]", "", text.lower()))
        max_dur = 1.2 + expected_letters / 7.0  # far slower than any natural read → hallucination
        min_dur = expected_letters / 30.0
        best = None
        attempts = int(job.get("maxAttempts", 3)) if job.get("verify", True) else 1
        base_seed = int(job.get("seed", 7)) + int(hashlib.sha1(text.encode()).hexdigest()[:6], 16) % 1000
        for k in range(attempts):
            raw = engine.generate(text, base_seed + k * 101, job)
            wav16 = resample(raw, SR, 16000)
            dur = len(raw) / SR
            heard = aligner.transcribe(wav16) if job.get("verify", True) else text
            err = cer(text, heard)
            penalty = 1.0 if dur > max_dur or dur < min_dur else 0.0
            score = err + penalty
            if best is None or score < best[0]:
                best = (score, raw, wav16, err, heard, k + 1)
            if score <= float(job.get("maxCer", 0.08)):  # retry anything misheard beyond ~8% and keep the best take
                break
        _, raw, wav16, err, heard, used = best
        spans = aligner.align(wav16, [w for _, w, _ in flat])
        if spans is None:  # proportional fallback
            n = len(flat)
            d = len(raw) / SR
            spans = [(d * i / n, d * (i + 1) / n) for i in range(n)]
        start_cut = max(0, int((spans[0][0] - 0.06) * SR))
        end_cut = min(len(raw), int((spans[-1][1] + 0.2) * SR))
        audio = raw[start_cut:end_cut].copy()
        fi, fo = int(0.01 * SR), int(0.04 * SR)
        audio[:fi] *= np.linspace(0, 1, fi)
        audio[-fo:] *= np.linspace(1, 0, fo)
        audio = time_stretch(audio, speed)
        audio = loudness_match(audio).astype(np.float32)
        off = start_cut / SR
        times = [[(s - off) / speed, (e - off) / speed] for s, e in spans]
        log.append({"text": text, "heard": heard, "cer": round(err, 3), "attempts": used})
        if cache_dir:
            cache_dir.mkdir(parents=True, exist_ok=True)
            sf.write(cache_dir / f"{key}.wav", audio, SR, subtype="FLOAT")
            (cache_dir / f"{key}.json").write_text(json.dumps({"text": text, "times": times, "cer": round(err, 3), "attempts": used, "heard": heard}))

    # word → unit → display-token timings (same mapping as the Kokoro engine)
    out: list[WordOut] = []
    unit_times: dict[int, list[float]] = {}
    for (ui, _, _), (s, e) in zip(flat, times):
        if ui in unit_times:
            unit_times[ui][0] = min(unit_times[ui][0], s)
            unit_times[ui][1] = max(unit_times[ui][1], e)
        else:
            unit_times[ui] = [s, e]
    for ui, u in enumerate(units):
        if ui not in unit_times:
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


def align_import(aligner: Aligner, path: Path, text: str, dictionary: Dictionary) -> tuple[float, list[WordOut]]:
    """Exact word timings for recorded narration via forced alignment."""
    audio, sr = sf.read(path, dtype="float32", always_2d=True)
    mono = audio.mean(axis=1)
    wav16 = resample(mono, sr, 16000)
    out: list[WordOut] = []
    flat: list[tuple[object, str]] = []
    for sent in split_sentences(display_tokens(text)):
        for u in build_units(sent, dictionary):
            for w in u.text_words():
                flat.append((u, w))
    spans = aligner.align(wav16, [w for _, w in flat]) or []
    unit_times: dict[int, list[float]] = {}
    for (u, _), (s, e) in zip(flat, spans):
        k = id(u)
        unit_times.setdefault(k, [s, e])
        unit_times[k][1] = e
    seen = set()
    for u, _ in flat:
        if id(u) in seen or id(u) not in unit_times:
            continue
        seen.add(id(u))
        s, e = unit_times[id(u)]
        for t in u.toks:  # type: ignore[attr-defined]
            out.append(WordOut(t.text, round(s, 4), round(e, 4), t.start, t.end))
    return len(mono) / sr, out


def run_studio_job(job: dict) -> dict:
    _quiet()
    device = _device()
    dictionary = Dictionary.load(job.get("dictionaries", []))
    cache_dir = Path(job["cacheDir"]) if job.get("cacheDir") else None
    aligner = Aligner(ROOT / "models" / "aligner", device)
    engine: StudioEngine | None = None
    ref = job.get("reference")
    voice_key = hashlib.sha1((Path(ref).read_bytes() if ref else b"default") + str(job.get("model")).encode()).hexdigest()[:12]
    results = []
    scenes = job["scenes"]
    for si, sc in enumerate(scenes):
        emit({"event": "scene", "id": sc["id"], "index": si, "total": len(scenes)})
        out_path = Path(sc["out"])
        out_path.parent.mkdir(parents=True, exist_ok=True)
        if sc.get("importAudio"):
            dur, words = align_import(aligner, Path(sc["importAudio"]), sc["text"], dictionary)
            results.append({"id": sc["id"], "duration": dur, "timing": "aligned", "words": [w.__dict__ for w in words]})
            continue
        text = sc["text"].strip()
        if not text:
            results.append({"id": sc["id"], "duration": 0, "timing": "none", "words": []})
            continue
        if engine is None:
            engine = StudioEngine(job.get("model", "turbo"), device)
            engine.set_voice(ref, float(job.get("exaggeration", 0.5)))
        sentences = split_sentences(display_tokens(text))
        chunks: list[np.ndarray] = []
        words: list[WordOut] = []
        log: list = []
        t = 0.0
        for k, sent in enumerate(sentences):
            emit({"event": "sentence", "id": sc["id"], "index": k, "total": len(sentences)})
            audio, ws = synth_sentence(engine, aligner, sent, dictionary, job, voice_key, cache_dir, log)
            for w in ws:
                words.append(WordOut(w.text, round(w.start + t, 4), round(w.end + t, 4), w.charStart, w.charEnd))
            chunks.append(audio)
            t += len(audio) / SR
            if k < len(sentences) - 1:
                last = sent.toks[-1].text.rstrip("\"”’)]")
                pause = sent.pause_after if sent.pause_after is not None else float(job.get("sentencePause", 0.3)) + (0.08 if last.endswith("?") else 0)
                chunks.append(np.zeros(int(pause * SR), dtype=np.float32))
                t += pause
        full = np.concatenate(chunks) if chunks else np.zeros(1, dtype=np.float32)
        sf.write(out_path, full, SR, subtype="PCM_16")
        results.append({"id": sc["id"], "duration": round(len(full) / SR, 4), "timing": "aligned", "words": [w.__dict__ for w in words], "verification": log})
    return {"scenes": results}


def make_reference(out: str, text: str, seed_ref: str | None, model: str = "standard", exaggeration: float = 0.5) -> float:
    """Create a house-voice reference clip (synthetic voice, no real person)."""
    _quiet()
    eng = StudioEngine(model, _device())
    eng.set_voice(seed_ref, exaggeration)
    parts = []
    for i, s in enumerate(re.split(r"(?<=[.!?])\s+", text.strip())):
        if s:
            parts.append(eng.generate(s, 11 + i, {"exaggeration": exaggeration}))
            parts.append(np.zeros(int(0.35 * SR), dtype=np.float32))
    y = loudness_match(np.concatenate(parts)).astype(np.float32)
    sf.write(out, y, SR, subtype="PCM_16")
    return len(y) / SR


if __name__ == "__main__":
    print(json.dumps(run_studio_job(json.loads(Path(sys.argv[1]).read_text()))))
